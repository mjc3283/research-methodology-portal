const {db,json,method,isAdmin}=require("../_lib");
module.exports=async function handler(req,res){
  if(!method(req,res,["GET"])) return;
  if(!isAdmin(req)) return json(res,401,{error:"Unauthorised"});
  const raw=Number(req.query?.days||30);
  const days=[7,30,90].includes(raw)?raw:30;
  try {
    const sql=db();
    const [totals]=await sql`SELECT
      COUNT(*) FILTER (WHERE event_type='page_view')::int AS page_views,
      COUNT(DISTINCT visitor_hash)::int AS unique_visitors,
      COUNT(DISTINCT session_hash)::int AS sessions,
      COUNT(*) FILTER (WHERE event_type='module_open')::int AS module_opens,
      COUNT(*) FILTER (WHERE event_type='lesson_open')::int AS lesson_opens,
      COUNT(*) FILTER (WHERE event_type='quiz_attempt')::int AS quiz_attempts,
      COUNT(*) FILTER (WHERE event_type='lesson_complete')::int AS lesson_completions,
      COUNT(*) FILTER (WHERE event_type='module_complete')::int AS module_completions,
      COALESCE(SUM(duration_seconds) FILTER (WHERE event_type='heartbeat'),0)::int AS tracked_seconds
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')`;
    const [previous]=await sql`SELECT
      COUNT(*) FILTER (WHERE event_type='page_view')::int AS page_views,
      COUNT(DISTINCT visitor_hash)::int AS unique_visitors,
      COUNT(DISTINCT session_hash)::int AS sessions,
      COUNT(*) FILTER (WHERE event_type='lesson_complete')::int AS lesson_completions
      FROM learning_events WHERE created_at >= now()-(${days*2} * interval '1 day')
      AND created_at < now()-(${days} * interval '1 day')`;
    const daily=await sql`SELECT date_trunc('day',created_at)::date::text AS day,
      COUNT(*) FILTER (WHERE event_type='page_view')::int AS page_views,
      COUNT(DISTINCT visitor_hash)::int AS visitors,
      COUNT(DISTINCT session_hash)::int AS sessions
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')
      GROUP BY 1 ORDER BY 1`;
    const modules=await sql`SELECT module_name AS name,
      COUNT(*) FILTER (WHERE event_type='module_open')::int AS opens,
      COUNT(DISTINCT session_hash) FILTER (WHERE event_type='module_open')::int AS sessions,
      COUNT(*) FILTER (WHERE event_type='module_complete')::int AS completions
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')
      AND module_name<>'' GROUP BY 1 ORDER BY opens DESC LIMIT 20`;
    const lessons=await sql`SELECT lesson_name AS name,module_name AS module,
      COUNT(*) FILTER (WHERE event_type='lesson_open')::int AS opens,
      COUNT(DISTINCT session_hash) FILTER (WHERE event_type='lesson_open')::int AS learners,
      COUNT(*) FILTER (WHERE event_type='lesson_complete')::int AS completions
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')
      AND lesson_name<>'' GROUP BY 1,2 ORDER BY opens DESC LIMIT 30`;
    const funnel=await sql`SELECT event_type,COUNT(DISTINCT session_hash)::int AS sessions
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')
      AND event_type IN ('page_view','module_open','lesson_open','quiz_attempt','lesson_complete','module_complete')
      GROUP BY event_type`;
    const recent=await sql`SELECT event_type,page,module_name,lesson_name,created_at
      FROM learning_events WHERE created_at >= now()-(${days} * interval '1 day')
      ORDER BY created_at DESC LIMIT 25`;
    const coverage=await sql`SELECT MIN(created_at) AS first_event,MAX(created_at) AS last_event,COUNT(*)::int AS events FROM learning_events`;
    return json(res,200,{days,totals,previous,daily,modules,lessons,funnel,recent,coverage:coverage[0]||{}});
  } catch(e) { return json(res,500,{error:"Analytics database is unavailable"}); }
};
