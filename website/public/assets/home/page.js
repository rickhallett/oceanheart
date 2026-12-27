// The words, the buttons, and what each of them does to the world.
{
const $=i=>document.getElementById(i),B=document.body,X=World&&World.S,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const reduce=matchMedia('(prefers-reduced-motion:reduce)');let live=false,sy=scrollY,vh=innerHeight,last=0;

// Letters that fly in from the dark, gather, and go past.
const split=p=>{const t=p.textContent;p.innerHTML='';const v=document.createElement('span');v.className='vh';v.textContent=t;const a=document.createElement('span');a.setAttribute('aria-hidden','true');
 t.split(' ').forEach((w,i)=>{if(i)a.append(' ');const b=document.createElement('b');for(const c of w){const e=document.createElement('i');e.textContent=c;const r=()=>Math.random()*2-1;e.style.cssText=`--x:${r()*620|0};--y:${r()*460|0};--z:${r()*700|0};--r:${r()*170|0}`;b.append(e)}a.append(b)});p.append(v,a)};
document.querySelectorAll('.beat .say').forEach(p=>p.textContent&&split(p));
const beats=[...document.querySelectorAll('.beat')].map(e=>({e,q:+e.dataset.q,l:e.querySelector('.say'),w:.060}));

// ---------- where things are on the page
let Y={},K=[],flies=[],airs=[];const top=e=>{let y=0;while(e){y+=e.offsetTop;e=e.offsetParent}return y};
function layout(){vh=innerHeight;const g=(i,f)=>top($(i))+$(i).offsetHeight*f-vh/2;Y.dive=top($('dive'))+$('dive').offsetHeight-vh;
 {const w=$('work'),f=w.querySelector('.fee').offsetHeight,g=document.querySelector('footer').offsetHeight;const pad=innerWidth<820?14:Math.max(20,vh*.045);w.style.paddingBottom=pad+'px';Y.hz=cl((vh-g-f-pad)/vh,.12,.35)} // the last words rest on the water, with the hills above them
 const a=top($('talkA')),s=top($('session')),sh=$('session').offsetHeight,r=top($('rick'));Y.w0=a-vh*.25;Y.w1=s-vh*.55;Y.s=s;Y.sh=sh-vh;Y.film=g('film',.5);Y.cloud=top($('rick').querySelector('figure'))-vh;Y.work=top($('work'));Y.end=document.documentElement.scrollHeight-vh;
 const n=innerWidth<820,wide=innerWidth>820,k=(y,h,pitch,hz,spd,amp,day,white=0,roll=0)=>({y,h,pitch,hz,spd,amp,day,white,roll});
 K=[k(Y.dive,24,-.95,.5,46,.55,0,1,.5),k(Y.dive+vh*.42,13,-.62,.5,44,.55,0,0,.32),k(Y.dive+vh*1.02,2.0,.02,.50,30,.42,0,0,-.14),k(a+vh*.15,1.45,0,n?.36:.42,4.5,.24,0),k(s-vh*.6,1.5,0,n?.36:.42,5,.28,0),
  k(s,1.8,0,.50,7,.4,0),k(s+sh-vh,1.7,0,.52,5,.2,.05),k(Y.film,1.2,0,.56,3,.14,.20),
  k(r+vh*.1,1.3,0,wide?.73:.44,4,.16,.46),k(r+$('rick').offsetHeight*.55,1.6,0,wide?.68:.42,5,.17,.66),k(top($('q')),2.4,0,.5,8,.17,.82),k(Y.work-vh*.2,2.2,0,.50,7,.13,.93),k(Y.work+vh*.35,1.7,0,.42,2.2,.05,.98),k(Y.end-vh*.12,1.5,0,Y.hz,.25,.045,1)];
 airs=[['#film .stack',[.047,.043,.122],.66],['#rick .stack',[1,.94,.865],.94],['#q .in',[1,.955,.91],.74],['#work .fee',[.10,.075,.235],.62,1]].map(([s,c,k,z])=>{const e=document.querySelector(s);return{t:top(e),h:e.offsetHeight,e,c,k,z,w:e.offsetWidth}});
 flies=[...document.querySelectorAll('.fly')].map(e=>({e,t:top(e),h:e.offsetHeight}))}

// ---------- the conversation on the phone. Each step has its own weather: every softer draft makes the sea rougher, and the question settles it.
const caps=[...document.querySelectorAll('.caps h2')],SKY=[.12,.38,.62,.92,0];let now=-2,storm=0;
function step(i,mute){if(i==now)return;now=i;const c=Math.max(0,i);caps.forEach((e,j)=>{e.classList.toggle('on',j==c);e.classList.toggle('gone',j<c)});Phone.step(i,mute)}

// ---------- sound: wind and water made from noise, off until asked for
const Snd=(()=>{let c,b,g,f1,f2,s,o;return{switch(){
  if(!Ear.on){s.stop();o.stop();return}
  if(!b){c=Ear.ctx;const n=c.sampleRate*6;b=c.createBuffer(2,n,c.sampleRate);for(let j=0;j<2;j++){const d=b.getChannelData(j);let l=0;for(let i=0;i<n;i++){l=l*.985+(Math.random()*2-1)*.09;d[i]=l}for(let i=0;i<9000;i++){const m=i/9000;d[i]=d[i]*m+d[n-9000+i]*(1-m)}}}
  s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=6-9000/c.sampleRate;f1=c.createBiquadFilter();f1.type='lowpass';f1.frequency.value=400;f2=c.createBiquadFilter();f2.type='peaking';f2.gain.value=9;f2.Q.value=1.2;const w=c.createGain(),og=c.createGain();o=c.createOscillator();o.frequency.value=.11;og.gain.value=.35;w.gain.value=.65;o.connect(og).connect(w.gain);o.start();g=c.createGain();g.gain.value=0;s.connect(f1).connect(f2).connect(w).connect(g).connect(c.destination);s.start();
  g.gain.setTargetAtTime(.8,c.currentTime,.3)},
 set(v,calm,duck){if(!Ear.on)return;const t=c.currentTime;f1.frequency.setTargetAtTime(260+v*1900,t,.12);f2.frequency.setTargetAtTime(300+v*1100,t,.12);g.gain.setTargetAtTime((.35+v*1.1)*(1-calm*.85)*(duck?.15:1),t,.2)},
 chord(){if(!Ear.on)return;[196,293.7,440,587.3].forEach((f,i)=>{const o=c.createOscillator(),a=c.createGain(),t=c.currentTime+i*.05;o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.09/(1+i*.4),t+.03);a.gain.exponentialRampToValueAtTime(.0001,t+3.2);o.connect(a).connect(c.destination);o.start(t);o.stop(t+3.3)})}}})();
// ---------- Rick says each line in the tunnel as it arrives. A sentence is never chopped by the next one: it finishes,
// then the line now in front of you is spoken. Only a real jump, two lines or more, fades it out.
const Say=(()=>{const playing=new Set();let cur=-1,done=-1,src=null,g=null,end=0;
 const stop=(f=.14)=>{if(src){const c=Ear.ctx,s=src,t=c.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,f/3);try{s.stop(t+f*1.6)}catch(e){}}src=null;cur=-1};
 return{get talking(){return !!src},stop,reset(){for(const s of playing)s.stop();playing.clear();src=null;cur=done=-1},
 at(i,q){if(!Ear.on)return;const c=Ear.ctx;if(!c||c.state!='running')return;if(src&&c.currentTime>=end){src=null;cur=-1}
  if(q<.2||q>.93)done=-1;if(src&&q<.2)stop(.4);
  if(i<0||i==done)return;if(src&&(Math.abs(i-cur)<2||Math.abs(i-cur)<4&&end-c.currentTime<1.1))return;const b=Phone.clip('t'+i);if(!b)return;if(src)stop();
  src=c.createBufferSource();g=c.createGain();src.buffer=b;playing.add(src);src.onended=e=>playing.delete(e.target);src.connect(g).connect(c.destination);src.start();end=c.currentTime+b.duration;cur=done=i}}})();
// One switch for everything you hear: the wind and water, Rick in the tunnel, and Hush in the app.
// With the sound on the tunnel is longer, so there is time to speak. It only changes near the top, where nothing jumps.
function sound(v){if(v==Ear.on)return;Ear.want(v);if(v!=Ear.on)return;
 if(scrollY<vh*.5){B.classList.toggle('heard',v);layout()}Snd.switch();Say.reset();Phone.voice();if(!v){const film=$('film').querySelector('video');if(!film.paused)film.pause()}
 $('snd').setAttribute('aria-pressed',v);$('snd').textContent=v?'Sound on':'Sound';$('listen').setAttribute('aria-pressed',v);$('listen').lastChild.textContent=v?'Sound on. Scroll down.':'Listen as you go'}
$('snd').onclick=$('listen').onclick=$('p-stop').onclick=()=>sound(!Ear.on);
addEventListener('visibilitychange',()=>{if(document.hidden)Say.stop()});

// ---------- the opening is a still picture: a moment to settle out of sight, then nothing moves until you scroll
let settle=70,seen='',flew=false;addEventListener('visibilitychange',()=>{settle=Math.max(settle,2)});

// A link carries you past things without playing them. Voices wait until you have landed, or until you take over the scroll.
let fly=0,flyY=0;const flying=()=>fly>0;
document.addEventListener('click',e=>{const l=e.target.closest('a[href^="#"]');if(!l||e.metaKey||e.ctrlKey||e.shiftKey)return;fly=performance.now();flyY=-1;Say.stop();Phone.quiet()},true);
for(const n of['wheel','touchmove'])addEventListener(n,()=>{fly=0},{passive:true});
let word=false,oy=0,drawn='';
function dock(y){
 const hide=vh<1100&&innerWidth<820&&y>vh*.5&&y<Y.end-60&&(y<Y.s-vh||y>Y.s+Y.sh+vh);
 if(!hide||y<oy-3)$('dock').classList.remove('tuck');else if(y>oy+3)$('dock').classList.add('tuck');oy=y}
function frame(t){
 if(B.classList.contains('flat'))return;requestAnimationFrame(frame);const ms=last?t-last:16;last=t;const dt=Math.min(ms,50)/1000;if(live&&ms<120)World.pace(ms);
 const y=scrollY,py=sy;sy+=(y-sy)*(1-Math.exp(-dt*7.5));if(Math.abs(y-sy)<.2)sy=y;const v=(sy-py)/vh/Math.max(dt,.004);X.vel+=(cl(v,-4,4)-X.vel)*(1-Math.exp(-dt*8));
 dock(y);if(!live){quiet(y);return}
 if(Math.abs(y-sy)>vh*1.2){if(!fly){Say.stop();Phone.quiet()}fly=performance.now()} // the back button, Home and End count too
 if(fly){if(y!=flyY||Math.abs(y-sy)>2){flyY=y;fly=performance.now()}else if(performance.now()-fly>220)fly=0}
 const q=cl(sy/Y.dive),sea=sy>=Y.dive;X.q=q;X.sea=sea?1:0;
 // hero
 const hf=ss(.12,.62,sy/vh);$('hero').style.opacity=1-hf;$('hero').style.visibility=hf>.98?'hidden':'';
 // words in the tunnel
 for(const b of beats){const d=(q-b.q)/b.w,a=Math.abs(d),o=a<1.0&&!sea;b.e.style.visibility=o?'visible':'hidden';if(!o)continue;const f=Math.max(0,(a-.46)/.54),z=d<0?-2300*f**1.7:720*f**1.5;b.e.style.transform=`translate3d(0,${d<0?f*-40:0}px,${z}px) rotateZ(${d*-3}deg)`;b.e.style.opacity=1-ss(.62,1,a);if(b.l)b.e.style.setProperty('--e',(f**1.5).toFixed(4))}
 {let n=-1;if(!sea)beats.forEach((b,i)=>{const d=(q-b.q)/b.w;if(d>-.62&&d<.55)n=i});if(!flying())Say.at(n,sea?1:q)}
 // the sea takes its orders from where you are
 let A=K[0],C=K[1];for(let i=0;i<K.length-1&&sy>=K[i].y;i++){A=K[i];C=K[i+1]}const m=ss(0,1,cl((sy-A.y)/(C.y-A.y||1)));
 for(const n of['h','pitch','hz','spd','amp','day','roll'])X[n]=mix(A[n],C[n],m);X.white=sea?mix(A.white,C.white,cl((sy-A.y)/(C.y-A.y||1))):ss(.945,.985,q);
 const p=(sy-Y.s)/Y.sh;if(!flying()){step(p<-.06?-1:p>1.06?4:Math.floor(cl(p,0,.999)*5),flew&&p>1.06);flew=false}else flew=true;
 storm+=((now<0?0:SKY[now])-storm)*(1-Math.exp(-dt*1.3));const w=ss(-.08,.02,p)*(1-ss(1,1.12,p));X.storm=w*storm;X.amp=mix(X.amp,.03+2.0*storm*storm+.35*storm,w);X.spd+=w*storm*8;X.wind=1+X.storm*4;
 X.calm=ss(Y.work+vh*.5,Y.end-vh*.1,sy);X.leave=ss(Y.work-vh*.1,Y.work+vh*.5,sy);
 // what the grains are
 let f=0;if(!sea)f=q>.10?2:0;else if(sy<Y.w0)f=3;else if(sy<Y.w1)f=4;else if(sy<Y.cloud)f=3;else if(sy<Y.work-vh*.5||sy>Y.work+vh*.52)f=7;else f=6;
 if(f==4&&!word){World.setText('Hush',9,'Georgia,serif');word=true}
 X.form=f;X.dusk=ss(Y.work+vh*.45,Y.end-vh*.18,sy);
 // blocks tilt up out of the water and go under again
 X.air=airs.map(o=>{const r=o.e.getBoundingClientRect(),y=o.t-sy+o.h/2,i=cl((o.t-sy-vh*.70)/(vh*.42)),l=cl((vh*.10-(o.t-sy+o.h))/(vh*.35));return{x:r.left+r.width/2,y:y+(o.z?vh*.05:0),w:o.w*(o.z?.70:1),h:o.h*(o.z?.42:1),c:o.c,a:(o.z?o.k*(.95+.05*Math.sin(performance.now()/1430)):o.k)*(1-ss(0,1,i))*(1-ss(0,1,l))}});
 for(const o of flies){const a=o.t-sy,b=a+o.h;if(a>vh*1.3||b<-vh*.5){continue}const i=cl((a-vh*.66)/(vh*.42)),l=cl((vh*.20-b)/(vh*.34));o.e.style.transform=i||l?`perspective(1100px) translate3d(0,${i*90}px,${-420*i*i-260*l}px) rotateX(${-46*i*i+34*l}deg)`:'';o.e.style.opacity=1-Math.max(ss(.45,1,i),ss(.3,1,l))}
 Snd.set(cl(World.speed/7+X.storm*.5),X.calm,Phone.talking||Say.talking);
 if(y<1&&sy<1){const s=innerWidth+'x'+innerHeight;if(s!=seen){seen=s;settle=Math.max(settle,3)}if(settle<=0){World.rest();return}if(--settle==0){World.keep();$('world').classList.remove('wait')}}else{settle=Math.max(settle,2);$('world').classList.remove('wait')}
 Cloud.frame(t);World.frame($('world').classList.contains('wait')?.033:dt)
}
// Less motion: the same shell, sea and sky as pictures that change with where you are. Nothing moves by itself.
function quiet(y){sy=y;X.vel=0;const key=[y|0,innerWidth,innerHeight].join();
 const p=(y-Y.s)/Y.sh;step(p<-.06?-1:p>1.06?4:Math.floor(cl(p,0,.999)*5));
 const open=y<vh*.6;$('world').classList.toggle('fade',y>vh*.35&&y<vh*.85);
 if(settle>0&&open){X.q=0;X.sea=0;X.form=0;World.frame(.033);if(--settle==0){World.keep();$('world').classList.remove('wait');drawn=''}return}
 if(key==drawn)return;drawn=key;$('world').classList.remove('wait');
 if(open){X.q=0;X.sea=0;X.white=0;X.form=0;X.leave=0;World.frame(.0001);return}
 let A=K[2],C=K[3];for(let i=2;i<K.length-1&&y>=K[i].y;i++){A=K[i];C=K[i+1]}const m=ss(0,1,cl((y-A.y)/(C.y-A.y||1)));
 X.sea=1;X.q=1;X.h=1.6;X.pitch=0;X.hz=.5;X.roll=0;X.white=0;X.storm=0;X.spd=0;X.amp=.2;X.wind=0;X.calm=1;X.leave=0;X.air=[];X.day=mix(A.day,C.day,m);X.dusk=ss(Y.end-vh*.95,Y.end-vh*.25,y);X.hz=mix(innerWidth>820&&y>Y.film&&y<Y.work?mix(A.hz,C.hz,m):.5,Y.hz,X.dusk);X.h=mix(1.6,1.5,X.dusk);X.amp=mix(.2,.05,X.dusk);World.calm();World.frame(.0001)}
function mode(on){const flat=B.classList.contains('flat');live=on&&!flat;B.classList.toggle('still',!live);$('stl').textContent=live?'Less motion':'Show it moving';$('stl').hidden=flat;if(!live){$('hero').style.opacity=1;$('hero').style.visibility='';beats.forEach(b=>b.e.removeAttribute('style'));flies.forEach(o=>o.e.removeAttribute('style'));$('dock').classList.remove('tuck')}layout();drawn='';last=0;sy=scrollY;settle=Math.max(settle,2)}
// The top links stop where the scene is composed: Rick in the middle of the screen, the app settled in place.
const stop=id=>{const e=$(id);if(id!=='rick')return top(e);const b=e.querySelector('.in'),h=b.offsetHeight;return top(b)-(h<vh*.96?(vh-h)/2:vh*.04)};
const go=(id,b)=>{const e=$(id);scrollTo({top:Math.max(0,stop(id)),behavior:b});e.tabIndex=-1;e.style.outline='none';e.focus({preventScroll:true})};
document.querySelectorAll('nav a[href="#rick"],nav a[href="#session"]').forEach(l=>l.addEventListener('click',v=>{if(v.metaKey||v.ctrlKey||v.shiftKey)return;v.preventDefault();const id=l.hash.slice(1);history.pushState(null,'','#'+id);go(id,!live||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth')}));
if(location.hash==='#rick')addEventListener('load',()=>setTimeout(()=>go('rick','instant'),60));
function motion(on){const m=document.elementsFromPoint(innerWidth/2,vh/2).map(e=>e.closest('section,header')).find(Boolean);if(live)sound(false);mode(on);if(m)scrollTo({top:m.id=='rick'?stop('rick'):top(m),behavior:'instant'});sy=scrollY}
$('stl').onclick=()=>motion(!live);
reduce.addEventListener('change',()=>motion(!reduce.matches));
function flat(){B.classList.add('flat');motion(false);
 const move=()=>{dock(scrollY);const p=(scrollY-Y.s)/Y.sh;step(p<-.06?-1:Math.floor(cl(p,0,.999)*5))};move();addEventListener('scroll',move,{passive:true})}
new ResizeObserver(layout).observe(B);addEventListener('resize',layout);document.fonts?.ready.then(layout);
addEventListener('visibilitychange',()=>{last=0});
if(World){$('world').addEventListener('webglcontextlost',flat,{once:true});mode(!reduce.matches);requestAnimationFrame(frame)}else flat()
}
