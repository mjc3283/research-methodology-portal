(function(){
  "use strict";
  const API="/api/events";
  function id(key,bytes){
    try{let v=localStorage.getItem(key);if(!v){v=crypto.randomUUID();localStorage.setItem(key,v)}return v}catch(e){return crypto.randomUUID()}
  }
  const visitor=id("rm_anon_visitor_v1",16);
  let session;
  try{session=sessionStorage.getItem("rm_anon_session_v1");if(!session){session=crypto.randomUUID();sessionStorage.setItem("rm_anon_session_v1",session)}}catch(e){session=crypto.randomUUID()}
  let lastActivity=Date.now(), seconds=0, currentModule="", currentLesson="";
  function send(type,extra){
    const payload=Object.assign({event_type:type,visitor_id:visitor,session_id:session,page:location.pathname,module:currentModule,lesson:currentLesson},extra||{});
    try{fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),keepalive:true,credentials:"same-origin"}).catch(()=>{})}catch(e){}
  }
  send("page_view");
  function label(el){return (el&&el.textContent||"").replace(/\s+/g," ").trim().slice(0,180)}
  document.addEventListener("click",function(e){
    const lesson=e.target.closest(".lesson-link");
    if(lesson){const wrap=lesson.closest(".module");const mn=wrap&&wrap.querySelector(".module-name");if(mn)currentModule=label(mn);currentLesson=label(lesson).replace(/^✓\\s*/,"");send("lesson_open");return}
    const module=e.target.closest(".module button");
    if(module){const mn=module.querySelector(".module-name");currentModule=label(mn)||label(module);send("module_open");return}
    const btn=e.target.closest("button");
    if(btn){
      const t=label(btn).toLowerCase();
      if(btn.id.endsWith("_check") || /quiz|check answer|submit answer|check response/.test(t)) send("quiz_attempt");
      if(btn.id==="completeBtn" || /mark.*complete|complete lesson|finish lesson/.test(t)) send("lesson_complete");
    }
  },true);
  setInterval(function(){
    if(document.visibilityState==="visible"){seconds+=15;send("heartbeat",{duration_seconds:15})}
  },15000);
  ["pointerdown","keydown","scroll","touchstart"].forEach(ev=>document.addEventListener(ev,()=>{lastActivity=Date.now()},{passive:true}));
  try{
    const originalSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      const before=localStorage.getItem(key);
      const result=originalSet.call(this,key,value);
      if(this===localStorage && (key==="rmCompleted" || key==="rmModulePassed")){
        try{const oldCount=JSON.parse(before||"[]").length;const newCount=JSON.parse(value||"[]").length;if(newCount>oldCount)send(key==="rmCompleted"?"lesson_complete":"module_complete")}catch(e){}
      }
      return result;
    };
  }catch(e){}
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden" && seconds>0){send("session_end");seconds=0}});
  window.addEventListener("pagehide",function(){if(seconds>0)send("session_end")});
})();