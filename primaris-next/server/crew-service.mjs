import {SHIP_CATALOG} from "../public/catalog.mjs";
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const idOk=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const admin="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role='administrator')";
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const projection="c.crew,c.model_id AS modelId,c.position,c.seat,COALESCE(c.attendance,'unconfirmed') AS attendance,COALESCE(c.revision,0) AS revision";
const join=" FROM operation_participants p JOIN operations o ON o.id=p.operation_id LEFT JOIN operation_crew c ON c.operation_id=p.operation_id AND c.subject=p.subject ";
const positions=["pilot","copilot","gunner","engineer","medic","cargo","scout","passenger"];
export const CREW_PATHS=["/api/operations/crew","/api/operations/my-crew","/api/operations/assign","/api/operations/attendance","/api/operations/history"];
export async function crews(db,actor,path,method,b){
 if(!actor||actor.status!=="active"||!["member","moderator","administrator"].includes(actor.role))return reply(403,{error:"forbidden"});
 const subject=actor.subject,now=Math.floor(Date.now()/1000);
 if(path==="/api/operations/history"){
  if(method!=="GET")return reply(405,{error:"method_not_allowed"});
  const r=await db.prepare("SELECT o.id,o.title,o.sector,o.kind,o.starts_at AS startsAt,"+projection+join+"WHERE p.subject=? AND o.status='completed' AND "+active+" ORDER BY o.starts_at DESC,o.id LIMIT 101").bind(subject,subject).all();
  return reply(200,{items:r.results.slice(0,100).map(x=>({...x})),truncated:r.results.length>100});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(path==="/api/operations/my-crew"){
  if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_operation"});
  const r=await db.prepare("SELECT "+projection+join+"WHERE o.id=? AND p.subject=? AND "+active).bind(b.id,subject,subject).first();
  return reply(200,{assignment:r?{...r}:null});
 }
 if(actor.role!=="administrator")return reply(403,{error:"forbidden"});
 if(path==="/api/operations/crew"){
  if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_operation"});
  const r=await db.prepare("SELECT p.subject AS target,m.callsign,m.rp_name AS rpName,m.status,"+projection+join+"JOIN members m ON m.subject=p.subject WHERE o.id=? AND "+admin+" ORDER BY p.joined_at,p.subject LIMIT 64").bind(b.id,subject).all();
  return reply(200,{items:r.results.map(x=>({...x}))});
 }
 const assign=path==="/api/operations/assign";
 if(!exact(b,assign?["id","target","crew","modelId","position","seat","revision"]:["id","target","attendance","revision"])||!idOk(b.id)||typeof b.target!=="string"||!b.target||b.target.length>200||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=Number.MAX_SAFE_INTEGER)return reply(400,{error:"invalid_payload"});
 const guard="o.id=? AND p.subject=? AND COALESCE(c.revision,0)=? AND "+admin;
 if(assign){
  if(typeof b.crew!=="string"||!b.crew.trim()||b.crew.length>40||!SHIP_CATALOG.some(x=>x.id===b.modelId)||!positions.includes(b.position)||!Number.isInteger(b.seat)||b.seat<1||b.seat>64)return reply(400,{error:"invalid_assignment"});
  const label=b.crew.trim();
  const r=await db.prepare("INSERT INTO operation_crew(operation_id,subject,crew,model_id,position,seat,updated_by,updated_at) SELECT o.id,p.subject,?,?,?,?,?,?"+join+"JOIN members m ON m.subject=p.subject WHERE "+guard+" AND m.status='active' AND m.role IN ('member','moderator','administrator') AND o.status IN ('open','closed') AND o.starts_at>? AND NOT EXISTS (SELECT 1 FROM operation_crew k WHERE k.operation_id=o.id AND k.subject<>p.subject AND k.crew=? AND (k.seat=? OR k.model_id<>?)) ON CONFLICT(operation_id,subject) DO UPDATE SET crew=excluded.crew,model_id=excluded.model_id,position=excluded.position,seat=excluded.seat,revision=operation_crew.revision+1,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(label,b.modelId,b.position,b.seat,subject,now,b.id,b.target,b.revision,subject,now,label,b.seat,b.modelId).run();
  return r.meta?.changes===1?reply(200,{revision:b.revision+1}):reply(409,{error:"assignment_conflict"});
 }
 if(!["present","absent","unconfirmed"].includes(b.attendance))return reply(400,{error:"invalid_attendance"});
 const r=await db.prepare("INSERT INTO operation_crew(operation_id,subject,attendance,updated_by,updated_at) SELECT o.id,p.subject,?,?,?"+join+"WHERE "+guard+" AND o.status='closed' AND o.starts_at<=? ON CONFLICT(operation_id,subject) DO UPDATE SET attendance=excluded.attendance,revision=operation_crew.revision+1,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(b.attendance,subject,now,b.id,b.target,b.revision,subject,now).run();
 return r.meta?.changes===1?reply(200,{revision:b.revision+1}):reply(409,{error:"attendance_conflict"});
}
