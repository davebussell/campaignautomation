import {channels, owners, windows, plan, normalize} from './inbound-plan.mjs';
import {mountAccount} from './workflow-account.mjs';
import {track} from './workflow-events.mjs';

const $ = (q) => document.querySelector(q);
const el = $('#plan'), stat = $('#save-status'), result = $('#result');
const save = $('#save'), remove = $('#delete'), reopen = $('#reopen');
const endpoint = '/.netlify/functions/inbound-workflow';
const pendingKey = 'campaign-inbound-draft';
let epoch = 0, saved = null, account = null;

for (const [k,vs] of [['channel',channels],['owner',owners],['minutes',windows]]) {
  for (const v of vs) el.elements[k].add(new Option(v,v));
}
el.hidden = false;
const value = () => normalize(Object.fromEntries(new FormData(el)));
function show(v) {
  if (!v) return;
  for (const [k,x] of Object.entries(v)) el.elements[k].value = x;
  result.replaceChildren(...plan(v).map(s => {
    const li = document.createElement('li');
    li.textContent = s;
    return li;
  }));
  save.hidden = !account;
}
function draft() {
  try { return normalize(JSON.parse(sessionStorage.getItem(pendingKey))); }
  catch { return null; }
}
function forget() {
  try { sessionStorage.removeItem(pendingKey); } catch {}
}
function remember() {
  // Only hold a pre-sign-in draft in this tab. Never cache a restored account record.
  if (account?.signedIn()) { forget(); return; }
  try { sessionStorage.setItem(pendingKey,JSON.stringify(value())); } catch {}
}
function reset() {
  epoch++;
  saved = null;
  forget();
  remove.hidden = reopen.hidden = save.hidden = true;
  result.replaceChildren();
  el.reset();
  stat.textContent = '';
}
el.addEventListener('change', () => {
  remember();
  if (result.children.length) show(value());
  if (saved) {
    reopen.hidden = false;
    stat.textContent = 'You have unsaved changes.';
  }
});
el.addEventListener('submit', (e) => {
  e.preventDefault();
  remember();
  show(value());
  track('inbound_plan_created');
});
const localDraft = draft();
if (localDraft) show(localDraft);
async function send(method,workflow) {
  const response = await fetch(endpoint,{
    method, cache:'no-store', credentials:'same-origin',
    ...(workflow ? {headers:{'Content-Type':'application/json'},body:JSON.stringify(workflow)} : {})
  });
  if (!response.ok) {
    const err = new Error('request failed');
    err.status = response.status;
    throw err;
  }
  return response.json();
}
async function restore() {
  const now = ++epoch;
  try {
    const {workflow, savedOn} = await send('GET');
    if (now !== epoch) return;
    saved = normalize(workflow);
    remove.hidden = !saved;
    reopen.hidden = !saved || !draft();
    if (saved && !draft()) show(saved);
    stat.textContent = !saved ? 'No saved workflow yet.' :
      !reopen.hidden ? 'Your draft is open. Saving replaces the workflow in your account.' :
      'Saved workflow loaded' + (savedOn ? ' from ' + savedOn : '') + '.';
  } catch (e) {
    if (now !== epoch) return;
    if (e.status === 401) account.requireSignIn();
    else stat.textContent = 'Could not load your saved workflow. Please reload before saving.';
  }
}
export async function start(fragment) {
  account = await mountAccount($('#account'), {resume:restore, onLogout:reset, fragment});
  if (account && result.children.length) save.hidden = false;
  if (account?.signedIn()) await restore();
}

reopen.addEventListener('click', () => {
  forget();
  show(saved);
  reopen.hidden = true;
  stat.textContent = 'Saved workflow restored.';
});
async function write(method) {
  if (!account || save.disabled || remove.disabled) return;
  save.disabled = remove.disabled = true;
  try {
    if (!await account.canSave()) { account.focus(); return; }
    if (method === 'DELETE' && !confirm('Delete the saved workflow from your account?')) return;
    const now = ++epoch;
    const input = method === 'PUT' ? value() : undefined;
    try {
      const response = await send(method,input);
      if (now !== epoch) return;
      if (method === 'DELETE') {
        reset();
        stat.textContent = 'Saved workflow deleted.';
        return;
      }
      forget();
      saved = normalize(response.workflow);
      remove.hidden = false;
      reopen.hidden = JSON.stringify(saved) === JSON.stringify(value());
      stat.textContent = reopen.hidden ? 'Workflow saved to your account.' : 'You have unsaved changes.';
      track('inbound_workflow_saved');
      if (response.returning) track('inbound_repeat_save');
    } catch (e) {
      if (now !== epoch) return;
      if (e.status === 401) { account.requireSignIn(); account.focus(); }
      else stat.textContent = 'Could not update your saved workflow. Please try again.';
    }
  } finally { save.disabled = remove.disabled = false; }
}
save.addEventListener('click', () => write('PUT'));
remove.addEventListener('click', () => write('DELETE'));
