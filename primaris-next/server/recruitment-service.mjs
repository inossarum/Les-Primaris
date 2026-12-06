// Invite secrets never stored or logged in plaintext. Identity derives exclusively from verified Access JWT.
const reply=(status,body)=>({status,body});
const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const emailOf=v=>typeof v==="string"&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?v.trim().toLowerCase():null;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const emailHash=(code,email)=>hash("primaris-invite-email-v1:"+code+":"+email);
const codeHash=code=>hash("primaris-invite-code-v1:"+code);
export async function recruitment(db,identity,actor,path,b){
 const now=Math.floor(Date.now()/1000),id=identity.subject;
 if(path==="/api/recruitment"){
  if(!exact(b,["code"])||typeof b.code!=="string"||! /^[a-f0-9]{64}$/.test(b.code))return reply(400,{error:"invalid_invitation"});
  const email=emailOf(identity.email);if(!email||actor)return reply(403,{error:"invitation_denied"});
  const result=await db.prepare("UPDATE recruitment_invites SET claimed_subject=? WHERE code_hash=? AND email_hash=? AND expires_at>? AND revoked_at IS NULL AND claimed_subject IS NULL AND NOT EXISTS (SELECT 1 FROM members WHERE subject=?) AND EXISTS (SELECT 1 FROM members a WHERE a.subject=recruitment_invites.created_by AND a.role='administrator' AND a.status='active') RETURNING claimed_subject").bind(id,await codeHash(b.code),await emailHash(b.code,email),now,id).first();
  return result?.claimed_subject===id?reply(201,{status:"pending",role:"candidate"}):reply(403,{error:"invitation_denied"});
 }
 if(actor?.role!=="administrator"||actor.status!=="active")return reply(403,{error:"forbidden"});
 if(path==="/api/admin/invitations"){
  if(!exact(b,["email"]))return reply(400,{error:"invalid_payload"});
  const email=emailOf(b.email);if(!email)return reply(400,{error:"invalid_email"});
  const code=hex(crypto.getRandomValues(new Uint8Array(32))),inviteId=crypto.randomUUID(),expires=now+604800;
  const r=await db.prepare("INSERT INTO recruitment_invites(id,code_hash,email_hash,created_by,created_at,expires_at) SELECT ?,?,?,subject,?,? FROM members WHERE subject=? AND role='administrator' AND status='active' AND (SELECT count(*) FROM recruitment_invites WHERE created_by=? AND created_at>=?)<50").bind(inviteId,await codeHash(code),await emailHash(code,email),now,expires,id,id,now-86400).run();
  return r.meta?.changes===1?reply(201,{id:inviteId,code,expiresAt:expires}):reply(409,{error:"invitation_limit_or_permission_changed"});
 }
 if(!exact(b,["id"])||typeof b.id!=="string"||!/^[a-f0-9-]{36}$/.test(b.id))return reply(400,{error:"invalid_payload"});
 const r=await db.prepare("UPDATE recruitment_invites SET revoked_at=? WHERE id=? AND claimed_subject IS NULL AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM members WHERE subject=? AND role='administrator' AND status='active')").bind(now,b.id,id).run();
 return r.meta?.changes===1?reply(200,{ok:true}):reply(409,{error:"invitation_not_revocable"});
}
