import {crews,CREW_PATHS} from "./crew-service.mjs";
// Operations are game/RP events. All actor identities originate from the verified server session.
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const str=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const idOk=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const admin="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role='administrator')";
export async function operations(db,actor,path,method,b){
 if(!actor||actor.status!=="active"||!["member","moderator","administrator"].includes(actor.role))return reply(403,{error:"forbidden"});
 const subject=actor.subject,now=Math.floor(Date.now()/1000),canManage=actor.role==="administrator";
 if(CREW_PATHS.includes(path))return crews(db,actor,path,method,b);
 if(["/api/operations","/api/operations/civil","/api/operations/exercitus"].includes(path)){
  const sector=path.endsWith("/civil")?"Civil":path.endsWith("/exercitus")?"Militaire":null;
  if(method!=="GET")return reply(405,{error:"method_not_allowed"});
  const r=await db.prepare("SELECT o.id,o.title,o.sector,o.kind,o.location,o.description,o.starts_at AS startsAt,o.capacity,o.status,o.revision,(SELECT count(*) FROM operation_participants p WHERE p.operation_id=o.id) AS participants, EXISTS (SELECT 1 FROM operation_participants p WHERE p.operation_id=o.id AND p.subject=?) AS joined FROM operations o WHERE "+active+(sector?" AND o.sector=?":"")+" ORDER BY CASE WHEN o.starts_at>=? THEN 0 ELSE 1 END,CASE WHEN o.starts_at>=? THEN o.starts_at ELSE -o.starts_at END,o.id LIMIT 101").bind(subject,subject,...(sector?[sector]:[]),now,now).all();
  return reply(200,{items:r.results.slice(0,100).map(x=>({...x,joined:Boolean(x.joined)})),truncated:r.results.length>100,canManage});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(path==="/api/operations/create"){
  if(!canManage)return reply(403,{error:"forbidden"});
  if(!exact(b,["title","sector","kind","location","description","startsAt","capacity"])||!str(b.title,100)||!["Civil","Militaire"].includes(b.sector)||!str(b.kind,60)||!str(b.location,100)||!str(b.description,1200)||!Number.isSafeInteger(b.startsAt)||b.startsAt<=now||b.startsAt>now+366*86400||!Number.isInteger(b.capacity)||b.capacity<1||b.capacity>64)return reply(400,{error:"invalid_operation"});
  const id=crypto.randomUUID();
  const r=await db.prepare("INSERT INTO operations(id,title,sector,kind,location,description,starts_at,capacity,creator,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE "+admin+" AND (SELECT count(*) FROM operations WHERE creator=? AND created_at>=?)<30").bind(id,b.title.trim(),b.sector,b.kind.trim(),b.location.trim(),b.description.trim(),b.startsAt,b.capacity,subject,now,subject,subject,now-86400).run();
  return r.meta?.changes===1?reply(201,{id}):reply(409,{error:"permission_or_limit"});
 }
 if(path==="/api/operations/status"){
  if(!canManage)return reply(403,{error:"forbidden"});
  if(!exact(b,["id","status","revision"])||!idOk(b.id)||!["open","closed","completed","cancelled"].includes(b.status)||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=Number.MAX_SAFE_INTEGER)return reply(400,{error:"invalid_transition"});
  const r=await db.prepare("UPDATE operations SET status=?,revision=revision+1 WHERE id=? AND revision=? AND "+admin+" AND ((status='open' AND ? IN ('closed','cancelled')) OR (status='closed' AND (?='cancelled' OR (?='open' AND starts_at>?) OR (?='completed' AND starts_at<=?))))").bind(b.status,b.id,b.revision,subject,b.status,b.status,b.status,now,b.status,now).run();
  return r.meta?.changes===1?reply(200,{revision:b.revision+1}):reply(409,{error:"transition_conflict"});
 }
 if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_operation"});
 if(path==="/api/operations/roster"){
  if(!canManage)return reply(403,{error:"forbidden"});
  const r=await db.prepare("SELECT m.callsign,m.rp_name AS rpName,m.status FROM operation_participants p JOIN members m ON m.subject=p.subject WHERE p.operation_id=? AND "+admin+" ORDER BY p.joined_at,m.callsign LIMIT 64").bind(b.id,subject).all();
  return reply(200,{items:r.results.map(x=>({...x}))});
 }
 if(path==="/api/operations/leave"){
  await db.prepare("DELETE FROM operation_participants WHERE operation_id=? AND subject=? AND "+active+" AND EXISTS (SELECT 1 FROM operations o WHERE o.id=? AND o.status IN ('open','closed') AND o.starts_at>?)").bind(b.id,subject,subject,b.id,now).run();
  const r=await db.prepare("SELECT 1 AS joined FROM operation_participants WHERE operation_id=? AND subject=?").bind(b.id,subject).first();
  return r?reply(409,{error:"operation_locked"}):reply(200,{ok:true});
 }
 // One SQL write: capacity, future start, membership and duplicate conditions cannot race.
 if(path==="/api/operations/join"){
  const r=await db.prepare("INSERT INTO operation_participants(operation_id,subject,joined_at) SELECT o.id,?,? FROM operations o WHERE o.id=? AND o.status='open' AND o.starts_at>? AND "+active+" AND (SELECT count(*) FROM operation_participants p WHERE p.operation_id=o.id)<o.capacity ON CONFLICT(operation_id,subject) DO NOTHING").bind(subject,now,b.id,now,subject).run();
  if(r.meta?.changes===1)return reply(200,{ok:true});
  const exists=await db.prepare("SELECT 1 AS joined FROM operation_participants WHERE operation_id=? AND subject=? AND "+active).bind(b.id,subject,subject).first();
  return exists?reply(200,{ok:true}):reply(409,{error:"operation_unavailable"});
 }
 return reply(404,{error:"not_found"});
}
