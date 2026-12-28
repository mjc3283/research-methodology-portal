const {json,method,passwordMatches,setSession}=require("../_lib");
module.exports=async function handler(req,res){
  if(!method(req,res,["POST"])) return;
  try {
    const b=typeof req.body==="string"?JSON.parse(req.body||"{}"):(req.body||{});
    const user=String(b.username||"");
    const pass=String(b.password||"");
    if(!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET) return json(res,503,{error:"Administrator access is not configured yet"});
    if(user!==process.env.ADMIN_USERNAME || !passwordMatches(pass)) return json(res,401,{error:"Invalid username or password"});
    setSession(res,user);
    return json(res,200,{ok:true});
  } catch { return json(res,400,{error:"Invalid request"}); }
};
