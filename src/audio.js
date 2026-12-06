// Original generative score, no borrowed recordings or game soundtrack.
export class Soundscape{
 constructor(){this.ctx=null;this.enabled=false;this.nodes=[];this.lastStep=-1;}
 async enable(){
  if(!this.ctx){
   this.ctx=new AudioContext();const c=this.ctx;this.master=c.createGain();this.master.gain.value=.22;
   const compressor=c.createDynamicsCompressor();compressor.threshold.value=-20;compressor.ratio.value=5;
   this.master.connect(compressor);compressor.connect(c.destination);this.destination=c.createMediaStreamDestination();compressor.connect(this.destination);
   this.reverb=c.createConvolver();const length=c.sampleRate*3,buf=c.createBuffer(2,length,c.sampleRate);
   for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/length,3)*.3;}
   this.reverb.buffer=buf;this.reverb.connect(this.master);
   const wind=c.createBuffer(1,c.sampleRate*4,c.sampleRate),arr=wind.getChannelData(0);let last=0;
   for(let i=0;i<arr.length;i++){last=(last+(Math.random()*2-1)*.025)/1.015;arr[i]=last;}
   this.wind=c.createBufferSource();this.wind.buffer=wind;this.wind.loop=true;const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=460;this.windGain=c.createGain();this.windGain.gain.value=.18;this.wind.connect(filter).connect(this.windGain).connect(this.master);this.wind.start();
  }
  await this.ctx.resume();this.enabled=true;this.master.gain.setTargetAtTime(.22,this.ctx.currentTime,.3);this.lastStep=-1;
 }
 mute(){this.enabled=false;this.master?.gain.setTargetAtTime(0,this.ctx.currentTime,.1);}
 note(freq,duration,volume,type='sine',delay=0){
  const c=this.ctx,t=c.currentTime+delay,osc=c.createOscillator(),g=c.createGain();osc.type=type;osc.frequency.value=freq;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(g);g.connect(this.master);g.connect(this.reverb);osc.start(t);osc.stop(t+duration+.1);
 }
 update(time,chapter,playing){
  if(!this.enabled||!playing)return;const step=Math.floor(time/.75);if(step===this.lastStep)return;this.lastStep=step;
  const progression=[[146.83,174.61,220],[130.81,164.81,196],[116.54,146.83,174.61],[110,130.81,164.81]],chord=progression[Math.floor(step/16)%4];
  if(step%8===0){chord.forEach((f,i)=>{this.note(f,7,.047,'triangle',i*.08);this.note(f/2,6,.027);});}
  if(step%2===0){const melody=[0,2,1,2,0,1,2,1];this.note(chord[melody[(step/2)%8]]*2,2.8,.055);}
  if(step%4===0)this.note(55,.7,.055,'sine');
  const id=chapter?.id;
  this.windGain.gain.setTargetAtTime(id==='bridge'?.42:.12,this.ctx.currentTime,.6);
  if((id==='chapel'||id==='cathedral')&&step%12===0){this.note(659.25,5,.06);this.note(987.77,4,.025,'sine',.02);}
  if(id==='station'&&step%16===0){this.note(220,2,.025,'triangle');this.note(329.63,2,.02,'triangle',.1);}
  if(id==='akadempark'&&step%8===3)this.note(1318.5,.5,.018);
 }
}
