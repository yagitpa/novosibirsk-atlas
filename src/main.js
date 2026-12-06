import {assetUrl} from './assets.js';
import './style.css';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {landmarks} from './landmarks.js';
import {facts} from './facts.js';
import {vec} from './geo.js';
import {buildWorld} from './world.js';
import {makeTour} from './tour.js';
import {Soundscape} from './audio.js';
import {createRecorder} from './record.js';
const $=id=>document.getElementById(id),progress=text=>$('loading-status').textContent=text;
const state={time:0,playing:false,free:false,ready:false,current:null,factIndex:0,sceneTime:0,quality:'high',fps:0};
let recorder=null;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),4500);}
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
async function init(){
 const renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true,logarithmicDepthBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();state.playing=false;toast('Графический контекст потерян. Обновите страницу или выберите быстрый режим.');});
 const scene=new T.Scene();scene.background=new T.Color(0x20363e);scene.fog=new T.FogExp2(0x9cafa5,.00048);
 const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.02,2400);
 const hemi=new T.HemisphereLight(0xd8eff3,0x6d6145,1.15);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdfaa,2.5);sun.position.set(-100,150,80);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00004;sun.shadow.normalBias=.002;sun.shadow.radius=3;scene.add(sun);scene.add(sun.target);
 const rim=new T.DirectionalLight(0xa7d3df,.7);rim.position.set(100,40,-100);scene.add(rim);
 const composer=new EffectComposer(renderer);const renderPass=new RenderPass(scene,camera);composer.addPass(renderPass);
 const ssao=new SSAOPass(scene,camera,innerWidth,innerHeight);ssao.kernelRadius=5;ssao.minDistance=.0005;ssao.maxDistance=.03;ssao.enabled=false;composer.addPass(ssao);
 const bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.16,.45,1.18);composer.addPass(bloom);composer.addPass(new OutputPass());const fxaa=new ShaderPass(FXAAShader);composer.addPass(fxaa);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=.25;controls.maxDistance=1100;controls.maxPolarAngle=Math.PI*.48;controls.enabled=false;controls.enablePan=true;
 const responses=await Promise.all([fetch(assetUrl('assets/city.json')),fetch(assetUrl('assets/photo-credits.json'))]);for(const r of responses)if(!r.ok)throw Error('Не удалось загрузить '+r.url);
 const [data,credits]=await Promise.all(responses.map(r=>r.json()));
 landmarks.forEach(l=>{l.pos=vec(l.coord);l.photoCredit=credits.find(c=>c.id===l.id);const im=new Image();im.src=assetUrl(l.photoCredit?.path || 'assets/'+l.id+'.jpg');});
 const world=await buildWorld(scene,renderer,data,landmarks,progress);const tour=makeTour(landmarks);const sound=new Soundscape();recorder=createRecorder(renderer,sound);
 $('timeline').max=tour.duration;$('data-count').textContent=`221 993 объекта в полном наборе; ${world.stats.buildings.toLocaleString('ru-RU')} зданий в оптимизированной сцене. Контуры WGS84, масштаб 1 единица сцены = 100 метров.`;
 const buttons=new Map(),labels=[];
 landmarks.forEach((l,i)=>{
  const b=document.createElement('button');b.className='stop';b.innerHTML=`<b>${String(i+1).padStart(2,'0')}</b><span>${l.short}</span>`;b.addEventListener('click',()=>{seek(tour.seekLandmark(l.id));state.playing=false;syncPlay();});$('stops').append(b);buttons.set(l.id,b);
  const label=document.createElement('span');label.className='map-label';label.textContent=l.short;$('labels').append(label);labels.push({l,label});
 });
 $('fact-dots').innerHTML=facts.map((_,i)=>`<i data-index="${i}"></i>`).join('');
 function setFact(index){state.factIndex=index;const f=facts[index];$('fact-kicker').textContent=f.kicker;$('fact-title').textContent=f.title;$('fact-text').textContent=f.text;$('fact-source').href=f.source;for(const dot of $('fact-dots').children)dot.classList.toggle('active',+dot.dataset.index===index);}
 setFact(0);
 let lastCard=null,lastFact=0,freePose=null,freeTransition=null;
 function setCard(l,opacity){
  $('landmark-card').hidden=!l||opacity<.01;document.body.classList.toggle('card-open',!!l&&opacity>.01);
  if(!l)return;$('landmark-card').style.opacity=opacity;$('landmark-card').style.transform=`translateY(${(1-opacity)*15}px)`;
  if(lastCard!==l.id){lastCard=l.id;$('landmark-title').textContent=l.name;$('landmark-type').textContent=l.type;$('landmark-year').textContent=l.year;$('landmark-description').textContent=l.description;$('landmark-photo').src=assetUrl(l.photoCredit?.path || 'assets/'+l.id+'.jpg');$('landmark-photo').alt=l.name+' - фотография';$('landmark-source').href=l.source;$('photo-source').href=l.photoCredit?.source||'https://commons.wikimedia.org';$('photo-date').textContent=`${l.photoCredit?.author||''} · ${l.photoCredit?.license||''} · Фото: ${l.photoCredit?.photoDate||'дата не указана'}`;}
 }
 function seek(time){state.free=false;controls.enabled=false;state.time=T.MathUtils.clamp(time,0,tour.duration);$('free').setAttribute('aria-pressed','false');}
 function syncPlay(){$('play').innerHTML=state.playing?'Пауза <span>Ⅱ</span>':state.time>=tour.duration?'Смотреть снова <span>▶</span>':'Начать путешествие <span>▶</span>';}
 function togglePlay(){if(state.time>=tour.duration)state.time=0;if(state.free){state.free=false;controls.enabled=false;}state.playing=!state.playing;syncPlay();}
 $('play').onclick=togglePlay;$('reset').onclick=()=>{seek(0);state.playing=false;syncPlay();};$('overview').onclick=()=>{seek(0);state.playing=false;syncPlay();};
 $('timeline').addEventListener('input',e=>seek(+e.target.value));
 $('free').onclick=()=>{state.free=!state.free;state.playing=false;syncPlay();controls.enabled=state.free;$('free').setAttribute('aria-pressed',String(state.free));if(state.free){controls.target.copy(state.current.target);toast('Мышь: вращение · колесо: масштаб · правая кнопка: перемещение');}};
 $('sound').onclick=async()=>{if(sound.enabled)sound.mute();else await sound.enable();$('sound').textContent=sound.enabled?'Звук вкл.':'Звук выкл.';$('sound').setAttribute('aria-pressed',String(sound.enabled));};
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('atlas').requestFullscreen();}catch{toast('Полноэкранный режим недоступен в этом окне');}};
 $('info').onclick=()=>$('about').showModal();$('about').querySelector('.close-dialog').onclick=()=>$('about').close();$('about').addEventListener('click',e=>{if(e.target===$('about')){const r=$('about').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('about').close();}});
 function resize(){const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);composer.setSize(w,h);ssao.setSize(w,h);const ratio=renderer.getPixelRatio();fxaa.material.uniforms.resolution.value.set(1/(w*ratio),1/(h*ratio));}
 function quality(v){state.quality=v;renderer.setPixelRatio(Math.min(devicePixelRatio,v==='ultra'?2:v==='high'?1.5:1));bloom.enabled=v!=='low';ssao.enabled=v==='ultra';renderer.shadowMap.enabled=v!=='low';const size=v==='ultra'?4096:2048;sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;resize();}
 $('quality').onchange=e=>quality(e.target.value);window.addEventListener('resize',resize);resize();
 let renderState={};$('capture').onclick=()=>recorder.screenshot(renderState);
 async function startRecording(saveCallback){
  if(!window.MediaRecorder)throw Error('В этом браузере недоступен MediaRecorder');
  await recorder.start(saveCallback);seek(0);state.playing=true;syncPlay();$('record').textContent='Завершить';$('sound').textContent='Звук вкл.';$('sound').setAttribute('aria-pressed','true');toast('Запись началась: карта, карточки, подпись и музыка');
 }
 $('record').onclick=async()=>{try{if(recorder.active){recorder.stop();$('record').textContent='Записать';toast('Ролик сохранен в WebM');}else await startRecording();}catch(e){toast(e.message);}};
 window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||$('about').open)return;if(e.code==='Space'){e.preventDefault();togglePlay();}if(e.key==='Escape'&&state.free){state.free=false;controls.enabled=false;}if(e.key.toLowerCase()==='m')$('sound').click();});
 let previous=performance.now(),frames=0,fpsTime=0;const labelVector=new T.Vector3();
 function animate(now){
  requestAnimationFrame(animate);const dt=Math.max(0,Math.min((now-previous)/1000,.1));previous=now;state.sceneTime+=dt;frames++;fpsTime+=dt;if(fpsTime>1){state.fps=frames/fpsTime;frames=0;fpsTime=0;}
  if(state.playing)state.time=Math.min(state.time+dt,tour.duration);
  if(state.time>=tour.duration&&state.playing){state.playing=false;syncPlay();if(recorder.active){recorder.stop();$('record').textContent='Записать';}}
  const sample=tour.sample(state.time);state.current=sample;
  if(!state.free){camera.position.copy(sample.position);camera.lookAt(sample.target);controls.target.copy(sample.target);}else{controls.update();sample.target=controls.target.clone();sample.position=camera.position.clone();}
  const distance=camera.position.distanceTo(sample.target),close=distance<25;
  camera.near=close?.015:.1;camera.updateProjectionMatrix();
  // Shadow camera follows the shot, preserving detail over the landmark at close range.
  const shadowRadius=Math.max(1.5,Math.min(180,distance*.65));sun.position.copy(sample.target).add(new T.Vector3(-shadowRadius,shadowRadius*1.8,shadowRadius*.9));sun.target.position.copy(sample.target);Object.assign(sun.shadow.camera,{left:-shadowRadius,right:shadowRadius,top:shadowRadius,bottom:-shadowRadius,near:.01,far:shadowRadius*7});sun.shadow.camera.updateProjectionMatrix();
  scene.fog.density=close?.003:.00048;world.grid.visible=distance>20;world.animate(state.sceneTime,sample.target,distance);
  const l=landmarks.find(l=>l.id===sample.chapter.id),isOverview=state.free?distance>60:sample.chapter.type==='overview';
  const opacity=state.free?0:sample.card;setCard(l,opacity);
  const fi=Math.floor((state.playing?state.time:state.sceneTime)/6)%facts.length;
  if(fi!==lastFact&&isOverview){lastFact=fi;setFact(fi);$('facts').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:700,easing:'ease-out'});}
  $('facts').classList.toggle('inactive',!isOverview);
  for(const [id,b] of buttons)b.classList.toggle('active',id===sample.chapter.id&&!isOverview);
  $('chapter-name').textContent=state.free?'Свободный обзор':isOverview?'Панорама города':sample.chapter.type==='return'?'Возвращение к берегам Оби':sample.chapter.type==='travel'?'Полет · '+(l?.short||''):(l?.name||'');
  $('timeline').value=state.time;$('timeline').style.setProperty('--progress',state.time/tour.duration*100+'%');$('clock').textContent=clock(state.time)+' / '+clock(tour.duration);
  const occupied=[];labels.forEach(({l,label})=>{labelVector.copy(l.pos);labelVector.y+=.7;labelVector.project(camera);const x=(labelVector.x*.5+.5)*innerWidth,y=(-labelVector.y*.5+.5)*innerHeight;const visible=distance>30&&labelVector.z<1&&Math.abs(labelVector.x)<.95&&Math.abs(labelVector.y)<.9&&!occupied.some(p=>Math.abs(p[0]-x)<100&&Math.abs(p[1]-y)<25);label.style.display=visible?'flex':'none';if(visible){occupied.push([x,y]);label.style.left=x+'px';label.style.top=y+'px';}});
  const az=Math.atan2(camera.position.x-sample.target.x,camera.position.z-sample.target.z);$('compass').querySelector('i').style.transform=`rotate(${-az}rad)`;
  composer.render();sound.update(state.time,sample.chapter,state.playing);
  renderState={landmark:l,fact:facts[state.factIndex],card:opacity,overview:isOverview};if(recorder.active)recorder.compose(renderState);
 }
 camera.position.copy(tour.overview.position);camera.lookAt(tour.overview.target);state.ready=true;$('loading').classList.add('done');setTimeout(()=>$('loading').remove(),800);requestAnimationFrame(animate);
 // Explicit local QA and capture interface; no external services or user data.
 window.__atlas={state,tour,world,renderer,scene,camera,sound,seek,quality,startRecording,stopRecording:()=>recorder.stop(),renderState:()=>renderState,canvasFrame:()=>recorder.compose(renderState).toDataURL('image/png'),diagnostics:()=>({ready:state.ready,time:state.time,fps:Math.round(state.fps),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,card:$('landmark-card').hidden?null:$('landmark-title').textContent,photo:$('landmark-photo').complete&&$('landmark-photo').naturalWidth>0,signature:document.querySelector('.signature').textContent,stats:world.stats})};
}
init().catch(error=>{console.error(error);progress('Не удалось открыть атлас: '+error.message);$('loading').classList.add('error');const p=document.createElement('p');p.textContent='Проверьте WebGL2 и откройте страницу через локальный сервер. Подробности в консоли браузера.';$('loading').append(p);});
