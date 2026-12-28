export default async function handler(req,res){
 if(req.method!=="GET") return res.status(405).json({error:"Method not allowed"});
 if(!process.env.HEYGEN_API_KEY) return res.status(503).json({error:"HeyGen no configurado"});
 const language=typeof req.query.language==="string"&&/^[a-z]{2}$/.test(req.query.language)?req.query.language:"es";
 try{
  const response=await fetch("https://api.heygen.com/v3/models/audio/voices?type=public&limit=30&language="+encodeURIComponent(language),{headers:{"X-Api-Key":process.env.HEYGEN_API_KEY}});
  if(!response.ok) return res.status(502).json({error:"No se pudo consultar HeyGen"});
  const payload=await response.json();
  const voices=(payload.data||payload.items||[]).filter(v=>v.status==="ACTIVE").map(v=>({id:v.voice_id,name:v.name,language:v.language,locale:v.locale,gender:v.gender,preview:v.preview_audio_url}));
  res.setHeader("Cache-Control","public, max-age=300");
  return res.status(200).json({provider:"HeyGen",voices});
 }catch{return res.status(502).json({error:"No se pudo consultar HeyGen"});}
}