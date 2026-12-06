import {legacyBranch} from "./legacy-navigation.mjs";

// A view preference, not an access grant. The existing member API and
// the local demonstration state remain independent of this presentation.
export function fleetSurface(hash){
 const query=new URLSearchParams(String(hash||"").split("?")[1]||"");
 const military=legacyBranch("flottes",hash)==="exercitus";
 const fromHangar=query.getAll("depuis").length===1&&query.get("depuis")==="hangar";
 return {showRegister:military,showSelection:military||fromHangar,fromHangar};
}
