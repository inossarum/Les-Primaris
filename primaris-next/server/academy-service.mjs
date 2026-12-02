// Academy uses existing Formation operations and confirmed crew attendance.
// Actor authority is checked again inside each mutation; no automatic diplomas.
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const idOk=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const subjectOk=v=>typeof v==="string"&&v.length>0&&v.length<=200;
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const admin="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role='administrator')";
const projection="r.result,r.assessed_at AS assessedAt,r.awarded_at AS awardedAt,r.revoked_at AS revokedAt,CASE WHEN r.revoked_at IS NOT NULL THEN 'revoked' WHEN r.awarded_at IS NOT NULL THEN 'awarded' ELSE 'assessed' END AS status";
export const ACADEMY_PATHS=["/api/academy","/api/academy/configure","/api/academy/roster","/api/academy/assess","/api/academy/award","/api/academy/revoke"];
export async function academy(db,actor,path,method,b){
 if(!actor||actor.status!=="active"||!["member","moderator","administrator"].includes(actor.role))return reply(403,{error:"forbidden"});
 const subject=actor.subject,now=Math.floor(Date.now()/1000),canManage=actor.role==="administrator";
 if(path==="/api/academy"){
  if(method!=="GET")return reply(405,{error:"method_not_allowed"});
  const sessions=await db.prepare("SELECT o.id,o.title,o.sector,o.starts_at AS startsAt,o.status,s.qualification,COALESCE(m.callsign,'') AS instructorName,COALESCE(s.instructor=?,0) AS instructor FROM operations o LEFT JOIN academy_sessions s ON s.operation_id=o.id LEFT JOIN members m ON m.subject=s.instructor WHERE o.kind='Formation' AND "+active+" ORDER BY o.starts_at DESC,o.id LIMIT 101").bind(subject,subject).all();
  const personal=await db.prepare("SELECT o.id,o.title,o.sector,s.qualification,"+projection+" FROM academy_results r JOIN academy_sessions s ON s.operation_id=r.operation_id JOIN operations o ON o.id=r.operation_id WHERE r.subject=? AND "+active+" ORDER BY r.assessed_at DESC,o.id LIMIT 101").bind(subject,subject).all();
  let instructors=[];
  if(canManage){const x=await db.prepare("SELECT subject AS target,callsign,rp_name AS rpName FROM members WHERE status='active' AND role IN ('member','moderator','administrator') AND "+admin+" ORDER BY callsign,subject LIMIT 100").bind(subject).all();instructors=x.results.map(x=>({...x}));}
  return reply(200,{sessions:sessions.results.slice(0,100).map(x=>({...x,instructor:Boolean(x.instructor)})),qualifications:personal.results.slice(0,100).map(x=>({...x})),truncated:sessions.results.length>100||personal.results.length>100,canManage,instructors});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(path==="/api/academy/configure"){
  if(!canManage)return reply(403,{error:"forbidden"});
  if(!exact(b,["id","instructor","qualification"])||!idOk(b.id)||!subjectOk(b.instructor)||typeof b.qualification!=="string"||!b.qualification.trim()||b.qualification.length>100)return reply(400,{error:"invalid_training"});
  const r=await db.prepare("INSERT INTO academy_sessions(operation_id,instructor,qualification,configured_by,configured_at) SELECT o.id,m.subject,?,?,? FROM operations o JOIN members m ON m.subject=? AND m.status='active' AND m.role IN ('member','moderator','administrator') WHERE o.id=? AND o.kind='Formation' AND o.status IN ('open','closed') AND o.starts_at>? AND "+admin+" ON CONFLICT(operation_id) DO NOTHING").bind(b.qualification.trim(),subject,now,b.instructor,b.id,now,subject).run();
  return r.meta?.changes===1?reply(201,{ok:true}):reply(409,{error:"training_conflict"});
 }
 if(path==="/api/academy/roster"){
  if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_training"});
  const access=await db.prepare("SELECT s.instructor FROM academy_sessions s WHERE s.operation_id=? AND "+active).bind(b.id,subject).first();
  if(!access||(!canManage&&access.instructor!==subject))return reply(403,{error:"forbidden"});
  const r=await db.prepare("SELECT p.subject AS target,m.callsign,m.rp_name AS rpName,m.status,COALESCE(c.attendance,'unconfirmed') AS attendance,r.result,r.awarded_at AS awardedAt,r.revoked_at AS revokedAt FROM operation_participants p JOIN academy_sessions s ON s.operation_id=p.operation_id JOIN members m ON m.subject=p.subject LEFT JOIN operation_crew c ON c.operation_id=p.operation_id AND c.subject=p.subject LEFT JOIN academy_results r ON r.operation_id=p.operation_id AND r.subject=p.subject WHERE p.operation_id=? AND "+active+" AND (s.instructor=? OR "+admin+") ORDER BY m.callsign,p.subject LIMIT 64").bind(b.id,subject,subject,subject).all();
  return reply(200,{items:r.results.map(x=>({...x,self:x.target===subject}))});
 }
 const assess=path==="/api/academy/assess";
 if(!exact(b,assess?["id","target","result"]:["id","target"])||!idOk(b.id)||!subjectOk(b.target))return reply(400,{error:"invalid_payload"});
 if(assess){
  if(!["passed","failed"].includes(b.result))return reply(400,{error:"invalid_result"});
  const session=await db.prepare("SELECT instructor FROM academy_sessions WHERE operation_id=?").bind(b.id).first();
  if(!session||session.instructor!==subject||b.target===subject)return reply(403,{error:"forbidden"});
  const r=await db.prepare("INSERT INTO academy_results(operation_id,subject,result,assessed_by,assessed_at) SELECT o.id,p.subject,?,?,? FROM academy_sessions s JOIN operations o ON o.id=s.operation_id JOIN operation_participants p ON p.operation_id=o.id JOIN operation_crew c ON c.operation_id=o.id AND c.subject=p.subject JOIN members m ON m.subject=p.subject WHERE o.id=? AND p.subject=? AND s.instructor=? AND p.subject<>s.instructor AND o.status='closed' AND o.starts_at<=? AND c.attendance='present' AND m.status='active' AND m.role IN ('member','moderator','administrator') AND "+active+" ON CONFLICT(operation_id,subject) DO NOTHING").bind(b.result,subject,now,b.id,b.target,subject,now,subject).run();
  return r.meta?.changes===1?reply(201,{ok:true}):reply(409,{error:"assessment_conflict"});
 }
 if(!canManage||b.target===subject)return reply(403,{error:"forbidden"});
 if(path==="/api/academy/award"){
  const r=await db.prepare("UPDATE academy_results SET awarded_by=?,awarded_at=? WHERE operation_id=? AND subject=? AND result='passed' AND awarded_at IS NULL AND revoked_at IS NULL AND assessed_by<>? AND "+admin+" AND EXISTS (SELECT 1 FROM operations o JOIN operation_crew c ON c.operation_id=o.id JOIN members m ON m.subject=c.subject WHERE o.id=academy_results.operation_id AND c.subject=academy_results.subject AND o.status='completed' AND o.starts_at<=? AND c.attendance='present' AND m.status='active' AND m.role IN ('member','moderator','administrator'))").bind(subject,now,b.id,b.target,subject,subject,now).run();
  return r.meta?.changes===1?reply(200,{ok:true}):reply(409,{error:"award_conflict"});
 }
 if(path==="/api/academy/revoke"){
  const r=await db.prepare("UPDATE academy_results SET revoked_by=?,revoked_at=? WHERE operation_id=? AND subject=? AND awarded_at IS NOT NULL AND revoked_at IS NULL AND "+admin).bind(subject,now,b.id,b.target,subject).run();
  return r.meta?.changes===1?reply(200,{ok:true}):reply(409,{error:"revocation_conflict"});
 }
 return reply(404,{error:"not_found"});
}
