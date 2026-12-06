import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const unit=.01; // Architectural coordinates below are meters.
export function createLandmark(id,materials,reference=null){
 const g=new T.Group();const {stone,gold,glass,brick,roof,green,bronze}=materials;
 const parts=[];
 function mesh(geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);parts.push(m);return m;}
 const box=(x,y,z,w,h,d,m=stone)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(x,y,z,r,h,m=stone,n=32)=>mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z);
 const sphere=(x,y,z,r,m=gold,squash=1)=>{const a=mesh(new T.SphereGeometry(r,32,20,0,Math.PI*2,0,Math.PI/2),m,x,y,z);a.scale.y=squash;return a;};
 function beam(a,b,r,m=bronze){const av=new T.Vector3(...a),bv=new T.Vector3(...b),d=bv.clone().sub(av),obj=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,...av.clone().add(bv).multiplyScalar(.5).toArray());obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return obj;}
 function cross(x,y,z,size=2){box(x,y,z,.24,size,.24,gold);box(x,y+size*.2,z,size*.65,.25,.25,gold);}
 function onion(x,y,z,r){const pts=[[0,0],[.7,.05],[1,.4],[.9,.8],[.5,1.2],[.15,1.6],[0,1.85]].map(([a,b])=>new T.Vector2(a*r,b*r));mesh(new T.LatheGeometry(pts,40),gold,x,y,z);cross(x,y+r*1.95,z,r*.7);}
 function windows(x0,x1,y,z,step=5,h=3){for(let x=x0;x<=x1;x+=step){box(x,y,z,2,h,.22,glass);box(x,y-h*.5-.2,z+.1,2.4,.3,.45,stone);}}
 function steps(w,d,z,n=4){for(let i=0;i<n;i++)box(0,.3+i*.35,z+i*.5,w-i*.6,.6,d-i*.4,stone);}
 if(id==='opera'){
   const angle=-1.4469747341;
   if(reference?.footprint){
    const geom=reference.footprint,polys=geom.type==='Polygon'?[geom.coordinates]:geom.coordinates;
    for(const rings of polys){
     const pts=rings[0].map(([lon,lat])=>{
      const dx=(lon-reference.coord[0])*111320*Math.cos(reference.coord[1]*Math.PI/180),dz=-(lat-reference.coord[1])*111320;
      const x=Math.cos(angle)*dx-Math.sin(angle)*dz,z=Math.sin(angle)*dx+Math.cos(angle)*dz;
      return new T.Vector2(x,-Math.min(z,75));
     });
     const geo=new T.ExtrudeGeometry(new T.Shape(pts),{depth:15,bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);mesh(geo,stone,0,0,0);
    }
   }else{cyl(0,7.5,0,39.09,15);box(0,7.5,54,55,15,42);}
   cyl(0,18.3,0,38.7,6.6);cyl(0,21.8,0,39.2,.6);sphere(0,22,0,30,roof,.43);
   cyl(0,12,-58,30.8,24);box(0,22,-40,45,10,25);
   box(0,18.7,82,61,2.2,15);box(0,20.2,82,59,1,14);
   for(let row=0;row<2;row++)for(let i=0;i<12;i++){const x=-26+i*4.72;box(x,8.6,87-row*7,1.5,17.2,1.5);box(x,.8,87-row*7,2.1,1.5,2.1);box(x,17,87-row*7,2.1,1.2,2.1);}
   windows(-24,24,8,75.1,4.72,8);steps(65,9,94,5);
   for(let a=0;a<Math.PI*2;a+=Math.PI/24){const x=Math.sin(a)*39.2,z=Math.cos(a)*39.2;cyl(x,8,z,.7,16);}
   g.rotation.y=angle;
 }else if(id==='station'){
   const mint=green;
   box(0,13,0,32,26,38,mint);box(0,27,0,35,3,40,stone);box(0,30,0,31,3,38,mint);
   box(-68,9,0,105,18,26,mint);box(68,9,0,105,18,26,mint);
   for(const side of [-1,1]){box(side*122,12,0,22,24,33,mint);box(side*122,24.8,0,24,1.8,35,stone);}
   box(0,14,19.1,20,21,.4,glass);
   const arch=new T.Shape();arch.moveTo(-11,0);arch.lineTo(-11,15);arch.absarc(0,15,11,Math.PI,0,true);arch.lineTo(11,0);arch.closePath();
   const ap=mesh(new T.ShapeGeometry(arch),glass,0,1,19.4);ap.material.side=T.DoubleSide;
   for(const side of [-1,1])for(let j=0;j<3;j++)box(side*(12.5+j*1.6),13,20,1.0,26,1.5,stone);
   windows(-113,-20,6,13.2,6,4);windows(-113,-20,13,13.2,6,4);windows(20,113,6,13.2,6,4);windows(20,113,13,13.2,6,4);
   box(0,33,0,12,2,7,stone);steps(36,10,23,5);
   const clock=mesh(new T.CircleGeometry(2.0,32),stone,0,25,20.3);box(0,25.5,20.5,.12,1.1,.1,bronze);box(.5,25,20.5,1.1,.12,.1,bronze);
   // Long axis of the OSM footprint in local metric coordinates: 114.36 degrees.
   // Front faces the station square, away from the railway tracks.
   g.scale.x=155/266;
   g.rotation.y=1.99596;
 }else if(id==='chapel'){
   box(0,5,0,8,10,10);box(0,.6,0,10,1.2,12);cyl(0,12,0,3.2,4);sphere(0,14,0,3.8,roof,.6);onion(0,15.3,0,1.5);
   for(const s of [-1,1]){box(s*4.05,6,0,.18,4,1.3,glass);box(s*3.1,10,0,.3,1,10,stone);}
   box(0,3,5.02,2.3,5,.25,glass);steps(5,4,6,4);
   g.rotation.y=.1;
 }else if(id==='cathedral'){
   box(0,7,0,24,14,25,brick);box(0,5,19,13,10,15,brick);cyl(0,16,0,9,7,brick);sphere(0,20,0,9.4,gold,.7);cross(0,28,0,4);
   for(const side of [-1,1]){cyl(side*12,6,-1,6,12,brick);sphere(side*12,12,-1,6.4,roof,.6);for(let i=0;i<4;i++)box(side*12,6,-7+i*4,.2,5,1.2,glass);}
   box(0,12,25,9,24,9,brick);cyl(0,26,25,4.5,5,brick);onion(0,28,25,4);box(0,5,29.6,3,8,.3,glass);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;const w=box(Math.cos(a)*9.05,16,Math.sin(a)*9.05,1.7,4,.2,glass);w.rotation.y=-a+Math.PI/2;}
   steps(11,6,32,5);g.rotation.y=-Math.PI/2;
 }else if(id==='bridge'){
   const red=new T.MeshStandardMaterial({color:0xb9472b,metalness:.38,roughness:.45});
   box(0,18,0,1100,3.2,35,stone);box(0,20,0,1100,.5,29,roof);
   for(let x=-520;x<=520;x+=100){if(Math.abs(x)<190)continue;box(x,8,0,7,20,26,stone);box(x,18,0,12,3,34,stone);}
   for(const x of [-190,190]){box(x,8,0,9,20,28,stone);box(x,18,0,14,3,36,stone);}
   for(const side of [-1,1]){
    const pts=[];for(let i=0;i<=96;i++){const x=-190+380*i/96;pts.push(new T.Vector3(x,22+70*(1-(x/190)**2),side*(15-3*(1-(x/190)**2))));}
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),128,1.5,12,false),red,0,0,0);
    for(let x=-176;x<180;x+=16){const top=22+70*(1-(x/190)**2);beam([x,top,side*13],[Math.min(x+43,188),22,side*15],.18,stone);beam([x,top,side*13],[Math.max(x-43,-188),22,side*15],.18,stone);}
   }
   for(let x=-184;x<190;x+=32){let h=22+70*(1-(x/190)**2);beam([x,h,-12],[x,h,12],.7,red);}
   for(let x=-520;x<520;x+=12)box(x,20.35,0,5,.05,.2,stone);
   g.rotation.y=.58;
 }else if(id==='akadempark'){
   const copper=new T.MeshStandardMaterial({color:0xbb6535,metalness:.28,roughness:.58});
   const framing=new T.MeshStandardMaterial({color:0x454f50,metalness:.7,roughness:.35});
   const facadeGlass=new T.MeshPhysicalMaterial({color:0x30444b,metalness:.62,roughness:.2,clearcoat:1});
   // Bases and their rotation come from OSM ways 91577349 and 91577351.
   // Facades are continuous sheared planes, not stacked offset floor boxes.
   const theta=.63942,H=56,lean=19,baseOffset=new T.Vector3(38.5,0,10.86);
   const toward=baseOffset.clone().normalize();
   for(const side of [-1,1]){
    const width=side===-1?36.64:32.57,depth=side===-1?31.54:29.02;
    const base=baseOffset.clone().multiplyScalar(side),shift=toward.clone().multiplyScalar(-side*lean);
    function facadeBox(x,y,z,w,h,d,mat){
     const geo=new T.BoxGeometry(w,h,d);geo.translate(x,y,z);geo.rotateY(theta);
     const attr=geo.getAttribute('position');for(let i=0;i<attr.count;i++){const level=attr.getY(i)/H;attr.setXYZ(i,attr.getX(i)+base.x+shift.x*level,attr.getY(i),attr.getZ(i)+base.z+shift.z*level);}geo.computeVertexNormals();return mesh(geo,mat,0,0,0);
    }
    facadeBox(0,H/2,0,width,H,depth,facadeGlass);
    for(let floor=0;floor<14;floor++){
     facadeBox(0,floor*4+.65,0,width+.18,1.3,depth+.18,copper);
     facadeBox(0,floor*4+1.36,0,width+.22,.11,depth+.22,framing);
    }
    // Narrow mullions preserve the strongly horizontal window ribbons seen in photographs.
    for(let x=-width/2+2.5;x<width/2;x+=3.2)for(const face of [-1,1])facadeBox(x,28,face*(depth/2+.06),.14,56,.14,framing);
    for(let z=-depth/2+2.5;z<depth/2;z+=3.2)for(const face of [-1,1])facadeBox(face*(width/2+.06),28,z,.14,56,.14,framing);
    facadeBox(0,56.2,0,width+.3,.55,depth+.3,copper);
    const podium=box(base.x,3.8,base.z,width+5,7.6,depth+5,copper);podium.rotation.y=theta;
   }
   // Level 13 skybridge. Ends connect to the two sloping volumes.
   const galleryAngle=-Math.atan2(baseOffset.z,baseOffset.x);
   for(const [y,h,mat] of [[50,5.2,facadeGlass],[47.2,.9,copper],[52.8,1.1,copper]]){const link=box(0,y,0,49,h,12,mat);link.rotation.y=galleryAngle;}
   for(let i=-22;i<=22;i+=3){const x=i*Math.cos(galleryAngle),z=-i*Math.sin(galleryAngle);box(x,50,z+6,.15,5,.15,framing);box(x,50,z-6,.15,5,.15,framing);}
 }
 // Batch static meshes by material. Preserves normal maps, metalness and color.
 const buckets=new Map();g.updateMatrixWorld(true);
 for(const m of parts){const a=m.geometry.clone();a.applyMatrix4(m.matrixWorld);if(!buckets.has(m.material))buckets.set(m.material,[]);buckets.get(m.material).push(a);}
 const result=new T.Group();for(const [mat,geos] of buckets){const geo=mergeGeometries(geos.map(a=>a.index?a.toNonIndexed():a),false);if(geo){const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;result.add(m);}geos.forEach(a=>a.dispose());}
 parts.forEach(m=>m.geometry.dispose());result.scale.setScalar(unit);return result;
}
