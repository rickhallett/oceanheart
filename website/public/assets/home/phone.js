// The phone is the app's own Live screen with "Show words in Live" on, drawn from the same numbers as the app.
// Hush speaks in Rick's voice (voice.js). Nothing is recorded or sent.
{
const $=i=>document.getElementById(i),TIDE='154,146,244',EMBER='247,207,173',MIST='171,169,210',TAU=Math.PI*2;
const T=[['Help me say sorry for Saturday.','How about this? “I’m sorry about Saturday. I was out of order and I’d like to talk.”','open',5.3],
['Can you make it a bit warmer?','“Hey you. I’m so sorry about Saturday. I miss you. Around this week?”','w0',5.2],
['Shorter than that.','“Sorry about Sat x”','s1',1.5],
['Less direct.','“Hey, how’s things?”','l2',1.4],
['','Are we still working on the wording? Or am I helping you put off sending it?','ask',4.2]];
const s={live:true,ready:true,speaking:false,turns:[]};let at=-1,loud=false,run=0,you=false,bars=[],barAt=0,ctx,node,src,wave8=new Float32Array(1024),clips={},fake=false;
const blank=()=>{bars=Array.from({length:76},()=>[0,0])};blank();
const wait=ms=>new Promise(r=>setTimeout(r,ms));

function render(){
 $('p-new').hidden=s.live;$('p-mic').toggleAttribute('hidden',!s.live);$('p-new').toggleAttribute('hidden',s.live);$('p-pill').hidden=s.live;$('p-stop').textContent=s.live?'Stop':'Start';
 const st=$('p-status');st.textContent=!s.live?'':!s.ready?'Connecting…':s.speaking?'Hush speaking':'Listening';st.style.color=!s.ready?'#aba9d2':s.speaking?'#f7cfad':'#9a92f4';
 $('p-turns').replaceChildren(...s.turns.map(([w,t])=>{const d=document.createElement('div');d.className=w;d.textContent=t;return d}));$('p-talk').scrollTop=1e6}


// ---- voice
// An iPhone's silent switch mutes sound made in the page unless the page says it is playing something on purpose.
// It also pauses that sound for a call, a locked screen or another app, so wake it on return or the next touch.
const Ear=window.Ear=(()=>{const on=new Set(),all=[];const wake=()=>{if(on.size&&!document.hidden)for(const c of all)if(c.state!='running')c.resume().catch(()=>{})};
 for(const e of['visibilitychange','touchend','click'])document.addEventListener(e,wake,{passive:true});addEventListener('pageshow',wake);
 return{add(c){all.push(c);return c},want(who,v){on[v?'add':'delete'](who);try{if(navigator.audioSession)navigator.audioSession.type=on.size?'playback':'auto'}catch(e){}}}})();
async function sound(){if(!ctx)try{ctx=Ear.add(new(window.AudioContext||webkitAudioContext)());node=ctx.createAnalyser();node.fftSize=1024;node.connect(ctx.destination)}catch(e){return}
 ctx.resume();await Promise.all(Object.entries(VOICE).map(async([n,b])=>{if(clips[n])return;try{const a=Uint8Array.from(atob(b),c=>c.charCodeAt(0));clips[n]=await new Promise((y,x)=>{const p=ctx.decodeAudioData(a.buffer,y,x);p&&p.catch&&p.catch(()=>{})})}catch(e){}}))}
const hush=()=>{if(src){try{src.stop()}catch(e){}src=null}};
function speak(n,secs){return new Promise(r=>{const b=loud&&clips[n];fake=!b||ctx.state!='running';if(!fake){src=ctx.createBufferSource();src.buffer=b;src.connect(node);src.start()}setTimeout(r,(b?b.duration:secs)*1000+120)})}
function level(){if(fake)return pretend(performance.now()/1000);if(!src)return 0;node.getFloatTimeDomainData(wave8);let p=0;for(const x of wave8)p+=x*x;return Math.min(1,Math.sqrt(Math.max(0,(Math.sqrt(p/1024)-.004)*2.7)))}
function pretend(t){const n=Math.floor(t*4.6),u=t*4.6-n,h=Math.abs(Math.sin(n*12.9898)*43758.5453)%1,w=h<.13?.04:Math.pow(Math.sin(Math.PI*Math.pow(u,.7)),.8)*(.42+.58*h)+.05;return Math.min(1,w*(.72+.28*Math.abs(Math.sin(t*71)*Math.cos(t*37.7)))*.92)}

// ---- the conversation, one step at a time. A new step interrupts, as talking does in the app.
const upto=(i,half)=>{const o=[];T.slice(0,i+1).forEach(([a,b],j)=>{if(a)o.push(['you',a]);if(j<i||!half)a?o.push(['hush',b]):o.at(-1)[1]+='\n\n'+b});return o};
function halt(){run++;hush();fake=false;you=false;s.speaking=false;return run}
async function say(i,me){s.speaking=true;render();await speak(T[i][2],T[i][3]);if(me!=run)return;s.speaking=false;src=null;fake=false;render()}
async function step(i,mute){if(i==at)return;const on=i==at+1;at=i;const me=halt();if(i<0){s.turns=[];render();return}
 if(!s.live||mute){s.turns=upto(i);render();return}
 if(!on){s.turns=upto(i);render();if(loud)say(i,me);return}
 s.turns=upto(i-1);render();if(T[i][0]){you=true;await wait(500);if(me!=run)return;you=false}s.turns=upto(i,true);render();await wait(T[i][0]?350:500);if(me!=run)return;s.turns=upto(i);say(i,me)}
async function voice(on){Ear.want('hush',on);const me=halt();loud=on;label();if(!on){render();return}s.live=true;s.ready=false;blank();render();await Promise.all([sound(),wait(900)]);if(me!=run)return;s.ready=true;barAt=performance.now();render();if(at>=0)say(at,me)}
function label(){$('hear').textContent=loud?'Turn Hush’s voice off':'Hear Hush say it';$('hear').setAttribute('aria-pressed',loud)}
$('hear').onclick=()=>voice(!loud);
$('p-stop').onclick=()=>{if(s.live&&loud){halt();loud=false;Ear.want('hush',false);s.live=s.ready=false;label();render()}else voice(true)};
window.Phone={step,voice,sound,clip:n=>clips[n],get ctx(){return ctx},quiet(){if(src||s.speaking)halt(),render()},get talking(){return loud&&s.speaking}};
addEventListener('visibilitychange',()=>{if(document.hidden)Phone.quiet()});

// ---- drawing, from the app's Live screen
function fit(c){const d=Math.min(3,(devicePixelRatio||1)),w=c.offsetWidth,h=c.offsetHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return[g,w,h]}
function radial(g,x,y,r,stops,W,H){const f=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([p,c])=>f.addColorStop(p,c));g.fillStyle=f;g.fillRect(-24,-24,W+48,H+48)}
function currents(g,W,H,time){radial(g,0,H*.04,520,[[0,'#28266a'],[1,'rgba(40,38,106,0)']],W,H);const h=260,t=time*.32,c=h*.45,q=Math.sin(t)*h*.048,a0=.44;g.save();g.translate(0,-70);g.globalAlpha=a0;
 radial(g,W*.21,c+q,Math.min(W*.72,h*.39),[[0,`rgba(${TIDE},.16)`],[1,`rgba(${TIDE},0)`]],W,h);const f=g.createLinearGradient(0,0,W,0);[[0,TIDE,.15],[1/3,TIDE,1],[2/3,EMBER,1],[1,TIDE,.4]].forEach(([p,x,a])=>f.addColorStop(p,`rgba(${x},${a})`));g.strokeStyle=f;
 for(let i=0;i<=42;i++){const u=i/42;g.beginPath();g.moveTo(-18,c+h*(-.17+.29*u)+q);g.bezierCurveTo(W*.18,c+h*(-.31+u*.39)+q,W*.37,c+h*(.23-u*.14)-q,W*.55,c+h*(.08-.055*u)+q*.3);g.bezierCurveTo(W*.75,c-h*(.06+u*.04)+q,W*.79,c-h*(.29-.44*u)+q,W+18,c+h*(.03+.23*u));g.globalAlpha=a0*(i?.035+.30*(1-u)**3:.94);g.lineWidth=i?.6:1.1;g.stroke()}g.restore()}
function blob(g,r,phase,e){g.beginPath();for(let i=0;i<100;i++){const a=i*Math.PI/50,q=r*(1+e*(.64*Math.sin(a*3+phase)+.36*Math.cos(a*5-phase*1.3)));g.lineTo(q*Math.cos(a),q*Math.sin(a))}g.closePath()}
let grow=1;
function button(g,time,level,moving){
 const waiting=s.live&&!s.ready,col=s.speaking?EMBER:TIDE,e=s.ready&&moving?.053+.086*level:0,ph=time*2.6,aim=waiting?.83:s.ready?1.04+level*.04:.99+.012*Math.cos(time*1.4);grow+=(aim-grow)*(moving?.18:1);g.save();g.scale(grow,grow);
 if(s.ready){g.save();g.scale(1.08+level*.05,1.08+level*.05);blob(g,48,ph-.9,e*1.3);g.strokeStyle=`rgba(${col},${.28+.35*level})`;g.lineWidth=1.2;g.stroke();g.restore()}
 g.shadowColor=`rgba(${col},${(s.ready?.32:.14)+level*.17+.25})`;g.shadowBlur=(12+level*9)*2.4;blob(g,48,ph,e);let f=g.createRadialGradient(-48,-48,2,-48,-48,118);f.addColorStop(0,'#302d78');f.addColorStop(1,'#0c0b1f');g.fillStyle=f;g.fill();g.shadowBlur=0;g.shadowColor='transparent';
 g.save();g.clip();g.translate(-48,-48);const w=96,p=time*.9;radial(g,w*(.5+.2*Math.sin(p)),w*.9,w*.62,[[0,`rgba(${col},${.22+level*.35})`],[1,`rgba(${col},0)`]],w,w);
 f=g.createLinearGradient(0,0,w,0);[[0,TIDE,.1],[1/3,TIDE,1],[2/3,EMBER,1],[1,TIDE,.32]].forEach(([q,x,a])=>f.addColorStop(q,`rgba(${x},${a})`));g.strokeStyle=f;
 for(let i=0;i<=24;i++){const u=i/24,c=(.025+level*.055)*Math.sin(p+u);g.beginPath();g.moveTo(-3,w*(.62+u*.22));g.bezierCurveTo(w*.19,w*(.49+u*.44+c),w*.29,w*(.92-u*.18),w*.55,w*(.76+c-u*.05));g.bezierCurveTo(w*.72,w*(.66+c),w*.85,w*(.56+u*.32-c),w+3,w*(.72-.23*u));g.globalAlpha=i?.05+.17*(1-u)**2:.9;g.lineWidth=i?.65:1.1;g.stroke()}g.restore();
 blob(g,48,ph,e);f=g.createConicGradient(time*.32,0,0);[[0,TIDE,.2],[.2,TIDE,1],[.4,EMBER,1],[.6,TIDE,.15],[.8,TIDE,.7],[1,TIDE,.2]].forEach(([q,x,a])=>f.addColorStop(q,`rgba(${x},${a})`));g.strokeStyle=f;g.lineWidth=s.ready?1.85+level:1.15;g.globalAlpha=waiting?.4:1;g.stroke();g.globalAlpha=1;
 if(waiting){const a=4.3*time;f=g.createConicGradient(a,0,0);f.addColorStop(0,`rgba(${TIDE},0)`);f.addColorStop(.14,`rgb(${TIDE})`);f.addColorStop(.29,`rgb(${EMBER})`);f.addColorStop(.3,`rgba(${EMBER},0)`);g.strokeStyle=f;g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.arc(0,0,48,a+.05,a+1.82);g.stroke()}g.restore()}
function wave(g,W){const w=Math.min(338,W-44),h=48,step=w/76,bw=Math.min(step*.6,3.2);bars.forEach(([m,o],i)=>{const x=(i+.5)*step,l=Math.max(m,o),H=2.5+l*(h-2.5),n=x/w,fade=Math.min(1,n*3,(1-n)*3);g.globalAlpha=Math.max(0,fade)*(.4+.6*Math.min(1,x/(w*.48)))*(l?1:.45);g.fillStyle=`rgb(${l?m>=o?TIDE:EMBER:MIST})`;g.beginPath();g.roundRect(x-w/2-bw/2,-H/2,bw,H,bw/2);g.fill()});g.globalAlpha=1}
let seen=false;
function frame(now){if(!seen)return;const moving=!document.body.classList.contains('still'),time=moving?now/1000:1;
 if(s.ready){if(now-barAt>2000)barAt=now-25;while(barAt+25<=now){barAt+=25;bars.shift();bars.push([you?pretend(barAt/1000):0,s.speaking?level():0])}}
 let[g,W,H]=fit($('p-sky'));currents(g,W,H,time);[g,W,H]=fit($('p-live'));g.translate(W/2,H/2);const l=s.ready?Math.max(...bars.slice(-7).flat()):0;if(s.ready&&moving)wave(g,W);button(g,time,moving?l:0,moving);requestAnimationFrame(frame)}
new IntersectionObserver(e=>{const v=e[0].isIntersecting;if(v&&!seen){seen=true;requestAnimationFrame(frame)}seen=v}).observe($('phone'));
const size=()=>{const e=$('slot');$('phone').style.zoom=Math.max(.3,Math.min(.92,(e.clientWidth-24)/402,(e.clientHeight-24)/874))};new ResizeObserver(size).observe($('slot'));size();
label();render();
}
