import assert from 'node:assert/strict';

export async function checkControl({dispatch,move,token,start,origin,db},race,frames) {
  const id = race.id, admin = {cookie:'holocron_admin_session='+token};
  const headers = {...admin,origin,'Content-Type':'application/json','X-Racing-Command':'1'};
  const control = origin+'/api/admin/racing', preview = control+'/preview', watch = origin+'/api/racing/watch';
  const post = (url,body,h=headers)=>dispatch(url,h,'POST',JSON.stringify(body));
  const get = async url=>(await dispatch(url,admin)).json();
  const backup = await get(control+'?backup=1');
  const original = await get(control);
  assert.equal(original.revision,0);
  assert.deepEqual(original.races.find(r=>r.id===id),{id,start,cancelled:false});
  const base = {action:'reserve',revision:0,id,start:start+60000};
  assert.equal((await post(control,base,{...headers,cookie:''})).status,401);
  assert.equal((await post(control,base,{...headers,origin:'https://foreign.invalid'})).status,403);
  const simultaneous = await Promise.all([post(control,base),post(control,{...base,start:start+120000})]);
  assert.deepEqual(simultaneous.map(r=>r.status).sort(),[200,409]);
  assert.equal((await get(control)).revision,1);
  assert.equal((await post(control,{action:'cancel',id,revision:1})).status,200);
  assert.equal((await get(control)).races[0].cancelled,true);
  assert.equal((await get(watch+'?race='+id)).phase,'OFFLINE');
  assert.equal((await post(control,{action:'restore',revision:2,backup:{...backup,packId:'wrong'}})).status,400);
  assert.equal((await post(control,{action:'restore',revision:2,backup})).status,200);
  assert.deepEqual((await get(control)).races,original.races);
  const state = await db.prepare('SELECT key,value FROM settings ORDER BY key').all();
  assert.equal(state.results.length,1);
  const t0 = start-3600001;
  const podiumAt = frames.find(([,shot])=>shot.phase.startsWith('PODIUM'))[0];
  const windows = [
    ['full',-3600000,race.end],['qualifying',-3600000,-120001],['preshow',-120000,-1],
    ['main',0,podiumAt-1],['podium',podiumAt,race.end],
  ];
  for(const [stage,offset,limit] of windows) {
    move(t0);
    const {status,headers:responseHeaders} = await post(preview,{id,stage});
    assert.equal(status,200);
    const tokenCookie = responseHeaders.get('set-cookie').split(';')[0];
    const h = {cookie:admin.cookie+'; '+tokenCookie};
    const snapshot = async()=> (await dispatch(preview,h)).json();
    const live = async() => {
      const response = await dispatch(preview+'?segment=live',h);
      assert.equal(response.status,200,stage);
      assert.match(response.headers.get('cache-control'),/no-store/);
      return response.json();
    };
    const firstChunk = await live();
    assert.equal(firstChunk.kind,'live');
    assert.equal(firstChunk.from,offset,stage+' starts inside its own window');
    assert.equal(firstChunk.through,offset);
    assert.deepEqual(firstChunk.frames,[[offset,frames.findLast(([at])=>at<=offset)[1]]]);
    assert.equal((await dispatch(preview+'?segment=live',{cookie:tokenCookie})).status,401);
    assert.equal((await dispatch(preview+'?segment=live',{cookie:admin.cookie+'; '+tokenCookie+'x'})).status,410);
    assert.equal((await dispatch(preview+'?segment=replay&from=0',h)).status,409);
    const first = await snapshot();
    assert.equal(first.offset,offset);assert.equal(first.phase,frames.findLast(([at])=>at<=offset)[1].phase);
    assert.equal((await dispatch(preview,{cookie:tokenCookie})).status,401);
    assert.equal((await dispatch(preview,{cookie:admin.cookie+'; '+tokenCookie+'x'})).status,410);
    assert.equal((await dispatch(preview+'?clock=0',h)).status,400);
    assert.equal((await dispatch(watch+'?offset=0',h)).status,409);
    assert.equal((await (await dispatch(watch,h)).json()).phase,'SCHEDULED');
    move(t0+100);assert.equal((await snapshot()).offset,offset+100);
    move(t0+3600000+race.end+1);
    const last = await snapshot();
    const lastChunk = await live();
    assert.equal(lastChunk.previewEnded,true);
    assert.equal(lastChunk.through,limit);
    assert(lastChunk.from>=offset);
    assert(lastChunk.frames.every(([at])=>at>=offset&&at<=limit),stage+' leaked adjacent stage');
    assert.equal(last.previewEnded,true);
    if(stage==='full') {
      assert.equal(last.phase,'FINAL');
      const replay = await dispatch(preview+'?segment=replay&from=0',h);
      assert.equal(replay.status,200);
      assert.equal((await replay.json()).kind,'replay');
      assert.equal((await (await dispatch(preview+'?offset=0',h)).json()).replayCursor,0);
    } else {
      assert.equal((await dispatch(preview+'?offset=0',h)).status,409);
      assert.equal(last.replayEnd,undefined);
      assert.equal(lastChunk.replayEnd,undefined);
      assert.equal((await dispatch(preview+'?segment=replay&from=0',h)).status,409);
    }
  }
  assert.deepEqual((await db.prepare('SELECT key,value FROM settings ORDER BY key').all()).results,state.results);
  move(start-3600000);
  assert.equal((await post(control,{action:'cancel',revision:3,id})).status,409);
  assert.equal((await post(control,{action:'restore',revision:3,backup:{...backup,races:backup.races.map(r=>({...r,start:r.start+60000}))}})).status,409);
  assert.equal((await get(control)).revision,3);
  move(t0);
}
