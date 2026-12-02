// Private text-only community. Actor derives from a verified server session.
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const idOk=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const mod="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('moderator','administrator'))";
const authorName="CASE WHEN m.status='active' THEN COALESCE(NULLIF(m.callsign,''),NULLIF(m.rp_name,''),'Membre sans indicatif') ELSE 'Ancien membre' END";
const projection="e.id,e.body,e.created_at AS createdAt,"+authorName+" AS authorName,e.author=? AS mine";
const row=x=>({...x,mine:Boolean(x.mine)});
export const COMMUNITY_PATHS=["/api/community","/api/community/directory","/api/community/post","/api/community/comment","/api/community/thread","/api/community/hide"];
export async function community(db,actor,path,method,b){
 if(!actor||actor.status!=="active"||!["member","moderator","administrator"].includes(actor.role))return reply(403,{error:"forbidden"});
 const subject=actor.subject,now=Math.floor(Date.now()/1000),canModerate=actor.role!=="member";
 if(path==="/api/community"||path==="/api/community/directory"){
  if(method!=="GET")return reply(405,{error:"method_not_allowed"});
  if(path.endsWith("/directory")){
   const r=await db.prepare("SELECT callsign,rp_name AS rpName,assigned_department AS assignedDepartment,rank_id AS rankId FROM members WHERE status='active' AND role IN ('member','moderator','administrator') AND "+active+" ORDER BY callsign,rp_name,subject LIMIT 101").bind(subject).all();
   return reply(200,{items:r.results.slice(0,100).map(x=>({...x})),truncated:r.results.length>100});
  }
  const r=await db.prepare("SELECT "+projection+",(SELECT count(*) FROM community_entries c WHERE c.parent_id=e.id AND c.hidden_at IS NULL) AS comments FROM community_entries e JOIN members m ON m.subject=e.author WHERE e.parent_id IS NULL AND e.hidden_at IS NULL AND "+active+" ORDER BY e.created_at DESC,e.id DESC LIMIT 31").bind(subject,subject).all();
  return reply(200,{items:r.results.slice(0,30).map(row),truncated:r.results.length>30,canModerate});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(path.endsWith("/post")||path.endsWith("/comment")){
  const comment=path.endsWith("/comment");
  if(!exact(b,comment?["id","body"]:["body"])||(comment&&!idOk(b.id))||typeof b.body!=="string"||!b.body.trim()||b.body.length>(comment?1000:2000))return reply(400,{error:"invalid_content"});
  const id=crypto.randomUUID(),parent=comment?b.id:null;
  const r=await db.prepare("INSERT INTO community_entries(id,parent_id,author,body,created_at) SELECT ?,?,?,?,? WHERE "+active+" AND (SELECT count(*) FROM community_entries WHERE author=? AND created_at>=? AND "+(comment?"parent_id IS NOT NULL":"parent_id IS NULL")+")<?"+(comment?" AND EXISTS (SELECT 1 FROM community_entries p WHERE p.id=? AND p.parent_id IS NULL AND p.hidden_at IS NULL)":"")).bind(id,parent,subject,b.body.trim(),now,subject,subject,now-86400,comment?100:20,...(comment?[parent]:[])).run();
  return r.meta?.changes===1?reply(201,{id}):reply(409,{error:"publication_conflict_or_limit"});
 }
 if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_id"});
 if(path.endsWith("/thread")){
  const p=await db.prepare("SELECT id FROM community_entries WHERE id=? AND parent_id IS NULL AND hidden_at IS NULL AND "+active).bind(b.id,subject).first();
  if(!p)return reply(404,{error:"not_found"});
  const r=await db.prepare("SELECT "+projection+" FROM community_entries e JOIN members m ON m.subject=e.author JOIN community_entries p ON p.id=e.parent_id WHERE p.id=? AND p.hidden_at IS NULL AND e.hidden_at IS NULL AND "+active+" ORDER BY e.created_at DESC,e.id DESC LIMIT 51").bind(subject,b.id,subject).all();
  return reply(200,{items:r.results.slice(0,50).map(row).reverse(),truncated:r.results.length>50});
 }
 if(path.endsWith("/hide")){
  const r=await db.prepare("UPDATE community_entries SET hidden_at=?,hidden_by=? WHERE id=? AND hidden_at IS NULL AND "+active+" AND (author=? OR "+mod+")").bind(now,subject,b.id,subject,subject,subject).run();
  return r.meta?.changes===1?reply(200,{ok:true}):reply(403,{error:"hide_denied"});
 }
 return reply(404,{error:"not_found"});
}
