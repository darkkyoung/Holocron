import type { WebGLRenderer } from 'three';

export type RacingQuality = 'auto' | 'low' | 'medium' | 'high';
type GraphicsMode = 'loading' | '2D' | '3D';
export type MotionMetrics = {
  interpolation?: string;
  bufferMs?: number;
  sampleGapMs?: number;
  positionChanged?: boolean;
};

const windowMs = 5000;
const rounded = (value: number) => Math.round(value * 100) / 100;
const numeric = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) ? rounded(value) : null;

// Fixed storage on the frame path. Sorting only happens when a report is requested.
class WindowSamples {
  private times = new Float64Array(320);
  private values = new Float64Array(320);
  private cursor = 0;
  private count = 0;

  add(at: number, value: number) {
    if (!Number.isFinite(value) || value < 0) return;
    this.times[this.cursor] = at;
    this.values[this.cursor] = value;
    this.cursor = (this.cursor + 1) % this.times.length;
    this.count = Math.min(this.times.length, this.count + 1);
  }

  reset() {
    this.count = this.cursor = 0;
  }

  read(now: number) {
    const sorted: number[] = [];
    for (let n = 0; n < this.count; n++) {
      const index = (this.cursor - 1 - n + this.times.length) % this.times.length;
      if (now - this.times[index] > windowMs) break;
      sorted.push(this.values[index]);
    }
    sorted.sort((a,b) => a - b);
    const mean = sorted.length ? sorted.reduce((a,b) => a+b,0) / sorted.length : null;
    const percentile = (p: number) => sorted.length
      ? rounded(sorted[Math.ceil(p * sorted.length) - 1]) : null;
    return {n:sorted.length, mean:mean === null ? null : rounded(mean), p50:percentile(.5), p95:percentile(.95)};
  }
}

type TimerExtension = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

// The extension returns asynchronous GPU elapsed time. Never wait for a fence or read pixels.
class GpuTimer {
  private gl: WebGL2RenderingContext;
  private extension: TimerExtension | null;
  private pending: WebGLQuery | null = null;
  private running = false;
  private lastCheck = -Infinity;
  readonly samples = new WindowSamples();

  static open(gl: WebGLRenderingContext | WebGL2RenderingContext) {
    return 'beginQuery' in gl ? new GpuTimer(gl) : null;
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.extension = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension | null;
  }

  get supported() { return this.extension !== null; }

  begin(at: number) {
    const gl = this.gl, ext = this.extension;
    if (!ext || at - this.lastCheck < 500) return;
    this.lastCheck = at;
    if (gl.isContextLost()) return;
    if (this.pending) {
      const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (!disjoint && !gl.getQueryParameter(this.pending,gl.QUERY_RESULT_AVAILABLE)) return;
      if (!disjoint) this.samples.add(at,gl.getQueryParameter(this.pending,gl.QUERY_RESULT)/1e6);
      gl.deleteQuery(this.pending);
      this.pending = null;
    }
    if (gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)) return;
    const query = gl.createQuery();
    if (!query) return;
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    this.pending = query;
    this.running = true;
  }

  end() {
    if (this.running && this.extension) this.gl.endQuery(this.extension.TIME_ELAPSED_EXT);
    this.running = false;
  }

  dispose() {
    if (!this.gl.isContextLost()) {
      this.end();
      if (this.pending) this.gl.deleteQuery(this.pending);
    }
    this.pending = null;
  }
}

export class RacingPerformance {
  private graphicsMode: GraphicsMode = 'loading';
  private frameTimes = new WindowSamples();
  private submitTimes = new WindowSamples();
  private motionFlags = new WindowSamples();
  private intervals = new WindowSamples();
  private roundTrips = new WindowSamples();
  private scheduleReads = new WindowSamples();
  private lastFrame: number | null = null;
  private lastRequest: number | null = null;
  private requests = 0;
  private errors = 0;
  private commitCounts = {viewer:0,stage:0};
  private rebuilds = 0;
  private attachments = 0;
  private inspecting = false;
  private timer: GpuTimer | null = null;
  private renderer: WebGLRenderer | null = null;
  private rendererName: string | null = null;
  private motion: MotionMetrics = {};

  attach(renderer: WebGLRenderer) {
    this.detach();
    this.renderer = renderer;
    this.attachments++;
    this.mode('3D');
    const gl = renderer.getContext();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    this.rendererName = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0,240);
    if (this.inspecting) this.timer = GpuTimer.open(gl);
  }

  detach() {
    this.timer?.dispose();
    this.timer = this.renderer = this.rendererName = null;
    this.frameTimes.reset();
    this.submitTimes.reset();
    this.motionFlags.reset();
    this.lastFrame = null;
    this.motion = {};
  }

  mode(value: GraphicsMode) { this.graphicsMode = value; }
  commit(component: 'viewer' | 'stage') { this.commitCounts[component]++; }
  rebuild() { this.rebuilds++; }

  inspect(active: boolean) {
    if (active === this.inspecting) return;
    this.inspecting = active;
    this.timer?.dispose();
    this.timer = active && this.renderer ? GpuTimer.open(this.renderer.getContext()) : null;
  }

  beginFrame() {
    const now = performance.now();
    if (this.lastFrame !== null) this.frameTimes.add(now,now-this.lastFrame);
    this.lastFrame = now;
    if (this.inspecting) this.timer?.begin(now);
    return now;
  }

  endFrame(started: number, renderer: WebGLRenderer, motion?: MotionMetrics) {
    const end = performance.now();
    this.submitTimes.add(end,end-started);
    if (this.inspecting) this.timer?.end();
    if (motion) this.motion = motion;
    if (typeof motion?.positionChanged === 'boolean') this.motionFlags.add(end, Number(motion.positionChanged));
    if (renderer !== this.renderer) this.attach(renderer);
  }

  request(start: number, end: number, ok = true, scheduleReadMs?: number) {
    this.requests++;
    if (!ok) this.errors++;
    if (this.lastRequest !== null) this.intervals.add(end,start-this.lastRequest);
    this.lastRequest = start;
    this.roundTrips.add(end,end-start);
    if (scheduleReadMs !== undefined) this.scheduleReads.add(end,scheduleReadMs);
  }

  read(now = performance.now()) {
    const renderer = this.renderer, frame = this.frameTimes.read(now);
    const memory = (performance as Performance & {memory?:{usedJSHeapSize?:number}}).memory;
    const name = this.rendererName;
    const software = name && /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render|direct3d.*warp/i.test(name);
    const gpuModel = name && /nvidia|geforce|radeon|intel.*graphics|apple [am]\d|adreno|mali|powervr/i.test(name);
    const sampleMode = this.motion.interpolation;
    const fps = frame.mean && this.lastFrame !== null && now-this.lastFrame <= windowMs ? rounded(1000/frame.mean) : null;
    const moved = this.motionFlags.read(now);
    return {
      sampledAt: new Date().toISOString(), windowMs, mode:this.graphicsMode, renderer:name,
      rendererClass: software ? 'software' : gpuModel ? 'reported-gpu' : 'unverified',
      fps, motionFramesPerSecond:fps === null || moved.mean === null ? null : rounded(fps*moved.mean),
      observedMotionFrames:moved.n,
      frameMs:frame, cpuSubmitMs:this.submitTimes.read(now), gpuMs:this.timer?.samples.read(now) ?? null,
      gpuTimerAvailable:this.inspecting && renderer ? (this.timer?.supported ?? false) : null,
      calls:renderer?.info.render.calls ?? null, triangles:renderer?.info.render.triangles ?? null,
      dpr:renderer?.getPixelRatio() ?? null,
      canvas:renderer ? [renderer.domElement.width,renderer.domElement.height] : null,
      deviceDpr:typeof window === 'undefined' ? null : numeric(window.devicePixelRatio),
      geometries:renderer?.info.memory.geometries ?? null, textures:renderer?.info.memory.textures ?? null,
      jsHeapMiB:memory?.usedJSHeapSize === undefined ? null : numeric(memory.usedJSHeapSize/1048576),
      shadows:renderer?.shadowMap.enabled ?? null,
      sceneAttachments:this.attachments, rosterRebuilds:this.rebuilds, reactCommits:{...this.commitCounts},
      requests:this.requests, errors:this.errors, requestIntervalMs:this.intervals.read(now),
      requestRoundTripMs:this.roundTrips.read(now), scheduleReadMs:this.scheduleReads.read(now),
      interpolation:sampleMode && /^[a-zA-Z][a-zA-Z0-9 _-]{0,39}$/.test(sampleMode) ? sampleMode : null,
      bufferMs:numeric(this.motion.bufferMs), sampleGapMs:numeric(this.motion.sampleGapMs),
    };
  }
}
