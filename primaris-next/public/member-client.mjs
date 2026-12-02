// RED candidate: intentionally fails new contracts until implementation.
export function createMemberClient(){return {load:async()=>null,saveProfile:async()=>null,putShip:async()=>null,deleteShip:async()=>null};}
export function renderRemoteMember(){return "";}
