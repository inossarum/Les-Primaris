import test from "node:test";
import assert from "node:assert/strict";
import {TRAFFIC_SHIPS} from "../public/space-traffic.mjs";
import {trafficLivery} from "../public/traffic-livery.mjs";
test("six vaisseaux, deux vrais côtés colorés par modèle, jamais de miroir de secours",()=>{
 assert.equal(TRAFFIC_SHIPS.length,6);
 for(const {slug} of TRAFFIC_SHIPS){
  const left=trafficLivery(slug,"left"),right=trafficLivery(slug,"right");
  assert.match(new URL(left).pathname,/flight_port_colored\.webp\//);assert.match(new URL(right).pathname,/flight_starboard_colored\.webp\//);assert.notEqual(left,right);
 }
 assert.equal(trafficLivery("__proto__","left"),"");
 assert.equal(trafficLivery(TRAFFIC_SHIPS[0].slug,"inconnu"),"");
});
