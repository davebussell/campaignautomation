import {getUser} from '@netlify/identity';
import {getStore} from '@netlify/blobs';
import {normalize} from '../../js/inbound-plan.mjs';
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
export function workflowHandler({identify,store,origin}){return async(req)=>{
 if(!['GET','PUT','DELETE'].includes(req.method))return reply(405,{error:'Unsupported method'});
 if(req.method!=='GET'&&req.headers.get('origin')!==(origin||new URL(req.url).origin))return reply(403,{error:'Wrong origin'});
 let user;try{user=await identify();}catch{return reply(401,{error:'Sign in again'});}
 if(!user?.id||!user.confirmedAt)return reply(401,{error:'Verify your email and sign in'});
 const key='account/'+encodeURIComponent(user.id);
 try{
 if(req.method==='GET')return reply(200,{workflow:await store().get(key,{type:'json'})});
 if(req.method==='DELETE'){await store().delete(key);return reply(200,{workflow:null});}
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'JSON required'});
 const reader=req.body?.getReader();if(!reader)return reply(400,{error:'Missing workflow'});
 let size=0, raw='', decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();return reply(413,{error:'Workflow too large'});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
 let input;try{input=normalize(JSON.parse(raw));}catch{}if(!input)return reply(400,{error:'Invalid workflow'});
 await store().setJSON(key,input);return reply(200,{workflow:input});
 }catch{return reply(503,{error:'Saved workflows are temporarily unavailable'});}
}};
export default workflowHandler({identify:getUser,store:()=>getStore({name:'inbound-workflows',consistency:'strong'})});
