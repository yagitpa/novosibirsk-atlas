import * as THREE from 'three';
export const center = [82.96,54.985];
export const factorX = 1113.2*Math.cos(center[1]*Math.PI/180);
export const factorZ = 1113.2;
export const project = p => [(p[0]-center[0])*factorX,(center[1]-p[1])*factorZ];
export const vec = (p,y=.8) => {const [x,z]=project(p);return new THREE.Vector3(x,y,z);};
export const polygons = g => g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
export const lines = g => g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
export function polygonShape(rings){
  const make=(ring)=>ring.map(p=>{const [x,z]=project(p);return new THREE.Vector2(x,-z);});
  const s=new THREE.Shape(make(rings[0]));
  for(const ring of rings.slice(1))s.holes.push(new THREE.Path(make(ring)));
  return s;
}
export function inside(x,z,ring){
 let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=project(ring[i]),b=project(ring[j]);
  if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))c=!c;
 }return c;
}
export function seeded(seed=4){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
