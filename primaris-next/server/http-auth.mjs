import {LOUNGE_PATHS} from "./lounge-service.mjs";
import {createRemoteJWKSet,jwtVerify} from "jose";
import {createMemberService} from "./member-service.mjs";
const issuerPattern=/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/;
const audiencePattern=/^[a-f0-9]{64}$/;
const MAX_BODY=8192;
const response=(status,body)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const denied=(status,error)=>response(status,{error});
const keysets=new Map();
export function createAccessVerifier({issuer,audience,resolveKey,includeEmail=false}={}){
 if(!issuerPattern.test(issuer||"")||!audiencePattern.test(audience||""))return async()=>null;
 if(!resolveKey){
  if(!keysets.has(issuer))keysets.set(issuer,createRemoteJWKSet(new URL(issuer+"/cdn-cgi/access/certs"),{timeoutDuration:3000,cooldownDuration:30000,cacheMaxAge:600000}));
  resolveKey=keysets.get(issuer);
 }
 return async token=>{
  if(typeof token!=="string"||token.length>16384||!token)return null;
  try{
   const {payload:p}=await jwtVerify(token,resolveKey,{issuer,audience,algorithms:["RS256"],requiredClaims:["iss","aud","sub","iat","exp","email","type"],clockTolerance:5,maxTokenAge:"1h"});
   if(p.type!=="app"||typeof p.sub!=="string"||!p.sub||p.sub.length>200||typeof p.email!=="string"||!p.email.includes("@")||p.email.length>320||p.common_name||p.service_token_id)return null;
   return includeEmail?{subject:p.sub,email:p.email}:{subject:p.sub};
  }catch{return null;}
 };
}
async function boundedJSON(request){
 const length=request.headers.get("content-length");if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))return {error:413};
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get("content-type")||""))return {error:415};
 if(!request.body)return {error:400};
 const reader=request.body.getReader();const parts=[];let total=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY){await reader.cancel();return {error:413};}parts.push(value);}const bytes=new Uint8Array(total);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.byteLength;}return {body:JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))};}catch{return {error:400};}finally{reader.releaseLock();}
}
export function createHttpHandler({enabled=false,db,issuer,audience,origin,resolveKey}={}){
 let configured=false;try{configured=enabled===true&&!!db?.prepare&&issuerPattern.test(issuer||"")&&audiencePattern.test(audience||"")&&new URL(origin).origin===origin&&origin.startsWith("https://");}catch{}
 if(!configured)return async()=>denied(503,"not_configured");
 const verify=createAccessVerifier({issuer,audience,resolveKey,includeEmail:true});
 return async request=>{
  try{
   const url=new URL(request.url);
   if(url.origin!==origin)return denied(403,"origin_denied");
   const method=request.method;
   // ChatGPT appends this inert attribution to outbound links. Only accept it on reads.
   const attributionOnly=method==="GET"&&url.search==="?utm_source=chatgpt.com";
   if(!["/api/me","/api/hangar","/api/admin/members","/api/admin/invitations","/api/admin/invitations/revoke","/api/recruitment","/api/operations","/api/operations/civil","/api/operations/exercitus","/api/operations/create","/api/operations/join","/api/operations/leave","/api/operations/status","/api/operations/roster","/api/operations/crew","/api/operations/my-crew","/api/operations/assign","/api/operations/attendance","/api/operations/history","/api/academy","/api/academy/configure","/api/academy/roster","/api/academy/assess","/api/academy/award","/api/academy/revoke","/api/community","/api/community/directory","/api/community/post","/api/community/comment","/api/community/thread","/api/community/hide","/api/communication","/api/communication/contacts","/api/communication/send","/api/communication/read","/api/communication/sync","/api/communication/thread","/api/communication/thread/read","/api/communication/remove","/api/communication/report","/api/communication/reports","/api/communication/resolve",...LOUNGE_PATHS].includes(url.pathname)||(url.search&&!attributionOnly))return denied(404,"not_found");
   if(!["GET","PUT","DELETE"].includes(method)||url.pathname!=="/api/hangar"&&method==="DELETE")return denied(405,"method_not_allowed");
   if(method!=="GET"&&request.headers.get("origin")!==origin)return denied(403,"origin_denied");
   const identity=await verify(request.headers.get("cf-access-jwt-assertion"));
   if(!identity)return denied(401,"authentication_required");
   let body=null;
   if(method!=="GET"){const parsed=await boundedJSON(request);if(parsed.error)return denied(parsed.error,"invalid_request_body");body=parsed.body;}
   const service=createMemberService({db,origin,verifyIdentity:async()=>identity});
   const result=await service({path:url.pathname,method,origin:request.headers.get("origin"),body});
   return response(result.status,result.body);
  }catch{return denied(503,"service_unavailable");}
 };
}
