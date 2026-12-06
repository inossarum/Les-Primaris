// Application-level isolation: even moderators only see their own messages.
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const idOk=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const active="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('member','moderator','administrator'))";
const mod="EXISTS (SELECT 1 FROM members a WHERE a.subject=? AND a.status='active' AND a.role IN ('moderator','administrator'))";
const name=m=>"CASE WHEN "+m+".status='active' THEN COALESCE(NULLIF("+m+".callsign,''),NULLIF("+m+".rp_name,''),'Membre sans indicatif') ELSE 'Ancien membre' END";
export const COMMUNICATION_PATHS=["/api/communication","/api/communication/contacts","/api/communication/send","/api/communication/read","/api/communication/sync","/api/communication/thread","/api/communication/thread/read","/api/communication/remove","/api/communication/report","/api/communication/reports","/api/communication/resolve"];
export async function communication(db,actor,path,method,b){
 if(!actor||actor.status!=="active"||!["member","moderator","administrator"].includes(actor.role))return reply(403,{error:"forbidden"});
 const subject=actor.subject,now=Math.floor(Date.now()/1000),canModerate=actor.role!=="member";
 if(["/api/communication","/api/communication/contacts","/api/communication/reports"].includes(path)){
  if(method!=="GET")return reply(405,{error:"method_not_allowed"});
  if(path.endsWith("/contacts")){
   const r=await db.prepare("SELECT c.id,m.callsign,m.rp_name AS rpName FROM communication_contacts c JOIN members m ON m.subject=c.subject WHERE m.subject<>? AND m.status='active' AND m.role IN ('member','moderator','administrator') AND "+active+" ORDER BY m.callsign,c.id LIMIT 101").bind(subject,subject).all();
   return reply(200,{items:r.results.slice(0,100).map(x=>({...x})),truncated:r.results.length>100});
  }
  if(path.endsWith("/reports")){
   if(!canModerate)return reply(403,{error:"forbidden"});
   const r=await db.prepare("SELECT r.id,r.entry_id AS entryId,r.reason,r.created_at AS createdAt,r.decision,r.resolved_at AS resolvedAt,e.body,"+name("m")+" AS authorName,e.hidden_at AS hiddenAt FROM community_reports r JOIN community_entries e ON e.id=r.entry_id JOIN members m ON m.subject=e.author WHERE "+mod+" ORDER BY (r.decision IS NOT NULL),r.created_at DESC,r.id LIMIT 101").bind(subject).all();
   return reply(200,{items:r.results.slice(0,100).map(x=>({...x})),truncated:r.results.length>100});
  }
  const r=await db.prepare(`WITH recent AS (
    SELECT * FROM (SELECT id,body,sender,recipient,created_at,read_at FROM communication_messages WHERE recipient=? AND is_removed=0 ORDER BY created_at DESC,id DESC LIMIT 51)
    UNION ALL SELECT * FROM (SELECT id,body,sender,recipient,created_at,read_at FROM communication_messages WHERE sender=? AND is_removed=0 ORDER BY created_at DESC,id DESC LIMIT 51)
   ), selected AS (SELECT * FROM recent ORDER BY created_at DESC,id DESC LIMIT 51)
   SELECT x.id,x.body,x.created_at AS createdAt,x.read_at AS readAt,x.sender=? AS mine,${name("s")} AS senderName,${name("t")} AS recipientName,
    CASE WHEN x.sender=? THEN tc.id ELSE sc.id END AS peerId
   FROM selected x JOIN members s ON s.subject=x.sender JOIN members t ON t.subject=x.recipient JOIN communication_contacts sc ON sc.subject=x.sender JOIN communication_contacts tc ON tc.subject=x.recipient
   WHERE ${active} ORDER BY x.created_at DESC,x.id DESC`).bind(subject,subject,subject,subject,subject).all();
  const n=await db.prepare("SELECT c.id AS peerId,count(*) AS count,SUM(count(*)) OVER () AS total FROM communication_messages x JOIN communication_contacts c ON c.subject=x.sender WHERE x.recipient=? AND x.read_at IS NULL AND x.is_removed=0 AND "+active+" GROUP BY c.id ORDER BY count DESC,c.id LIMIT 100").bind(subject,subject).all();
  return reply(200,{items:r.results.slice(0,50).map(x=>({...x,mine:Boolean(x.mine)})),unread:n.results[0]?.total??0,unreadByPeer:n.results.map(({peerId,count})=>({peerId,count})),truncated:r.results.length>50,canModerate});
 }
 if(method!=="PUT")return reply(405,{error:"method_not_allowed"});
 if(path.endsWith("/sync")){
  if(!exact(b,["peer"])||!(b.peer===null||idOk(b.peer)))return reply(400,{error:"invalid_sync"});
  // Start with the actor's current authorization, and read version counters
  // only. No message bodies or other members' inbox state can enter this reply.
  const row=await db.prepare("SELECT g.contacts_version AS contacts,g.lounge_version AS lounge,coalesce((SELECT i.version FROM comm_sync_inbox i WHERE i.subject=?),0) AS inbox,CASE WHEN ? IS NULL THEN NULL ELSE coalesce((SELECT t.version FROM communication_contacts c JOIN comm_sync_threads t ON t.left_subject=min(?,c.subject) AND t.right_subject=max(?,c.subject) WHERE c.id=?),0) END AS thread FROM comm_sync_global g WHERE g.id=1 AND "+active).bind(subject,b.peer,subject,subject,b.peer,subject).first();
  return row?reply(200,{...row}):reply(403,{error:"forbidden"});
 }
 if(path.endsWith("/thread")){
  if(!exact(b,["peer","before"])||!idOk(b.peer)||!(b.before===null||idOk(b.before)))return reply(400,{error:"invalid_thread"});
  const peer=(await db.prepare("SELECT subject FROM communication_contacts WHERE id=? AND subject<>? AND "+active).bind(b.peer,subject,subject).first())?.subject;
  if(!peer)return reply(404,{error:"thread_not_found"});
  const pair="((x.sender=? AND x.recipient=?) OR (x.sender=? AND x.recipient=?))";
  const revision=await db.prepare("SELECT count(*) AS removed FROM communication_messages x WHERE "+pair+" AND x.is_removed=1 AND "+active).bind(subject,peer,peer,subject,subject).first();
  let before=null;
  if(b.before!==null){
   before=await db.prepare("SELECT x.created_at AS createdAt,x.id FROM communication_messages x WHERE x.id=? AND "+pair+" AND "+active).bind(b.before,subject,peer,peer,subject,subject).first();
   if(!before)return reply(404,{error:"thread_not_found"});
  }
  const last=b.before===null?await db.prepare("SELECT x.id,x.rowid AS sequence FROM communication_messages x WHERE "+pair+" AND x.is_removed=0 AND "+active+" ORDER BY x.rowid DESC LIMIT 1").bind(subject,peer,peer,subject,subject).first():null;
  const cursor=before?" AND (x.created_at<? OR (x.created_at=? AND x.id<?))":" AND x.rowid<=?";
  const params=before?[before.createdAt,before.createdAt,before.id]:[last?.sequence??0];
  const r=await db.prepare(`WITH recent AS (
    SELECT * FROM (SELECT id,body,sender,recipient,created_at,read_at FROM communication_messages x WHERE x.sender=? AND x.recipient=? AND x.is_removed=0${cursor} ORDER BY x.created_at DESC,x.id DESC LIMIT 31)
    UNION ALL SELECT * FROM (SELECT id,body,sender,recipient,created_at,read_at FROM communication_messages x WHERE x.sender=? AND x.recipient=? AND x.is_removed=0${cursor} ORDER BY x.created_at DESC,x.id DESC LIMIT 31)
   ), selected AS (SELECT * FROM recent ORDER BY created_at DESC,id DESC LIMIT 31)
   SELECT x.id,x.body,x.created_at AS createdAt,x.read_at AS readAt,x.sender=? AS mine,${name("s")} AS senderName,${name("t")} AS recipientName
   FROM selected x JOIN members s ON s.subject=x.sender JOIN members t ON t.subject=x.recipient WHERE ${active} ORDER BY x.created_at DESC,x.id DESC`)
   .bind(subject,peer,...params,peer,subject,...params,subject,subject).all();
  const items=r.results.slice(0,30).map(x=>({...x,mine:Boolean(x.mine),peerId:b.peer}));
  return reply(200,{items,next:r.results.length>30?items.at(-1).id:null,removed:revision.removed,readThrough:last?.id??null});
 }
 if(path.endsWith("/send")){
  if(!exact(b,["to","body"])||!idOk(b.to)||typeof b.body!=="string"||!b.body.trim()||b.body.length>2000)return reply(400,{error:"invalid_message"});
  const id=crypto.randomUUID();
  const r=await db.prepare("INSERT INTO communication_messages(id,sender,recipient,body,created_at) SELECT ?,?,m.subject,?,? FROM communication_contacts c JOIN members m ON m.subject=c.subject WHERE c.id=? AND m.subject<>? AND m.status='active' AND m.role IN ('member','moderator','administrator') AND "+active+" AND (SELECT count(*) FROM communication_messages WHERE sender=? AND created_at>=?)<30 RETURNING id").bind(id,subject,b.body.trim(),now,b.to,subject,subject,subject,now-86400).first();
  return Boolean(r?.id)?reply(201,{id}):reply(409,{error:"recipient_or_limit"});
 }
 if(path.endsWith("/remove")){
  if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_id"});
  const r=await db.prepare("UPDATE communication_messages SET is_removed=1,body=' ',read_at=NULL WHERE id=? AND sender=? AND is_removed=0 AND "+active+" RETURNING id").bind(b.id,subject,subject).first();
  if(Boolean(r?.id))return reply(200,{ok:true});
  // Idempotent for the author; do not reveal existence to anyone else.
  const prior=await db.prepare("SELECT 1 AS removed FROM communication_messages WHERE id=? AND sender=? AND is_removed=1 AND "+active).bind(b.id,subject,subject).first();
  return prior?reply(200,{ok:true}):reply(403,{error:"remove_denied"});
 }
 if(path.endsWith("/thread/read")){
  if(!exact(b,["peer","through"])||!idOk(b.peer)||!idOk(b.through))return reply(400,{error:"invalid_thread"});
  const peer=(await db.prepare("SELECT subject FROM communication_contacts WHERE id=? AND subject<>? AND "+active).bind(b.peer,subject,subject).first())?.subject;
  if(!peer)return reply(404,{error:"thread_not_found"});
  const through=await db.prepare("SELECT x.rowid AS sequence FROM communication_messages x WHERE x.id=? AND ((x.sender=? AND x.recipient=?) OR (x.sender=? AND x.recipient=?)) AND "+active).bind(b.through,subject,peer,peer,subject,subject).first();
  if(!through)return reply(404,{error:"thread_not_found"});
  const r=await db.prepare("UPDATE communication_messages SET read_at=? WHERE recipient=? AND sender=? AND read_at IS NULL AND is_removed=0 AND rowid<=? AND "+active+" RETURNING id").bind(now,subject,peer,through.sequence,subject).all();
  return reply(200,{ok:true,marked:r.results.length});
 }
 if(path.endsWith("/read")){
  if(!exact(b,["id"])||!idOk(b.id))return reply(400,{error:"invalid_id"});
  const r=await db.prepare("UPDATE communication_messages SET read_at=COALESCE(read_at,?) WHERE id=? AND recipient=? AND is_removed=0 AND "+active+" RETURNING id").bind(now,b.id,subject,subject).first();
  return Boolean(r?.id)?reply(200,{ok:true}):reply(403,{error:"read_denied"});
 }
 if(path.endsWith("/report")){
  if(!exact(b,["id","reason"])||!idOk(b.id)||!["spam","harassment","inappropriate","other"].includes(b.reason))return reply(400,{error:"invalid_report"});
  const id=crypto.randomUUID();
  const r=await db.prepare("INSERT INTO community_reports(id,entry_id,reporter,reason,created_at) SELECT ?,e.id,?,?,? FROM community_entries e WHERE e.id=? AND e.hidden_at IS NULL AND e.author<>? AND (e.parent_id IS NULL OR EXISTS (SELECT 1 FROM community_entries p WHERE p.id=e.parent_id AND p.hidden_at IS NULL)) AND "+active+" AND (SELECT count(*) FROM community_reports WHERE reporter=? AND created_at>=?)<10 ON CONFLICT(entry_id,reporter) DO NOTHING").bind(id,subject,b.reason,now,b.id,subject,subject,subject,now-86400).run();
  return r.meta?.changes===1?reply(201,{id}):reply(409,{error:"report_conflict"});
 }
 if(path.endsWith("/resolve")){
  if(!canModerate)return reply(403,{error:"forbidden"});
  if(!exact(b,["id","decision"])||!idOk(b.id)||!["dismissed","upheld"].includes(b.decision))return reply(400,{error:"invalid_decision"});
  const r=await db.prepare("UPDATE community_reports SET decision=?,resolved_by=?,resolved_at=? WHERE id=? AND decision IS NULL AND reporter<>? AND "+mod).bind(b.decision,subject,now,b.id,subject,subject).run();
  return r.meta?.changes===1?reply(200,{ok:true}):reply(409,{error:"decision_conflict"});
 }
 return reply(404,{error:"not_found"});
}
