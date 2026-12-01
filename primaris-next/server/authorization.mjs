// Server-only policy candidate. Actor MUST originate from validated Access JWT and server-owned membership row; never client input.
const subject=s=>typeof s==="string"&&s.length>0&&s.length<=200;
export function authorize(actor,action,target){if(!actor||actor.verified!==true||!subject(actor.subject))return false;
const candidate=actor.role==="candidate"&&actor.status==="pending";
const active=["member","moderator","administrator"].includes(actor.role)&&actor.status==="active";
if(!candidate&&!active)return false;
if(["profile:read","profile:write","hangar:read","hangar:write"].includes(action))return subject(target)&&target===actor.subject;
if(action==="directory:read")return active;
if(action==="moderation:write")return active&&["moderator","administrator"].includes(actor.role);
if(action==="membership:manage")return active&&actor.role==="administrator"&&subject(target)&&target!==actor.subject;
return false;}
