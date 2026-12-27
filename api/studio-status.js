const modules = {
 image: { key:"WAVESPEED_API_KEY", flag:"BELLE_IMAGE_ENABLED" },
 photo: { key:"WAVESPEED_API_KEY", flag:"BELLE_IMAGE_ENABLED" },
 video: { key:"WAVESPEED_API_KEY", flag:"BELLE_VIDEO_ENABLED" },
 ugc: { key:"WAVESPEED_API_KEY", flag:"BELLE_UGC_ENABLED" },
 avatar: { key:"WAVESPEED_API_KEY", flag:"BELLE_AVATAR_ENABLED" },
 voice: { key:"WAVESPEED_API_KEY", flag:"BELLE_VOICE_ENABLED" },
 captions: { key:"MIRAGE_API_KEY", flag:"BELLE_CAPTIONS_ENABLED" }
};
export default function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"Método no permitido. Este endpoint no genera contenido."});}
 const result={};
 for(const [name,m] of Object.entries(modules)){
  const configured=Boolean(process.env[m.key]);
  const enabled=process.env[m.flag]==="true";
  result[name]={configured,enabled,verified:false,state:!configured?"FALTA CONFIGURACIÓN":!enabled?"EN PAUSA — SIN CONSUMO":"REQUIERE VERIFICACIÓN"};
 }
 return res.status(200).json({modules:result,generation:false,message:"Diagnóstico de configuración únicamente. No valida saldo ni ejecuta modelos."});
}