import test from 'node:test';
import assert from 'node:assert/strict';
import {workflowHandler} from './netlify/functions/inbound-workflow.mjs';
import {plan} from './js/inbound-plan.mjs';
const valid={channel:'Website form',owner:'Sales queue',minutes:30};
const base='https://preview.example/.netlify/functions/inbound-workflow';
test('verified account storage is private, deletable and bound to the same origin',async()=>{
  let usr=null;const db=new Map();
  const handler=workflowHandler({identify:async()=>usr,store:()=>({get:async k=>db.get(k)??null,setJSON:async(k,v)=>db.set(k,v),delete:async k=>db.delete(k)})});
  const send=(method='GET',data=undefined,origin='https://preview.example')=>handler(new Request(base,{method,headers:{origin,'content-type':'application/json'},...(data?{body:JSON.stringify(data)}:{})}));
  assert.equal((await send()).status,401);
  usr={id:'alpha'};assert.equal((await send('PUT',valid)).status,401);
  usr={id:'alpha',confirmedAt:'2026-12-19'};assert.equal((await send('PUT',valid,'https://other.example')).status,403);
  assert.equal((await send('PUT',{...valid,minutes:4})).status,400);
  assert.equal((await send('PUT',{...valid,account:'beta'})).status,200);
  assert.deepEqual((await (await send()).json()).workflow,valid);
  usr={id:'beta',confirmedAt:'2026-12-19'};assert.equal((await (await send()).json()).workflow,null);
  usr={id:'alpha',confirmedAt:'2026-12-19'};assert.equal((await send('DELETE')).status,200);
  assert.equal((await (await send()).json()).workflow,null);
});
test('public plan is tailored and actionable',()=>{
 assert.match(plan(valid).join(' '),/Sales queue.*30 minutes/);
 assert.deepEqual(plan({...valid,owner:'unknown'}),[]);
});
