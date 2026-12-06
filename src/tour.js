import * as T from 'three';
export const smooth=t=>t*t*t*(t*(t*6-15)+10);
export function makeTour(landmarks){
 const overview={position:new T.Vector3(360,390,460),target:new T.Vector3(0,0,10)};
 const chapters=[];let elapsed=0;
 function add(type,duration,from,to,id=null){chapters.push({type,start:elapsed,end:elapsed+duration,duration,from,to,id});elapsed+=duration;}
 add('overview',20,overview,overview);
 let last=overview;
 for(const l of landmarks){
   const target=l.pos.clone();target.y+=l.id==='bridge'?.4:l.id==='station'?.12:.15;
   const pose=(angle)=>({target:target.clone(),position:target.clone().add(new T.Vector3(Math.sin(angle)*l.radius,l.radius*.60,Math.cos(angle)*l.radius))});
   const start=pose(l.bearing),end=pose(l.bearing+.85);
   add('travel',l.id==='akadempark'?12:8,last,start,l.id);add('landmark',13,start,end,l.id);last=end;
 }
 add('return',12,last,overview);add('overview',24,overview,overview);
 const duration=elapsed;
 function sample(time){
   time=T.MathUtils.clamp(time,0,duration);const ch=chapters.find(c=>time<c.end)||chapters.at(-1),p=(time-ch.start)/ch.duration;
   let position,target;
   if(ch.type==='landmark'){
    const d0=ch.from.position.clone().sub(ch.from.target),r=Math.hypot(d0.x,d0.z),angle=Math.atan2(d0.x,d0.z)+.85*smooth(p);
    target=ch.from.target.clone();position=target.clone().add(new T.Vector3(Math.sin(angle)*r,d0.y,Math.cos(angle)*r));
   }else{
    const s=smooth(p);position=new T.Vector3().lerpVectors(ch.from.position,ch.to.position,s);target=new T.Vector3().lerpVectors(ch.from.target,ch.to.target,s);
    if(ch.type==='travel'||ch.type==='return'){
     // A smooth climb keeps the flight above the city between close viewpoints.
     const distance=ch.from.target.distanceTo(ch.to.target);position.y+=Math.sin(Math.PI*s)**2*Math.min(35,distance*.25);
    }
   }
   const card=ch.type==='landmark'?1:ch.type==='travel'&&p>.82?smooth((p-.82)/.18):0;
   return {position,target,chapter:ch,p,card,time};
 }
 return {overview,chapters,duration,sample,seekLandmark:id=>chapters.find(c=>c.id===id&&c.type==='landmark')?.start||0};
}
