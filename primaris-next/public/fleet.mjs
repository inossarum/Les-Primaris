import {SHIP_INDEX as SHIP_CATALOG} from "./catalog-index.mjs";
export const FLEETS = [
  {
    "id": "EX1At.",
    "name": "1ère flotte d'attaque",
    "sector": "Militaire"
  },
  {
    "id": "EX1De.",
    "name": "1ère flotte de défense",
    "sector": "Militaire"
  },
  {
    "id": "EX1Rc.",
    "name": "1ère flotte de reconnaissance",
    "sector": "Militaire"
  },
  {
    "id": "EX1Re.",
    "name": "1ère flotte de recyclage",
    "sector": "Militaire"
  },
  {
    "id": "EX1Ap.",
    "name": "1ère flotte d'approvisionnement et de transport",
    "sector": "Militaire"
  },
  {
    "id": "EX1Fo.",
    "name": "1ère flotte de formation",
    "sector": "Militaire"
  },
  {
    "id": "EX1Ct.",
    "name": "1ère flotte de commandement",
    "sector": "Militaire"
  },
  {
    "id": "EX1Rh.",
    "name": "1ère flotte de recherche",
    "sector": "Militaire"
  },
  {
    "id": "EX1He.",
    "name": "1ère flotte hospitalière",
    "sector": "Militaire"
  },
  {
    "id": "CP1Fo.",
    "name": "1ère flotte civile de formation",
    "sector": "Civil"
  },
  {
    "id": "CP1Ex.",
    "name": "1ère flotte d'exploration",
    "sector": "Civil"
  },
  {
    "id": "CP1Te.",
    "name": "1ère flotte de tourisme",
    "sector": "Civil"
  },
  {
    "id": "CP1Ci.",
    "name": "1ère flotte de commerce itinérante",
    "sector": "Civil"
  },
  {
    "id": "CP1Tp.",
    "name": "1ère flotte de commerce transport",
    "sector": "Civil"
  },
  {
    "id": "CP1MiRa.",
    "name": "1ère flotte de minage et de raffinage",
    "sector": "Civil"
  },
  {
    "id": "CP1Ry.",
    "name": "1ère flotte de recyclage",
    "sector": "Civil"
  },
  {
    "id": "CP1Cr.",
    "name": "1ère flotte civile de recherche",
    "sector": "Civil"
  },
  {
    "id": "CP1He.",
    "name": "1ère flotte civile hospitalière",
    "sector": "Civil"
  }
];
export function sanitizePlan(value,hangar){const allowed=new Set(Array.isArray(hangar)?hangar:[]);const known=new Set(SHIP_CATALOG.map(s=>s.id));if(!value||typeof value!=="object"||Array.isArray(value))return {};return Object.fromEntries(Object.entries(value).filter(([id,fleet])=>allowed.has(id)&&known.has(id)&&FLEETS.some(f=>f.id===fleet)));}
export function assignFleet(value,id,fleet,hangar){const clean=sanitizePlan(value,hangar);if(!Array.isArray(hangar)||!hangar.includes(id)||!SHIP_CATALOG.some(s=>s.id===id))return clean;if(fleet===""){delete clean[id];return clean;}if(!FLEETS.some(f=>f.id===fleet))return clean;return {...clean,[id]:fleet};}
