// Compatibility API for existing catalog consumers; the browser loads individual feature modules.
import {renderCelestial} from "./atlas-celestial.mjs";
import {renderResources,renderShops} from "./economy.mjs";
export {findSystems,getSystem,projectSystems,LORE} from "./atlas-celestial.mjs";
export {atlasRoute,atlasNav} from "./atlas-nav.mjs";
export function renderAtlas(mode="map",code="",q="",obj=""){if(mode==="resources")return renderResources(q);if(mode==="shops")return renderShops(q);return renderCelestial(mode,code,q,obj);}
