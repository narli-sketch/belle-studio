// Bellé Studio AI — Mirage/Captions server-side proxy (Vercel Node runtime).
// Required server env: MIRAGE_API_KEY, BELLE_API_SECRET.
// Do not expose either value in browser code or the public repository.
const BASE = 'https://api.mirage.app/v1';
export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  const secret = process.env.BELLE_API_SECRET;
  const key = process.env.MIRAGE_API_KEY;
  if (!secret || !key) return res.status(503).json({error:'Configuración pendiente'});
  const supplied = req.headers['x-belle-access'];
  if (typeof supplied !== 'string' || supplied !== secret) return res.status(401).json({error:'Acceso no autorizado'});
  if (req.method !== 'GET') return res.status(405).json({error:'Método no permitido'});
  const id = req.query.id;
  if (id && (typeof id !== 'string' || !/^video_[A-Za-z0-9_-]+$/.test(id))) return res.status(400).json({error:'ID inválido'});
  try {
    const url = id ? BASE+'/videos/'+encodeURIComponent(id) : BASE+'/caption-templates';
    const upstream = await fetch(url,{headers:{'x-api-key':key},signal:AbortSignal.timeout(15000)});
    if (!upstream.ok) return res.status(upstream.status).json({error:'Mirage no pudo completar la consulta'});
    return res.status(200).json(await upstream.json());
  } catch { return res.status(502).json({error:'Servicio temporalmente no disponible'}); }
}
