import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {landmarks,signature} from '../src/landmarks.js';
import {vec} from '../src/geo.js';
import {makeTour} from '../src/tour.js';
import {createLandmark} from '../src/models.js';
const data=JSON.parse(await fs.readFile('public/assets/city.json','utf8'));
const credits=JSON.parse(await fs.readFile('public/assets/photo-credits.json','utf8'));
landmarks.forEach(l=>l.pos=vec(l.coord));const tour=makeTour(landmarks);
for(let time=0;time<=tour.duration;time+=.04){const s=tour.sample(time);assert(s.position.toArray().every(Number.isFinite));assert(s.target.toArray().every(Number.isFinite));assert(s.position.y>.4,'Camera below ground');}
for(const c of tour.chapters.slice(1)){const a=tour.sample(c.start-1e-5),b=tour.sample(c.start+1e-5);assert(a.position.distanceTo(b.position)<.01,'Discontinuous camera position');assert(a.target.distanceTo(b.target)<.01,'Discontinuous look target');}
const initial=tour.sample(0),final=tour.sample(tour.duration);assert(initial.position.distanceTo(final.position)<1e-8);assert(initial.target.distanceTo(final.target)<1e-8);
for(const l of landmarks){const credit=credits.find(p=>p.id===l.id);assert(credit?.license&&credit?.source&&credit?.author,'Missing photo credit');const file=await fs.stat('public'+credit.path);assert(file.size>10000,'Missing photo');assert(l.coord[0]>=data.bbox[0]&&l.coord[0]<=data.bbox[2]);assert(l.coord[1]>=data.bbox[1]&&l.coord[1]<=data.bbox[3]);}
const mat=new T.MeshStandardMaterial();const materials=Object.fromEntries(['stone','gold','glass','brick','roof','green','bronze'].map(k=>[k,mat]));
const modelBounds={};
for(const l of landmarks){const model=createLandmark(l.id,materials,{coord:l.coord,footprint:data.features.find(f=>f.id===l.osmId)?.geometry});model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());assert(size.toArray().every(n=>Number.isFinite(n)&&n>0));modelBounds[l.id]=size.toArray().map(x=>Math.round(x*100));}
// Independent station orientation check against the local rail corridor direction.
const station=createLandmark('station',materials);station.updateMatrixWorld(true);let xx=0,zz=0,xz=0,count=0;
station.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);xx+=x*x;zz+=z*z;xz+=x*z;count++;}});
let axis=.5*Math.atan2(2*xz,xx-zz);let expected=-1.99596;let diff=Math.abs(Math.atan2(Math.sin(2*(axis-expected)),Math.cos(2*(axis-expected))))/2;assert(diff<.18,'Station is not aligned to the railway corridor');
const report={checkedAt:new Date().toISOString(),tourDurationSeconds:tour.duration,chapters:tour.chapters.length,allCameraSamplesFinite:true,cameraContinuous:true,returnsToOverview:true,photosWithCredit:landmarks.length,modelBoundsMeters:modelBounds,stationAxisErrorDegrees:diff*180/Math.PI,signature};
await fs.writeFile('docs/verification-data.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
