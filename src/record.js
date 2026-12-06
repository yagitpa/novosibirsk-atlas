import {assetUrl} from './assets.js';
import {signature,landmarks} from './landmarks.js';
export function createRecorder(renderer,sound){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');let recorder=null,chunks=[],active=false;canvas.width=1920;canvas.height=1080;
 const photos=new Map();let saveCallback=null;
 for(const landmark of landmarks){const im=new Image();im.src=assetUrl('assets/')+landmark.id+'.jpg';photos.set(landmark.id,im);}
 const wrap=(text,x,y,width,lineHeight)=>{const words=text.split(' ');let line='';for(const word of words){if(ctx.measureText(line+word).width>width&&line){ctx.fillText(line,x,y);y+=lineHeight;line='';}line+=word+' ';}ctx.fillText(line,x,y);return y+lineHeight;};
 function compose({landmark,fact,card,overview}){
  const w=canvas.width,h=canvas.height,source=renderer.domElement;
  // Preserve architectural proportions when the browser is not 16:9.
  const fit=Math.min(w/source.width,h/source.height),dw=source.width*fit,dh=source.height*fit;
  ctx.fillStyle='#142b32';ctx.fillRect(0,0,w,h);ctx.drawImage(source,(w-dw)/2,(h-dh)/2,dw,dh);
  const shade=ctx.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#081f2866');shade.addColorStop(.35,'#081f2800');shade.addColorStop(.7,'#081f2800');shade.addColorStop(1,'#06191dc9');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  const s=w/1920;ctx.save();ctx.scale(s,s);ctx.fillStyle='#d2ba87';ctx.font='14px Manrope';ctx.fillText('ЖИВОЙ АТЛАС / СИБИРЬ / 2026',65,60);ctx.fillStyle='#f0e3c1';ctx.font='62px "Cormorant Garamond"';ctx.fillText('Новосибирск',62,127);
  if(landmark&&card>.01){
   ctx.globalAlpha=card;const x=1450,y=300,ww=410;ctx.fillStyle='#152f35ed';ctx.fillRect(x,y,ww,610);ctx.strokeStyle='#bca06e';ctx.lineWidth=1;ctx.strokeRect(x,y,ww,610);
   let im=photos.get(landmark.id);if(!im){im=new Image();im.src=assetUrl('assets/')+landmark.id+'.jpg';photos.set(landmark.id,im);}
   if(im.complete&&im.naturalWidth){const ratio=Math.max(ww/im.naturalWidth,230/im.naturalHeight),sw=ww/ratio,sh=230/ratio;ctx.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,x,y,ww,230);}
   ctx.fillStyle='#d6b77c';ctx.font='13px Manrope';ctx.fillText(landmark.type.toUpperCase()+' / '+landmark.year,x+26,y+265);
   ctx.fillStyle='#f2e4c2';ctx.font='38px "Cormorant Garamond"';let yy=wrap(landmark.name,x+26,y+310,ww-52,39);
   ctx.fillStyle='#d0d6c5';ctx.font='17px Manrope';yy=wrap(landmark.description,x+26,yy+16,ww-52,28);
   ctx.font='11px Manrope';ctx.fillStyle='#b5bea9';wrap((landmark.photoCredit?.author||'Wikimedia Commons')+' / '+(landmark.photoCredit?.license||'')+' / фото: '+(landmark.photoCredit?.photoDate||'год не указан'),x+26,Math.max(yy+20,y+560),ww-52,16);ctx.globalAlpha=1;
  }else if(overview&&fact){
   const gr=ctx.createLinearGradient(40,0,700,0);gr.addColorStop(0,'#0e2931aa');gr.addColorStop(1,'#0e293100');ctx.fillStyle=gr;ctx.fillRect(40,700,700,310);
   ctx.fillStyle='#cdb17b';ctx.fillRect(65,730,65,2);ctx.font='14px Manrope';ctx.fillText(fact.kicker,65,772);ctx.font='49px "Cormorant Garamond"';ctx.fillStyle='#f2e5c4';ctx.fillText(fact.title,65,830);ctx.font='19px Manrope';ctx.fillStyle='#d3d8c5';wrap(fact.text,65,872,570,32);
  }
  ctx.globalAlpha=1;ctx.fillStyle='#dde0d0';ctx.font='14px Manrope';ctx.textAlign='right';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(signature,1885,1050);ctx.shadowBlur=0;ctx.textAlign='left';ctx.fillStyle='#bcc7bc';ctx.font='11px Manrope';ctx.fillText('© OpenStreetMap contributors / OsmAnd 01.12.2026 · Художественная 3D реконструкция',35,1050);ctx.restore();
  return canvas;
 }
 const download=(blob,name)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),15000);};
 async function start(onSave){
  if(active)return;await sound.enable();chunks=[];saveCallback=onSave;
  const stream=canvas.captureStream(30);for(const track of sound.destination.stream.getAudioTracks())stream.addTrack(track);
  const type=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  if(!type)throw Error('Браузер не поддерживает запись WebM');
  recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:10_000_000,audioBitsPerSecond:192000});recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  recorder.onstop=async()=>{const blob=new Blob(chunks,{type});if(saveCallback)await saveCallback(blob);else download(blob,'Новосибирск-живой-атлас.webm');stream.getVideoTracks().forEach(t=>t.stop());chunks=[];};recorder.start(1000);active=true;
 }
 function stop(){if(recorder?.state==='recording'){active=false;recorder.stop();}}
 async function screenshot(state){await document.fonts.ready;const im=photos.get(state.landmark?.id);if(im)await im.decode();compose(state).toBlob(blob=>download(blob,'Новосибирск-кадр.png'),'image/png');}
 return {compose,start,stop,screenshot,get active(){return active;},canvas};
}
