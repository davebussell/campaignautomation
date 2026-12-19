import { getUser } from '@netlify/identity';
import { getDeployStore, getStore } from '@netlify/blobs';
import { normalize } from '../../js/inbound-plan.mjs';

const reply = (status, data) => Response.json(data, {
  status, headers: {'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex'}
});

// Deploy previews must never read or replace the production workflow.
export function openStore(context, site = getStore, preview = getDeployStore) {
  const options = {name:'inbound-workflows', consistency:'strong'};
  return context?.deploy?.context === 'production' ? site(options) : preview(options);
}

async function readPlan(req) {
  const reader = req.body?.getReader();
  if (!reader) return {error:reply(400, {error:'Missing workflow'})};
  const decoder = new TextDecoder();
  let size = 0, raw = '';
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2048) {
      await reader.cancel();
      return {error:reply(413, {error:'Workflow too large'})};
    }
    raw += decoder.decode(value, {stream:true});
  }
  let workflow;
  try { workflow = normalize(JSON.parse(raw + decoder.decode())); } catch {}
  return workflow ? {workflow} : {error:reply(400, {error:'Invalid workflow'})};
}

export function workflowHandler({identify, store, origin, today = () => new Date().toISOString().slice(0,10)}) {
  return async (req, context) => {
    if (!['GET','PUT','DELETE'].includes(req.method)) return reply(405,{error:'Unsupported method'});
    if (req.method !== 'GET' && req.headers.get('origin') !== (origin || new URL(req.url).origin)) {
      return reply(403,{error:'Wrong origin'});
    }
    let user;
    try { user = await identify(); } catch { return reply(401,{error:'Sign in again'}); }
    if (!user?.id || !user.confirmedAt) return reply(401,{error:'Verify your email and sign in'});
    const key = 'account/' + encodeURIComponent(user.id);
    try {
      if (req.method === 'DELETE') {
        await store(context).delete(key);
        return reply(200, {workflow:null});
      }
      if (req.method === 'GET') {
        const record = await store(context).get(key,{type:'json'});
        return reply(200, {workflow:normalize(record), savedOn:record?.savedOn ?? null});
      }
      if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
        return reply(415,{error:'JSON required'});
      }
      const {workflow,error} = await readPlan(req);
      if (error) return error;
      const db = store(context);
      const prior = await db.get(key,{type:'json'});
      const savedOn = today();
      const returning = Boolean(prior?.savedOn && prior.savedOn < savedOn);
      await db.setJSON(key,{...workflow,savedOn});
      return reply(200,{workflow,savedOn,returning});
    } catch {
      return reply(503,{error:'Saved workflows are temporarily unavailable'});
    }
  };
}

export default workflowHandler({identify:getUser, store:openStore});
