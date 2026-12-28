const {db,json,method}=require("./_lib");
const crypto=require("node:crypto");
module.exports=async function handler(req,res){
  if(!method(req,res,["POST"])) return;
  try {
    const body=typeof req.body==="string"?JSON.parse(req.body||"{}"):(req.body||{});
    const allowed=new Set(["page_view","module_open","lesson_open","quiz_attempt","lesson_complete","module_complete","session_end","heartbeat"]);
    if(!allowed.has(body.event_type)) return json(res,400,{error:"Invalid event"});
    const rawId=String(body.visitor_id||"");
    const rawSession=String(body.session_id||"");
    if(!/^[a-f0-9-]{32,40}$/i.test(rawId) || !/^[a-f0-9-]{16,40}$/i.test(rawSession)) return json(res,400,{error:"Invalid anonymous identifiers"});
    const visitor=crypto.createHmac("sha256",process.env.ANON_ID_SECRET||process.env.SESSION_SECRET).update(rawId).digest("hex");
    const session=crypto.createHmac("sha256",process.env.ANON_ID_SECRET||process.env.SESSION_SECRET).update(rawSession).digest("hex");
    const page=String(body.page||"/portal.html").slice(0,120);
    const moduleName=String(body.module||"").slice(0,180);
    const lesson=String(body.lesson||"").slice(0,180);
    const duration=Math.max(0,Math.min(3600,Number(body.duration_seconds)||0));
    await db() `INSERT INTO learning_events (visitor_hash,session_hash,event_type,page,module_name,lesson_name,duration_seconds,created_at) VALUES (${visitor},${session},${body.event_type},${page},${moduleName},${lesson},${duration},now())`;
    return json(res,202,{ok:true});
  } catch(e) { return json(res,500,{error:"Event could not be recorded"}); }
};
