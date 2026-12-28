const {json,method,clearSession}=require("../_lib");
module.exports=async function handler(req,res){
  if(!method(req,res,["POST"])) return;
  clearSession(res);
  return json(res,200,{ok:true});
};
