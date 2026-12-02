// Loaded by the loopback benchmark's esbuild alias only. Never packaged in the site.
import {WebGLRenderer as Renderer} from 'three';
export * from 'three';

export class WebGLRenderer extends Renderer {
  constructor(options) {
    super(options);
    const probe = window.bench;
    const gl = this.getContext();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    probe.adapter = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    probe.device = {dpr:devicePixelRatio, powerPreference:gl.getContextAttributes()?.powerPreference,
      antialias:gl.getContextAttributes()?.antialias, shadowMap:this.shadowMap.enabled, timerQuery:!!timer};
    const render = this.render.bind(this);
    let fleet, target, priorX, priorZ, priorYaw, previousCamera;
    let pendingGPU;
    this.render = (scene,camera) => {
      if (!probe.active) return render(scene,camera);
      if (!fleet || !scene.children.includes(fleet)) {
        fleet = scene.children.find(group => group.isGroup &&
          group.children.some(car => car.children.some(piece => piece.isSprite)));
      }
      const car = fleet?.children[probe.slotIndex];
      if (car !== target) { target = car; probe.targetInstances++; }
      const now = performance.now();
      if (previousCamera) {
        const change=camera.quaternion.angleTo(previousCamera);
        if (change>0.00001) probe.cameraDegrees.push(change*180/Math.PI);
        previousCamera.copy(camera.quaternion);
      } else previousCamera=camera.quaternion.clone();
      if (car?.visible) {
        const {x,z} = car.position, yaw = car.rotation.y;
        if (priorX !== undefined && Math.hypot(x-priorX,z-priorZ)>0.0001) probe.motion.push(now);
        if (priorYaw !== undefined) {
          const angle = Math.abs(Math.atan2(Math.sin(yaw-priorYaw),Math.cos(yaw-priorYaw)));
          if (angle>0.00001) { probe.turns.push(now); probe.turnDegrees.push(angle*180/Math.PI); }
        }
        priorX=x; priorZ=z; priorYaw=yaw;
      }
      if (pendingGPU) {
        const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
        if (disjoint || gl.getQueryParameter(pendingGPU,gl.QUERY_RESULT_AVAILABLE)) {
          if (!disjoint) probe.gpu.push(gl.getQueryParameter(pendingGPU,gl.QUERY_RESULT)/1e6);
          gl.deleteQuery(pendingGPU); pendingGPU=undefined;
        }
      }
      // Sample every eighth submission. Never block on GPU completion or nest queries.
      const query = timer && !pendingGPU && probe.frames.length%8===0 &&
        !gl.getQuery(timer.TIME_ELAPSED_EXT,gl.CURRENT_QUERY) ? gl.createQuery() : null;
      if (query) gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
      const cpuStart = performance.now();
      render(scene,camera);
      probe.cpu.push(performance.now()-cpuStart);
      if (query) { gl.endQuery(timer.TIME_ELAPSED_EXT); pendingGPU=query; }
      probe.frames.push(now);
      const {render:info,memory} = this.info;
      probe.calls.push(info.calls); probe.triangles.push(info.triangles);
      probe.geometryCounts.push(memory.geometries); probe.textureCounts.push(memory.textures);
      probe.sizes.add(gl.drawingBufferWidth+'x'+gl.drawingBufferHeight);
    };
  }
}
