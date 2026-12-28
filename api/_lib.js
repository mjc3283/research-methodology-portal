const { neon } = require("@neondatabase/serverless");
const crypto = require("node:crypto");

function db() {
  if (!process.env.DATABASE_URL) throw new Error("Analytics database is not configured");
  return neon(process.env.DATABASE_URL);
}
function safeEqual(a,b) {
  const aa=Buffer.from(String(a||""));
  const bb=Buffer.from(String(b||""));
  return aa.length===bb.length && crypto.timingSafeEqual(aa,bb);
}
function passwordMatches(password) {
  const stored=process.env.ADMIN_PASSWORD_HASH||"";
  const parts=stored.split("$");
  if(parts.length!==3 || parts[0]!=="scrypt") return false;
  const salt=parts[1], expected=Buffer.from(parts[2],"hex");
  if(!salt || expected.length!==64) return false;
  const actual=crypto.scryptSync(String(password),salt,64);
  return crypto.timingSafeEqual(actual,expected);
}
function sign(value) {
  return crypto.createHmac("sha256",process.env.SESSION_SECRET).update(value).digest("hex");
}
function setSession(res,username) {
  const payload=Buffer.from(JSON.stringify({u:username,e:Date.now()+8*60*60*1000,n:crypto.randomBytes(16).toString("hex")})).toString("base64url");
  const token=payload+"."+sign(payload);
  res.setHeader("Set-Cookie", "rm_admin="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800");
}
function clearSession(res) {
  res.setHeader("Set-Cookie","rm_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0");
}
function isAdmin(req) {
  const cookie=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("rm_admin="));
  if(!cookie || !process.env.SESSION_SECRET) return false;
  const token=cookie.slice(9), parts=token.split(".");
  if(parts.length!==2 || !safeEqual(sign(parts[0]),parts[1])) return false;
  try {
    const p=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"));
    return p.u===process.env.ADMIN_USERNAME && Number(p.e)>Date.now();
  } catch { return false; }
}
function json(res,status,body) {
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(body));
}
function method(req,res,allowed) {
  if(!allowed.includes(req.method)) { res.setHeader("Allow",allowed.join(", ")); json(res,405,{error:"Method not allowed"}); return false; }
  return true;
}
module.exports={db,passwordMatches,setSession,clearSession,isAdmin,json,method};
