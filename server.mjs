import http from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';

const key = process.env.WAVESPEED_API_KEY;
const access = process.env.BELLE_ACCESS_TOKEN;
const base = 'https://api.wavespeed.ai/api/v3';
const jobs = new Map();
const rate = new Map();
const models = { image: 'wavespeed-ai/z-image/turbo' };
const allowedOrigin = process.env.BELLE_ORIGIN || '';
const port = Number(process.env.PORT || 3000);

function same(a,b) {
  if (!a || !b) return false;
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
function send(res,status,data,origin) {
  const headers={'Content-Type':'application/json','Cache-Control':'no-store'};
  if(origin && origin===allowedOrigin) headers['Access-Control-Allow-Origin']=origin;
  res.writeHead(status,headers); res.end(JSON.stringify(data));
}
async function body(req) {
  let s='';
  for await(const c of req) { s+=c; if(s.length>8192) throw new Error('Contenido demasiado grande'); }
  return JSON.parse(s);
}
async function wave(path, options={}) {
  const response=await fetch(base+path,{...options,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000)});
  const json=await response.json();
  if(!response.ok || json.code!==200) throw new Error('Proveedor no disponible o solicitud rechazada');
  return json.data;
}
const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin || '';
  if(origin && origin!==allowedOrigin) return send(res,403,{error:'Origen no permitido'});
  if(req.method==='OPTIONS') {
    res.writeHead(204,{'Access-Control-Allow-Origin':allowedOrigin,'Access-Control-Allow-Methods':'POST,GET,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type'}); return res.end();
  }
  if(!same(req.headers.authorization?.replace(/^Bearer /,''),access)) return send(res,401,{error:'Acceso no autorizado'},origin);
  if(!key) return send(res,503,{error:'WaveSpeed no configurado'},origin);
  const now=Date.now(), recent=(rate.get('global')||[]).filter(t=>now-t<60000);
  if(recent.length>=5) return send(res,429,{error:'Límite temporal de solicitudes'},origin);
  try {
    if(req.method==='POST' && req.url==='/api/generate') {
      const {prompt,size='1024*1024',type='image'}=await body(req);
      if(!models[type] || typeof prompt!=='string' || !prompt.trim() || prompt.length>2000 || !['1024*1024','768*1344','1344*768'].includes(size)) return send(res,400,{error:'Parámetros inválidos'},origin);
      rate.set('global',[...recent,now]);
      const data=await wave('/'+models[type],{method:'POST',body:JSON.stringify({prompt:prompt.trim(),size})});
      const id=randomUUID(); jobs.set(id,{providerId:data.id,created:now});
      return send(res,202,{id,status:data.status},origin);
    }
    const match=req.url.match(/^\/api\/result\/([a-f0-9-]+)$/);
    if(req.method==='GET' && match) {
      const job=jobs.get(match[1]);
      if(!job || now-job.created>86400000) return send(res,404,{error:'Proyecto no encontrado'},origin);
      const data=await wave('/predictions/'+encodeURIComponent(job.providerId)+'/result');
      return send(res,200,{id:match[1],status:data.status,outputs:data.outputs||[]},origin);
    }
    return send(res,404,{error:'Ruta no encontrada'},origin);
  } catch { return send(res,502,{error:'No se pudo completar la solicitud'},origin); }
});
if(!key || !access || !allowedOrigin) console.warn('Configura WAVESPEED_API_KEY, BELLE_ACCESS_TOKEN y BELLE_ORIGIN antes de usar.');
server.listen(port);
