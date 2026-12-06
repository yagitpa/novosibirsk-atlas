import fs from 'node:fs/promises';
const bbox = '54.73,82.70,55.22,83.22';
const query = `[out:json][timeout:180][maxsize:536870912];(way[highway](${bbox});way[building](${bbox});nwr[natural=water](${bbox});nwr[waterway=riverbank](${bbox});way[waterway=river](${bbox});nwr[landuse~"forest|grass|meadow|recreation_ground"](${bbox});nwr[natural=wood](${bbox});nwr[leisure~"park|garden|nature_reserve"](${bbox});way[railway=rail](${bbox});nwr[tourism~"attraction|museum|zoo|viewpoint"](${bbox});nwr[historic](${bbox});nwr[amenity~"theatre|place_of_worship"](${bbox});rel[boundary=administrative][name="Новосибирск"](${bbox}););out body geom;`;
await fs.mkdir('map', {recursive:true});
await fs.writeFile('map/query.overpassql', query);
let done=false;
for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
 try {
  console.log('Downloading',endpoint);
  const r=await fetch(endpoint,{method:'POST',headers:{'User-Agent':'NovosibirskLivingAtlas/1.0 (local cartographic research; OSM export)'},body:new URLSearchParams({data:query}), signal:AbortSignal.timeout(235000)});
  if(!r.ok)throw Error(`${r.status}: ${(await r.text()).slice(0,160)}`);
  const txt=await r.text();const json=JSON.parse(txt);
  if(json.remark || !json.elements?.length)throw Error(json.remark||'empty response');
  await fs.writeFile('map/novosibirsk-osm-source.json',txt);
  await fs.writeFile('map/download-metadata.json',JSON.stringify({requestedAsOf:'2026-12-05',downloadedAt:new Date().toISOString(),databaseTimestamp:json.osm3s?.timestamp_osm_base,endpoint,bbox:[82.70,54.73,83.22,55.22],elements:json.elements.length,bytes:Buffer.byteLength(txt),license:'ODbL 1.0',attribution:'© OpenStreetMap contributors',completeCitySurvey:false},null,2));
  console.log('OK',json.elements.length,'elements',Buffer.byteLength(txt),'bytes',json.osm3s);done=true;break;
 }catch(e){console.log('Download failed',e.message);}
}
if(!done)process.exitCode=1;
