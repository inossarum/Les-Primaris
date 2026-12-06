import {lounge,LOUNGE_PATHS} from "./lounge-service.mjs";
// Candidate application service, NOT a published Pages Function.
// verifyIdentity must be installed by a trusted server adapter; never pass client claims.
import {authorize} from "./authorization.mjs";
import {community,COMMUNITY_PATHS} from "./community-service.mjs";
import {communication,COMMUNICATION_PATHS} from "./communication-service.mjs";
import {operations} from "./operations-service.mjs";
import {academy,ACADEMY_PATHS} from "./academy-service.mjs";
import {recruitment} from "./recruitment-service.mjs";
import {administerMembers} from "./admin-service.mjs";
import {cleanProfile} from "../public/member.mjs";
import {SHIPS} from "../public/model.mjs";
import {FLEETS} from "../public/fleet.mjs";
const reply=(status,body)=>({status,body,headers:{"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8"}});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const subject=s=>typeof s==="string"&&s.length>0&&s.length<=200;
const modelId=id=>typeof id==="string"&&SHIPS.some(s=>s.id===id);
const fleetId=id=>id===null||(typeof id==="string"&&FLEETS.some(f=>f.id===id));
const available="((role='candidate' AND status='pending') OR (role IN ('member','moderator','administrator') AND status='active'))";
export function createMemberService({db,origin,verifyIdentity}={}){
 return async function handle(request){
  if(!db?.prepare||typeof verifyIdentity!=="function"||typeof origin!=="string"||!origin.startsWith("https://"))return reply(503,{error:"not_configured"});
  try{
   if(!request||!["/api/me","/api/hangar","/api/admin/members","/api/admin/invitations","/api/admin/invitations/revoke","/api/recruitment","/api/operations","/api/operations/civil","/api/operations/exercitus","/api/operations/create","/api/operations/join","/api/operations/leave","/api/operations/status","/api/operations/roster","/api/operations/crew","/api/operations/my-crew","/api/operations/assign","/api/operations/attendance","/api/operations/history","/api/academy","/api/academy/configure","/api/academy/roster","/api/academy/assess","/api/academy/award","/api/academy/revoke","/api/community","/api/community/directory","/api/community/post","/api/community/comment","/api/community/thread","/api/community/hide","/api/communication","/api/communication/contacts","/api/communication/send","/api/communication/read","/api/communication/sync","/api/communication/thread","/api/communication/thread/read","/api/communication/remove","/api/communication/report","/api/communication/reports","/api/communication/resolve",...LOUNGE_PATHS].includes(request.path))return reply(404,{error:"not_found"});
   const method=request.method;
   if(!["GET","PUT","DELETE"].includes(method)||request.path!=="/api/hangar"&&method==="DELETE")return reply(405,{error:"method_not_allowed"});
   if(method!=="GET"&&request.origin!==origin)return reply(403,{error:"origin_denied"});
   const identity=await verifyIdentity(request);
   if(!identity||!subject(identity.subject))return reply(401,{error:"authentication_required"});
   const id=identity.subject;
   const actor=await db.prepare("SELECT role,status FROM members WHERE subject=?").bind(id).first();
   if(["/api/admin/invitations","/api/admin/invitations/revoke","/api/recruitment"].includes(request.path)){if(method!=="PUT")return reply(405,{error:"method_not_allowed"});return await recruitment(db,identity,actor,request.path,request.body);}
   if(!actor)return reply(403,{error:"membership_required"});
   if(LOUNGE_PATHS.includes(request.path))return await lounge(db,{...actor,subject:id},request.path,method,request.body);
   if(COMMUNICATION_PATHS.includes(request.path))return await communication(db,{...actor,subject:id},request.path,method,request.body);
   if(COMMUNITY_PATHS.includes(request.path))return await community(db,{...actor,subject:id},request.path,method,request.body);
   if(ACADEMY_PATHS.includes(request.path))return await academy(db,{...actor,subject:id},request.path,method,request.body);
   if(request.path==="/api/operations"||request.path.startsWith("/api/operations/"))return await operations(db,{...actor,subject:id},request.path,method,request.body);
   if(request.path==="/api/admin/members")return await administerMembers(db,{subject:id,role:actor.role,status:actor.status,verified:true},method,request.body);
   const action=(request.path==="/api/me"?"profile":"hangar")+":"+(method==="GET"?"read":"write");
   if(!authorize({subject:id,role:actor.role,status:actor.status,verified:true},action,id))return reply(403,{error:"forbidden"});
   if(request.path==="/api/me"){
    if(method==="GET"){
     const row=await db.prepare("SELECT callsign,rp_name AS rpName,desired_department AS department,bio,role,status,assigned_department AS assignedDepartment,rank_id AS rankId,revision FROM members WHERE subject=? AND "+available).bind(id).first();
     return row?reply(200,{...row}):reply(403,{error:"forbidden"});
    }
    const b=request.body;if(!exact(b,["profile","revision"])||!Number.isSafeInteger(b.revision)||b.revision<0)return reply(400,{error:"invalid_payload"});
    const p=cleanProfile(b.profile);if(!p)return reply(400,{error:"invalid_profile"});
    const r=await db.prepare("UPDATE members SET callsign=?,rp_name=?,desired_department=?,bio=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE subject=? AND revision=? AND "+available+" RETURNING revision").bind(p.callsign,p.rpName,p.department,p.bio,id,b.revision).first();
    return r?.revision===b.revision+1?reply(200,{revision:r.revision}):reply(409,{error:"conflict_or_membership_changed"});
   }
   if(method==="GET"){
    const r=await db.prepare("SELECT h.model_id AS modelId,h.fleet_id AS fleetId FROM member_hangar h JOIN members m ON m.subject=h.subject WHERE h.subject=? AND ((m.role='candidate' AND m.status='pending') OR (m.role IN ('member','moderator','administrator') AND m.status='active')) ORDER BY h.model_id").bind(id).all();
    return reply(200,{items:(r.results??[]).map(row=>({modelId:row.modelId,fleetId:row.fleetId}))});
   }
   const b=request.body;
   if(method==="PUT"){
    if(!exact(b,["modelId","fleetId"])||!modelId(b.modelId)||!fleetId(b.fleetId))return reply(400,{error:"invalid_hangar_entry"});
    const r=await db.prepare("INSERT INTO member_hangar(subject,model_id,fleet_id) SELECT subject,?,? FROM members WHERE subject=? AND "+available+" ON CONFLICT(subject,model_id) DO UPDATE SET fleet_id=excluded.fleet_id").bind(b.modelId,b.fleetId,id).run();
    return r.meta?.changes===1?reply(200,{ok:true}):reply(403,{error:"membership_changed"});
   }
   if(!exact(b,["modelId"])||!modelId(b.modelId))return reply(400,{error:"invalid_hangar_entry"});
   await db.prepare("DELETE FROM member_hangar WHERE subject=? AND model_id=? AND EXISTS (SELECT 1 FROM members WHERE subject=? AND "+available+")").bind(id,b.modelId,id).run();
   return reply(200,{ok:true});
  }catch{return reply(503,{error:"service_unavailable"});}
 };
}
