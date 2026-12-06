import fs from 'node:fs/promises';
import {landmarks} from '../src/landmarks.js';
import {facts} from '../src/facts.js';
const data=JSON.parse(await fs.readFile('public/assets/city.json','utf8'));
const photo=JSON.parse(await fs.readFile('public/assets/photo-credits.json','utf8'));
const curated={type:'FeatureCollection',name:'Ключевые объекты Новосибирска - проверка 05.12.2026',features:landmarks.map((l,i)=>({type:'Feature',id:l.id,geometry:{type:'Point',coordinates:l.coord},properties:{order:i+1,name:l.name,year:l.year,description:l.description,source:l.source,osm:l.osmId,accuracy:l.accuracy,photo:photo.find(p=>p.id===l.id)}}))};
await fs.writeFile('map/key-objects-2026.geojson',JSON.stringify(curated,null,2));
await fs.writeFile('map/key-objects-2026.csv','id;name;longitude;latitude;source;osm\n'+landmarks.map(l=>[l.id,l.name,...l.coord,l.source,l.osmId].join(';')).join('\n'),'utf8');
await fs.writeFile('map/facts-and-sources.json',JSON.stringify(facts,null,2));
await fs.copyFile('public/assets/photo-credits.json','map/photo-credits.json');await fs.copyFile('public/assets/texture-credits.json','map/texture-credits.json');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function panel(bbox,rect,name){
 const [west,south,east,north]=bbox,[rx,ry,rw,rh]=rect,c=Math.cos((south+north)/2*Math.PI/180),scale=Math.min(rw/((east-west)*c),rh/(north-south)),ww=(east-west)*c*scale,hh=(north-south)*scale;
 const x0=rx+(rw-ww)/2,y0=ry+(rh-hh)/2,xy=p=>[x0+(p[0]-west)*c*scale,y0+(north-p[1])*scale];
 let out=`<clipPath id="${name}"><rect x="${x0}" y="${y0}" width="${ww}" height="${hh}"/></clipPath><g clip-path="url(#${name})"><rect x="${x0}" y="${y0}" width="${ww}" height="${hh}" fill="#c6c7a3"/>`;
 const styles={water:'fill="#3c7980"',green:'fill="#82916a"',building:'fill="#998968"',road:'fill="none" stroke="#ece1c0" stroke-width="1.2"',rail:'fill="none" stroke="#6c6f55" stroke-width=".6"'};
 for(const kind of ['green','water','building','road','rail']){
  out+=`<g ${styles[kind]} fill-rule="evenodd">`;
  for(const f of data.features){if(f.properties.layer!==kind)continue;const g=f.geometry,cc=g.coordinates;const rings=g.type==='Polygon'?cc:g.type==='MultiPolygon'?cc.flat():g.type==='LineString'?[cc]:g.type==='MultiLineString'?cc:[];
   if(!rings.some(r=>r.some(p=>p[0]>=west&&p[0]<=east&&p[1]>=south&&p[1]<=north)))continue;
   const d=rings.map(r=>'M'+r.map(p=>xy(p).map(v=>v.toFixed(2)).join(',')).join(' L')+(g.type.includes('Polygon')?' Z':'')).join(' ');out+=`<path d="${d}"/>`;
  }out+='</g>';
 }
 for(const [i,l] of landmarks.entries()){if(l.coord[0]<west||l.coord[0]>east||l.coord[1]<south||l.coord[1]>north)continue;const [x,y]=xy(l.coord);out+=`<circle cx="${x}" cy="${y}" r="21" fill="#182e32" stroke="#e6c684" stroke-width="2"/><text x="${x}" y="${y+8}" fill="#f4e5bd" font-family="Georgia" font-size="24" text-anchor="middle">${i+1}</text>`;}
 out+=`</g><rect x="${x0}" y="${y0}" width="${ww}" height="${hh}" fill="none" stroke="#ad9161" stroke-width="2"/>`;return out;
}
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="3600" height="2600" viewBox="0 0 3600 2600"><title>Новосибирск - карта ключевых объектов, 2026</title><rect width="3600" height="2600" fill="#183039"/><g fill="#ead8ae" font-family="Georgia,serif"><text x="130" y="150" font-size="100">Новосибирск</text><text x="135" y="218" font-size="32">Живой атлас / Ключевые объекты / 2026</text></g>`;
svg+=panel(data.bbox,[100,300,1500,2100],'whole');svg+=panel([82.885,55.015,82.94,55.042],[1740,310,1710,1080],'center');
svg+='<text x="1740" y="280" fill="#d5bb83" font-size="28" font-family="sans-serif">ЦЕНТР ГОРОДА / УВЕЛИЧЕННЫЙ ФРАГМЕНТ</text>';
for(const [i,l] of landmarks.entries()){const y=1510+i*135;svg+=`<circle cx="1780" cy="${y-10}" r="24" fill="none" stroke="#c6a874" stroke-width="2"/><text x="1780" y="${y-1}" text-anchor="middle" fill="#e5c994" font-family="Georgia" font-size="28">${i+1}</text><text x="1830" y="${y}" fill="#efdfb9" font-family="Georgia" font-size="42">${esc(l.name)}</text><text x="1830" y="${y+45}" fill="#b6c3ad" font-family="sans-serif" font-size="23">${l.year} / ${esc(l.type)} / ${l.coord[1].toFixed(5)} N, ${l.coord[0].toFixed(5)} E</text>`;}
svg+='<text x="130" y="2485" fill="#b4c4b8" font-size="23" font-family="sans-serif">© OpenStreetMap contributors / ODbL 1.0 / Файл основы OsmAnd: 01.12.2026 / Проверка источников: 05.12.2026</text><text x="130" y="2535" fill="#d2bd91" font-size="23" font-family="sans-serif">создано для канала Пальчиков | Промпт-инженер</text></svg>';
await fs.writeFile('map/key-objects-2026.svg',svg);
console.log('Packaged SVG, GeoJSON, CSV, factual sources and asset credits.');
