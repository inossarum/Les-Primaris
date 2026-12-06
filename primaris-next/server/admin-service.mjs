// Administrator-only directory and audited membership transition. Never accepts actor claims from the browser.
import {authorize} from "./authorization.mjs";
import {DEPARTMENTS,RANK_GROUPS} from "../public/careers.mjs";
const reply=(status,body)=>({status,body,headers:{"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"}});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const ranks=new Set(RANK_GROUPS.flatMap(g=>g[1]));
const adminRole="role='administrator' AND status='active'";
const guard="subject=? AND revision=? AND subject<>? AND role<>'administrator' AND EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a."+adminRole+")";
export async function administerMembers(db,actor,method,b){
 if(!actor||actor.verified!==true||actor.role!=="administrator"||actor.status!=="active")return reply(403,{error:"forbidden"});
 const id=actor.subject;
 if(method==="GET"){
  const r=await db.prepare("SELECT subject AS target,callsign,rp_name AS rpName,role,status,assigned_department AS assignedDepartment,rank_id AS rankId,revision FROM members WHERE EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a."+adminRole+") ORDER BY subject LIMIT 101").bind(id).all();
  const items=(r.results??[]).slice(0,100).map(row=>({...row,editable:row.target!==id&&row.role!=="administrator"}));
  return reply(200,{items,truncated:(r.results??[]).length>100});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(!exact(b,["target","role","status","assignedDepartment","rankId","revision"])||typeof b.target!=="string"||!b.target||b.target.length>200||!["candidate","member","moderator"].includes(b.role)||!Number.isSafeInteger(b.revision)||b.revision<0||b.revision>=Number.MAX_SAFE_INTEGER)return reply(400,{error:"invalid_payload"});
 if(!(b.role==="candidate"?["pending","suspended"]:["active","suspended"]).includes(b.status))return reply(400,{error:"invalid_status"});
 const d=DEPARTMENTS.find(x=>x.id===b.assignedDepartment);
 if(b.assignedDepartment!==null&&!d||b.rankId!==null&&(!ranks.has(b.rankId)||d?.category!=="Militaire")||b.role==="candidate"&&(b.assignedDepartment!==null||b.rankId!==null))return reply(400,{error:"invalid_assignment"});
 if(!authorize(actor,"membership:manage",b.target))return reply(403,{error:"forbidden"});
 const target=await db.prepare("SELECT role,status,assigned_department AS assignedDepartment,rank_id AS rankId,revision FROM members WHERE subject=?").bind(b.target).first();
 if(!target)return reply(404,{error:"not_found"});
 if(target.role==="administrator")return reply(403,{error:"protected_administrator"});
 if(target.revision!==b.revision)return reply(409,{error:"conflict"});
 if(typeof db.batch!=="function")return reply(503,{error:"transaction_unavailable"});
 const audit=JSON.stringify({event:"membership_updated",before:{role:target.role,status:target.status,assignedDepartment:target.assignedDepartment,rankId:target.rankId},after:{role:b.role,status:b.status,assignedDepartment:b.assignedDepartment,rankId:b.rankId},revision:b.revision+1});
 const where=[b.target,b.revision,id,id];
 // Both statements have exactly the same authorization and revision predicate and execute in one D1 transaction.
 const results=await db.batch([
  db.prepare("INSERT INTO membership_audit(actor_subject,target_subject,action) SELECT ?,subject,? FROM members WHERE "+guard).bind(id,audit,...where),
  db.prepare("UPDATE members SET role=?,status=?,assigned_department=?,rank_id=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE "+guard+" RETURNING revision").bind(b.role,b.status,b.assignedDepartment,b.rankId,...where)
 ]);
 const counts=[results[0]?.meta?.changes,results[1]?.results?.length];
 if(counts[0]===0&&counts[1]===0)return reply(409,{error:"conflict_or_membership_changed"});
 if(counts[0]!==1||counts[1]!==1)return reply(503,{error:"transaction_unconfirmed"});
 return reply(200,{revision:b.revision+1});
}
