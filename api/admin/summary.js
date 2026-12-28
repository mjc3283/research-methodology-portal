const {db,json,method,isAdmin}=require("../_lib");
module.exports=async function handler(req,res){
  if(!method(req,res,["GET"])) return;
  if(!isAdmin(req)) return json(res,401,{error:"Unauthorised"});
  try {
    const sql=db();
    const [totals]=await sql `SELECT COUNT(*) FILTER (WHERE event_type='page_view')::int AS page_views, COUNT(DISTINCT visitor_hash)::int AS unique_visitors, COUNT(DISTINCT session_hash)::int AS sessions, COUNT(*) FILTER (WHERE event_type='module_open')::int AS module_opens, COUNT(*) FILTER (WHERE event_type='lesson_open')::int AS lesson_opens, COUNT(*) FILTER (WHERE event_type='quiz_attempt')::int AS quiz_attempts, COUNT(*) FILTER (WHERE event_type='lesson_complete')::int AS lesson_completions, COUNT(*) FILTER (WHERE event_type='module_complete')::int AS module_completions, COALESCE(SUM(duration_seconds),0)::int AS tracked_seconds FROM learning_events WHERE created_at >= now()-interval '30 days'`;
    const daily=await sql `SELECT date_trunc('day',created_at)::date::text AS day, COUNT(*) FILTER (WHERE event_type='page_view')::int AS page_views, COUNT(DISTINCT visitor_hash)::int AS visitors FROM learning_events WHERE created_at >= now()-interval '30 days' GROUP BY 1 ORDER BY 1`;
    const modules=await sql `SELECT module_name AS name, COUNT(*)::int AS opens FROM learning_events WHERE event_type='module_open' AND created_at >= now()-interval '30 days' AND module_name<>'' GROUP BY 1 ORDER BY opens DESC LIMIT 20`;
    const lessons=await sql `SELECT lesson_name AS name, COUNT(*)::int AS opens FROM learning_events WHERE event_type='lesson_open' AND created_at >= now()-interval '30 days' AND lesson_name<>'' GROUP BY 1 ORDER BY opens DESC LIMIT 30`;
    const recent=await sql `SELECT event_type, page, module_name, lesson_name, created_at FROM learning_events ORDER BY created_at DESC LIMIT 30`;
    return json(res,200,{totals,daily,modules,lessons,recent});
  } catch(e) { return json(res,500,{error:"Analytics database is unavailable"}); }
};
