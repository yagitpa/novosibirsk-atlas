import {assetUrl} from './assets.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {project,polygons,lines,polygonShape,inside,seeded,vec} from './geo.js';
import {createLandmark} from './models.js';
const GROUND=.4;
export async function buildWorld(scene,renderer,data,landmarks,progress){
 const rand=seeded(1893),loader=new T.TextureLoader();
 const textures={};
 await Promise.all(['stone_wall-Diffuse','stone_wall-nor_gl','stone_wall-rough','aerial_grass_rock-Diffuse','aerial_grass_rock-nor_gl','red_brick_03-Diffuse','red_brick_03-nor_gl','red_brick_03-Rough'].map(async name=>{
  try{const t=await loader.loadAsync(assetUrl('assets/')+name+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(name.endsWith('Diffuse'))t.colorSpace=T.SRGBColorSpace;textures[name]=t;}catch{console.warn('Texture unavailable:',name);}
 }));
 const pmrem=new T.PMREMGenerator(renderer),environment=new RoomEnvironment();scene.environment=pmrem.fromScene(environment,.04).texture;environment.dispose();pmrem.dispose();scene.environmentIntensity=.36;
 const stone=new T.MeshStandardMaterial({color:0xd3c6ac,roughness:.82,normalMap:textures['stone_wall-nor_gl'],normalScale:new T.Vector2(.018,.018),roughnessMap:textures['stone_wall-rough']});
 const terrain=new T.MeshStandardMaterial({color:0xabb18a,roughness:.98,map:textures['aerial_grass_rock-Diffuse'],normalMap:textures['aerial_grass_rock-nor_gl'],normalScale:new T.Vector2(.3,.3)});
 for(const n of ['aerial_grass_rock-Diffuse','aerial_grass_rock-nor_gl'])textures[n]?.repeat.set(85,120);
 textures['red_brick_03-Diffuse']?.repeat.set(4,4);textures['red_brick_03-nor_gl']?.repeat.set(4,4);
 const materials={stone,gold:new T.MeshStandardMaterial({color:0xd7ac4d,metalness:.86,roughness:.25}),glass:new T.MeshPhysicalMaterial({color:0x36616a,metalness:.58,roughness:.22,clearcoat:1}),brick:new T.MeshStandardMaterial({color:0xc28764,roughness:.9,map:textures['red_brick_03-Diffuse'],normalMap:textures['red_brick_03-nor_gl'],normalScale:new T.Vector2(.15,.15)}),roof:new T.MeshStandardMaterial({color:0x6d7d77,metalness:.45,roughness:.5}),green:new T.MeshStandardMaterial({color:0x93b5a0,roughness:.8}),bronze:new T.MeshStandardMaterial({color:0xac8f59,metalness:.65,roughness:.45})};
 const [x0,z1]=project([data.bbox[0],data.bbox[1]]),[x1,z0]=project([data.bbox[2],data.bbox[3]]),W=x1-x0,D=z1-z0;
 const board=new T.Mesh(new T.BoxGeometry(W,4,D),new T.MeshStandardMaterial({color:0x62553a,roughness:.9}));board.position.set((x0+x1)/2,-1.7,(z0+z1)/2);board.receiveShadow=true;scene.add(board);
 const land=new T.Mesh(new T.PlaneGeometry(W,D),terrain);land.rotation.x=-Math.PI/2;land.position.set((x0+x1)/2,GROUND,(z0+z1)/2);land.receiveShadow=true;scene.add(land);
 const edge=[];for(let y of [-3.2,.32])for(const [a,b] of [[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]])edge.push(...[a[0],y,a[1],b[0],y,b[1]]);
 const edgeGeo=new T.BufferGeometry();edgeGeo.setAttribute('position',new T.Float32BufferAttribute(edge,3));scene.add(new T.LineSegments(edgeGeo,new T.LineBasicMaterial({color:0xc6a773})));
 const buckets={water:[],green:[],building:[],road:[],rail:[]};const forestRings=[],vehiclePaths=[],boatPaths=[],railPaths=[];let n=0;
 function addPlane(rings,key,y){try{const geo=new T.ShapeGeometry(polygonShape(rings));geo.rotateX(-Math.PI/2);geo.translate(0,y,0);buckets[key].push(geo.toNonIndexed());geo.dispose();}catch(e){console.warn('Polygon skipped',e.message);}}
 function ribbon(coords,width,y,key){
  const arr=[];for(let i=1;i<coords.length;i++){const a=project(coords[i-1]),b=project(coords[i]),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(!len)continue;const nx=-dz/len*width/2,nz=dx/len*width/2;
   arr.push(a[0]+nx,y,a[1]+nz,b[0]+nx,y,b[1]+nz,a[0]-nx,y,a[1]-nz,a[0]-nx,y,a[1]-nz,b[0]+nx,y,b[1]+nz,b[0]-nx,y,b[1]-nz);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.computeVertexNormals();const uv=new Float32Array(arr.length/3*2);geo.setAttribute('uv',new T.BufferAttribute(uv,2));buckets[key].push(geo);
 }
 for(const feature of data.features){
  const p=feature.properties,g=feature.geometry,k=p.layer;
  if(k==='water')for(const rings of polygons(g))addPlane(rings,'water',GROUND+.045);
  if(k==='green')for(const rings of polygons(g)){addPlane(rings,'green',GROUND+.012);forestRings.push(rings);}
  if(k==='building')for(const rings of polygons(g)){
   const coords=rings[0],centroid=coords.reduce((a,p)=>[a[0]+p[0]/coords.length,a[1]+p[1]/coords.length],[0,0]);const c=project(centroid);
   if(landmarks.some(l=>l.id!=='bridge'&&Math.hypot(c[0]-l.pos.x,c[1]-l.pos.z)<(l.id==='station'?1.25:l.id==='opera'?.9:l.id==='akadempark'?.55:.28)))continue;
   let h=parseFloat(p.height)||parseFloat(p['building:levels'])*3.1||(['house','detached','residential'].includes(p.building)?7:12);h=Math.max(3,Math.min(180,h));
   try{const geo=new T.ExtrudeGeometry(polygonShape(rings),{depth:h*.01,bevelEnabled:false,steps:1,curveSegments:1});geo.rotateX(-Math.PI/2);geo.translate(0,GROUND+.025,0);buckets.building.push(geo);}catch{}
  }
  if(k==='road')for(const line of lines(g)){
   const primary=['motorway','trunk','primary','secondary'].includes(p.highway),width=primary?.13:p.highway==='tertiary'?.085:.045;
   ribbon(line,width,GROUND+(p.bridge&&p.bridge!=='no'?.18:.025),'road');
   if(primary&&line.length>3){const points=line.map(c=>vec(c,GROUND+(p.bridge&&p.bridge!=='no'?.205:.06)));if(points[0].distanceTo(points.at(-1))>.4)vehiclePaths.push(points);}
  }
  if(k==='rail')for(const line of lines(g)){ribbon(line,.025,GROUND+.03,'rail');if(line.length>8)railPaths.push(line.map(c=>vec(c,GROUND+.06)));}
  if(k==='river'&&/Обь/.test(p.name||''))for(const line of lines(g))boatPaths.push(line.map(c=>vec(c,GROUND+.08)));
  if(++n%3000===0){progress(`Сборка города · ${Math.round(n/data.features.length*100)}%`);await new Promise(r=>setTimeout(r,0));}
 }
 const water=new T.MeshPhysicalMaterial({color:0x28636a,metalness:.38,roughness:.25,clearcoat:1,clearcoatRoughness:.2});const waterTime={value:0},waveStrength={value:0};
 water.onBeforeCompile=shader=>{shader.uniforms.uTime=waterTime;shader.uniforms.uWaves=waveStrength;shader.vertexShader='varying vec3 vWaterPos;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWaterPos = position;');shader.fragmentShader='uniform float uTime; uniform float uWaves; varying vec3 vWaterPos;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  vec2 p = vWaterPos.xz; float w1 = sin(p.x*27.0+p.y*13.0+uTime*.8); float w2=cos(p.x*15.0-p.y*21.0-uTime*.6);normal = normalize(normal + vec3(w1*uWaves,w2*uWaves,0.));`);};
 const blocks=new T.MeshStandardMaterial({color:0xc1b296,roughness:.86});
 blocks.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 vBlock; varying vec3 vBlockNormal;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBlock=position;vBlockNormal=normal;');sh.fragmentShader='varying vec3 vBlock;varying vec3 vBlockNormal;\n'+sh.fragmentShader;sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float side=step(abs(vBlockNormal.y),.4);vec2 uv=vec2(abs(vBlockNormal.x)>.5?vBlock.z:vBlock.x,vBlock.y)*vec2(30.,29.);
  float win=step(.28,fract(uv.x))*step(fract(uv.x),.72)*step(.3,fract(uv.y))*step(fract(uv.y),.74)*side;
  diffuseColor.rgb*=mix(1.,.30,win);diffuseColor.rgb*=.90+.1*sin(vBlock.x*4.);diffuseColor.rgb*=mix(1.,.8,step(.8,abs(vBlockNormal.y)));`);};
 const mats={water,green:new T.MeshStandardMaterial({color:0x5d714b,roughness:1}),building:blocks,road:new T.MeshStandardMaterial({color:0x777c73,roughness:.96}),rail:new T.MeshStandardMaterial({color:0x6c6557,metalness:.3,roughness:.7})};
 const meshes={};
 for(const [kind,geos] of Object.entries(buckets)){
  if(!geos.length)continue;
  // Chunk geometry avoids large temporary arrays and leaves reliable bounds for culling.
  const group=new T.Group();for(let i=0;i<geos.length;i+=2500){const batch=geos.slice(i,i+2500).map(g=>g.index?g.toNonIndexed():g);const geo=mergeGeometries(batch,false);if(geo){const mesh=new T.Mesh(geo,mats[kind]);mesh.receiveShadow=true;mesh.castShadow=kind==='building';group.add(mesh);}batch.forEach(g=>g.dispose());}
  scene.add(group);meshes[kind]=group;
 }
 progress('Рощи, вода и архитектурные детали');
 const forest=[];
 forestRings.sort((a,b)=>{const dist=r=>{const p=project(r[0][0]);return Math.min(...landmarks.map(l=>Math.hypot(p[0]-l.pos.x,p[1]-l.pos.z)));};return dist(a)-dist(b);});
 for(const rings of forestRings){
  const pts=rings[0].map(project),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  const count=Math.min(400,Math.ceil((maxX-minX)*(maxZ-minZ)*30));
  for(let i=0;i<count&&forest.length<28000;i++){const x=minX+rand()*(maxX-minX),z=minZ+rand()*(maxZ-minZ);if(inside(x,z,rings[0])&&!rings.slice(1).some(r=>inside(x,z,r))&&!landmarks.some(l=>Math.hypot(x-l.pos.x,z-l.pos.z)<(l.id==='opera'?.8:l.id==='station'?1.25:.25)))forest.push([x,z]);}
 }
 const treeMaterial=new T.MeshStandardMaterial({color:0x3d6648,roughness:1});const windTime={value:0};
 treeMaterial.onBeforeCompile=sh=>{sh.uniforms.uWind=windTime;sh.vertexShader='uniform float uWind;\n'+sh.vertexShader;sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x += sin(uWind+instanceMatrix[3].x*.5)*.025*pow(max(position.y,0.),2.);');};
 const treeParts=[];for(let i=0;i<6;i++){const geo=new T.ConeGeometry(.042*(1-i*.12),.055,9,1,true);geo.translate(0,.055+i*.022,0);treeParts.push(geo.toNonIndexed());}const trunk=new T.CylinderGeometry(.004,.007,.09,5);trunk.translate(0,.045,0);treeParts.push(trunk.toNonIndexed());const treeGeo=mergeGeometries(treeParts,false);treeParts.forEach(g=>g.dispose());
 const trees=new T.InstancedMesh(treeGeo,treeMaterial,forest.length),dummy=new T.Object3D(),color=new T.Color();
 forest.forEach(([x,z],i)=>{dummy.position.set(x,GROUND,z);dummy.rotation.y=rand()*6.28;dummy.scale.setScalar(.65+rand()*.9);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);trees.setColorAt(i,color.setHSL(.25+rand()*.08,.22+rand()*.2,.30+rand()*.18));});trees.castShadow=true;scene.add(trees);
 for(const l of landmarks){const footprint=data.features.find(f=>f.id===l.osmId)?.geometry;const m=createLandmark(l.id,materials,{coord:l.coord,footprint});m.position.copy(l.pos);m.position.y=GROUND+.04;scene.add(m);l.model=m;}
 // Atlas grid stays geographic decoration; it never relocates streets or buildings.
 const gridVertices=[],R=4.5;
 for(let col=-24;col<=24;col++)for(let row=-36;row<=36;row++){
  const cx=col*1.5*R,cz=(row+(col%2)*.5)*Math.sqrt(3)*R;if(cx<x0+R||cx>x1-R||cz<z0+R||cz>z1-R)continue;
  for(let s=0;s<6;s++){let a=s*Math.PI/3,b=(s+1)*Math.PI/3;gridVertices.push(cx+R*Math.cos(a),GROUND+.06,cz+R*Math.sin(a),cx+R*Math.cos(b),GROUND+.06,cz+R*Math.sin(b));}
 }
 const gridGeo=new T.BufferGeometry();gridGeo.setAttribute('position',new T.Float32BufferAttribute(gridVertices,3));const grid=new T.LineSegments(gridGeo,new T.LineBasicMaterial({color:0xc2aa72,transparent:true,opacity:.15,depthWrite:false}));scene.add(grid);
 const vehicles=[],carGeo=new T.BoxGeometry(.018,.016,.04),carMat=new T.MeshStandardMaterial({color:0xd4b37b,metalness:.3,roughness:.5});const cars=new T.InstancedMesh(carGeo,carMat,Math.min(180,vehiclePaths.length));scene.add(cars);
 for(let i=0;i<cars.count;i++){const points=vehiclePaths[Math.floor(rand()*vehiclePaths.length)];const curve=new T.CatmullRomCurve3(points,false,'centripetal');vehicles.push({curve,length:curve.getLength(),phase:rand(),speed:.08+rand()*.08});cars.setColorAt(i,new T.Color().setHSL(rand(),.25,.5));}
 const trains=[];for(let i=0;i<Math.min(8,railPaths.length);i++){const curve=new T.CatmullRomCurve3(railPaths[Math.floor(rand()*railPaths.length)]);const mesh=new T.Mesh(new T.BoxGeometry(.035,.03,.28),new T.MeshStandardMaterial({color:i%2?0xa44b36:0x5b7770,roughness:.6}));scene.add(mesh);trains.push({mesh,curve,length:curve.getLength(),phase:rand()});}
 const boats=[];for(const pts of boatPaths.slice(0,3)){const curve=new T.CatmullRomCurve3(pts);for(let i=0;i<2;i++){const boat=new T.Group();const hull=new T.Mesh(new T.CapsuleGeometry(.025,.12,3,8),materials.stone);hull.rotation.x=Math.PI/2;hull.scale.z=.55;boat.add(hull);const deck=new T.Mesh(new T.BoxGeometry(.045,.035,.06),materials.roof);deck.position.y=.018;boat.add(deck);scene.add(boat);boats.push({mesh:boat,curve,length:curve.getLength(),phase:rand()});}}
 const birds=[];const birdGeo=new T.BufferGeometry();birdGeo.setAttribute('position',new T.Float32BufferAttribute([-.028,0,.008,0,.008,0,.028,0,.008],3));
 for(let i=0;i<22;i++){const bird=new T.Line(birdGeo,new T.LineBasicMaterial({color:0x34443c}));scene.add(bird);birds.push(bird);}
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0);
 function animate(time,focus,distance){
  waterTime.value=time;windTime.value=time*.7;waveStrength.value=.075*Math.min(1,12/Math.max(distance,1));
  vehicles.forEach((o,i)=>{let t=(o.phase+time*o.speed/Math.max(.1,o.length))%1;dummy.position.copy(o.curve.getPointAt(t));direction.copy(o.curve.getTangentAt(t));dummy.rotation.set(0,Math.atan2(direction.x,direction.z),0);dummy.scale.setScalar(1);dummy.updateMatrix();cars.setMatrixAt(i,dummy.matrix);});cars.instanceMatrix.needsUpdate=true;
  for(const o of [...trains,...boats]){let t=(o.phase+time*.10/Math.max(o.length,.1))%1;o.mesh.position.copy(o.curve.getPointAt(t));direction.copy(o.curve.getTangentAt(t));o.mesh.rotation.y=Math.atan2(direction.x,direction.z);}
  birds.forEach((b,i)=>{b.visible=distance<40;const a=time*.14+i*.8,r=.6+(i%4)*.2;b.position.set(focus.x+Math.sin(a)*r,GROUND+.5+Math.cos(a*.7+i)*.15,focus.z+Math.cos(a)*r);b.rotation.y=-a;b.scale.y=1+Math.sin(time*6+i)*.7;});
 }
 return {animate,grid,meshes,trees,materials,stats:{trees:forest.length,vehicles:cars.count,buildings:data.features.filter(f=>f.properties.layer==='building').length},bounds:{x0,x1,z0,z1}};
}
