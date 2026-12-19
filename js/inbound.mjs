import {channels,owners,windows,plan,normalize} from './inbound-plan.mjs';
import {mountAccount} from './workflow-account.mjs';
const $=(q)=>document.querySelector(q), el=$('#plan'), stat=$('#save-status');
const endpoint='/.netlify/functions/inbound-workflow';
const pendingKey='campaign-inbound-draft';
let epoch=0;
for(const [k,vs] of [['channel',channels],['owner',owners],['minutes',windows]])for(const v of vs)el.elements[k].add(new Option(v,v));
const value=()=>normalize(Object.fromEntries(new FormData(el)));
function show(v){if(!v)return;for(const [k,x] of Object.entries(v))el.elements[k].value=x;$('#result').replaceChildren(...plan(v).map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));$('#save').hidden=false;}
function draft(){try{return normalize(JSON.parse(sessionStorage.getItem(pendingKey)));}catch{return null;}}
function remember(){try{sessionStorage.setItem(pendingKey,JSON.stringify(value()));}catch{}}
el.addEventListener('change',remember);el.addEventListener('submit',(e)=>{e.preventDefault();remember();show(value());});
const localDraft=draft();if(localDraft)show(localDraft);
async function send(method,workflow){const response=await fetch(endpoint,{method,cache:'no-store',credentials:'same-origin',...(workflow?{headers:{'Content-Type':'application/json'},body:JSON.stringify(workflow)}:{})});if(!response.ok){const err=new Error('request failed');err.status=response.status;throw err;}return response.json();}
async function restore(){const now=epoch;try{const {workflow}=await send('GET');if(now!==epoch)return;$('#delete').hidden=!workflow;if(!draft()&&workflow)show(workflow);stat.textContent=workflow?'One workflow is saved to your account.':'No saved workflow yet.';}catch(e){if(now===epoch&&e.status!==401)stat.textContent='Could not load saved workflows.';}}
const account=await mountAccount($('#account'),{resume:restore,onLogout:()=>{epoch++;$('#delete').hidden=true;$('#save').hidden=true;$('#result').replaceChildren();el.reset();try{sessionStorage.removeItem(pendingKey);}catch{}stat.textContent='Signed out. Saved workflow hidden.';}});
await restore();
$('#save').addEventListener('click',async()=>{remember();if(!await account.canSave()){account.focus();return;}const now=epoch;try{await send('PUT',value());if(now===epoch){$('#delete').hidden=false;stat.textContent='Workflow saved to your account.';}}catch(e){if(now===epoch){stat.textContent='Could not save your workflow.';if(e.status===401){account.requireSignIn();account.focus();}}}});
$('#delete').addEventListener('click',async()=>{const now=epoch;try{await send('DELETE');if(now===epoch){$('#delete').hidden=true;stat.textContent='Saved workflow deleted.';}}catch{if(now===epoch)stat.textContent='Could not delete your saved workflow.';}});
