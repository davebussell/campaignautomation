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

import {openStore} from './netlify/functions/inbound-workflow.mjs';
import {track} from './js/workflow-events.mjs';
import {readFile} from 'node:fs/promises';

test('a new deploy never shares the production workflow store unless it runs in production', () => {
  const site = () => 'site', preview = () => 'preview';
  for (const deploy of [{context:'deploy-preview'},{context:'branch-deploy'},{}]) {
    assert.equal(openStore({deploy},site,preview),'preview');
  }
  assert.equal(openStore({deploy:{context:'production'}},site,preview),'site');
});

test('repeat use requires a later UTC day and a successful explicit save', async () => {
  let day = '2026-12-19', stored = null, available = true;
  const db = {
    get:async() => stored,
    setJSON:async(_,data) => { if (!available) throw new Error(); stored = data; },
    delete:async() => { stored = null; }
  };
  const handler = workflowHandler({identify:async()=>({id:'one',confirmedAt:day}),store:()=>db,today:()=>day});
  const run = (method='GET',data) => handler(new Request(base,{
    method, headers:{'content-type':'application/json',origin:'https://preview.example'},
    body:data ? JSON.stringify(data) : undefined
  }));
  assert.equal((await run('PUT',{...valid,minutes:[10]})).status,400);
  assert.equal((await run('PUT',{...valid,padding:'0'.repeat(2100)})).status,413);
  assert.equal((await (await run('PUT',{...valid,savedOn:'2025-01-01',person:'irrelevant'})).json()).returning,false);
  assert.deepEqual(stored,{...valid,savedOn:day});
  assert.equal((await (await run('PUT',valid)).json()).returning,false);
  day = '2026-12-20';
  const response = await run();
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.deepEqual(await response.json(),{workflow:valid,savedOn:'2026-12-19'});
  available = false;
  assert.equal((await run('PUT',valid)).status,503);
  available = true;
  assert.equal((await (await run('PUT',valid)).json()).returning,true);
  assert.equal((await (await run('PUT',valid)).json()).returning,false);
  await run('DELETE');
  assert.equal(stored,null);
});

test('consent required for each action and no user data sent', () => {
  const actions = [];
  let consent = null;
  const browser = {
    localStorage:{getItem:()=>JSON.stringify(consent)},
    gtag:(...args)=>actions.push(args),
    location:{hash:'',origin:'https://preview.example',search:'?unsent=extra'}
  };
  track('inbound_workflow_saved',browser);
  consent = {analytics:false,ads:true};
  track('inbound_workflow_saved',browser);
  consent = {analytics:true};
  track('unapproved_event',browser);
  browser.location.hash = '#confirmation_token=test';
  track('inbound_workflow_saved',browser);
  browser.location.hash = '';
  assert.deepEqual(actions,[]);
  for (const name of ['inbound_plan_created','inbound_email_verified','inbound_workflow_saved','inbound_repeat_save']) {
    track(name,browser);
    assert.deepEqual(actions.at(-1),['event',name,{page_location:'https://preview.example/workflows/inbound/'}]);
  }
  assert.equal(actions.length,4);
});

test('public template, safe form default and discovery survive a site rebuild', async () => {
  const [page,guide,generator,sitemap] = await Promise.all(
    ['workflows/inbound/index.html','automations/index.html','_build/build-automations.js','sitemap.xml']
      .map(path => readFile(path,'utf8'))
  );
  assert.equal(page.match(/<h1>/g).length,1);
  assert.match(page,/Review unanswered enquiries/);
  assert.match(page,/<form method="post" hidden>/);
  assert.match(page,/rel="canonical" href="https:\/\/campaignautomation.co\/workflows\/inbound\/"/);
  for (const text of [guide,generator,sitemap]) assert.ok(text.includes('/workflows/inbound/'));
});
