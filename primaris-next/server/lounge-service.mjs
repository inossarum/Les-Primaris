export const LOUNGE_PATHS=Object.freeze(["/api/lounge","/api/lounge/send","/api/lounge/remove"]);
const result=(status,body)=>({status,body});
const memberRoles=["member","moderator","administrator"];
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const only=(value,key)=>!!value&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).length===1&&typeof value[key]==="string"&&Object.hasOwn(value,key);
export async function lounge(db,actor,path,method,payload){
 if(!actor||actor.status!=="active"||!memberRoles.includes(actor.role))return result(403,{error:"forbidden"});
 const subject=actor.subject, now=Math.floor(Date.now()/1000), staff=actor.role!=="member";
 if(path===LOUNGE_PATHS[0]){
  if(method!=="GET")return result(405,{error:"method_not_allowed"});
  const rows=await db.prepare("SELECT c.id,c.body,c.created_at AS createdAt,c.author=? AS mine,CASE WHEN m.status='active' THEN COALESCE(NULLIF(m.callsign,''),NULLIF(m.rp_name,''),'Membre sans indicatif') ELSE 'Ancien membre' END AS authorName FROM lounge_chat c JOIN members m ON m.subject=c.author WHERE c.body IS NOT NULL AND "+active+" ORDER BY c.seq DESC LIMIT 51").bind(subject,subject).all();
  return result(200,{items:rows.results.slice(0,50).reverse().map(x=>({...x,mine:Boolean(x.mine)})),truncated:rows.results.length>50,canModerate:staff});
 }
 if(method!=="PUT")return result(405,{error:"method_not_allowed"});
 if(path===LOUNGE_PATHS[1]){
  if(!only(payload,"body")||payload.body.length>1000||!payload.body.trim())return result(400,{error:"invalid_message"});
  const id=crypto.randomUUID();
  const r=await db.prepare("INSERT INTO lounge_chat(id,author,body,created_at) SELECT ?,?,?,? WHERE "+active+" AND (SELECT COUNT(*) FROM lounge_chat WHERE author=? AND created_at>=?)<12 RETURNING id").bind(id,subject,payload.body.trim(),now,subject,subject,now-60).first();
  return Boolean(r?.id)?result(201,{id}):result(429,{error:"rate_limited"});
 }
 if(path===LOUNGE_PATHS[2]){
  if(!only(payload,"id")||!/^[a-f0-9-]{36}$/.test(payload.id))return result(400,{error:"invalid_id"});
  const r=await db.prepare("UPDATE lounge_chat SET body=NULL WHERE id=? AND body IS NOT NULL AND "+active+" AND (author=? OR EXISTS (SELECT 1 FROM members m WHERE m.subject=? AND m.status='active' AND m.role IN ('moderator','administrator'))) RETURNING id").bind(payload.id,subject,subject,subject).first();
  return Boolean(r?.id)?result(200,{ok:true}):result(403,{error:"remove_denied"});
 }
 return result(404,{error:"not_found"});
}
