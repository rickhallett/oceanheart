// One world behind the whole page: a shell, the sea inside it, and the grains that move between them.
// Nothing here talks to a server.
const World=(()=>{
const cv=document.getElementById('world'),phone=Math.min(innerWidth,innerHeight)<620;
let gl;try{gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){}
if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))return null;

// ---------- small maths
const V=(a,b,f)=>a.map((x,i)=>f(x,b[i])),add=(a,b)=>V(a,b,(x,y)=>x+y),sub=(a,b)=>V(a,b,(x,y)=>x-y),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 len=a=>Math.hypot(...a),nor=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,k)=>a+(b-a)*k,mixv=(a,b,k)=>V(a,b,(x,y)=>mix(x,y,k)),
 cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};

// ---------- programs
function prog(vs,fs,tf){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 if(tf)gl.transformFeedbackVaryings(p,tf,gl.SEPARATE_ATTRIBS);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=[gl.getUniformLocation(p,a.name),a.type]}
 return{p,set(o){gl.useProgram(p);let unit=0;for(const k in u){const[l,t]=u[k],v=o[k];if(t==gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(l,unit++);continue}if(v===undefined)continue;
  t==gl.FLOAT?gl.uniform1f(l,v):t==gl.INT?gl.uniform1i(l,v):t==gl.FLOAT_VEC2?gl.uniform2fv(l,v):t==gl.FLOAT_VEC3?gl.uniform3fv(l,v):t==gl.FLOAT_VEC4?gl.uniform4fv(l,v):t==gl.INT_VEC2?gl.uniform2iv(l,v):t==gl.FLOAT_MAT4&&gl.uniformMatrix4fv(l,false,v)}}}}
let P;try{P={sim:prog(SIM,SIMF,['oP','oV']),grain:prog(GRAIN,GRAINF),shell:prog(SHELL,SHELLF),pearl:prog(PEARL,PEARLF),night:prog(QUAD,NIGHT),sea:prog(QUAD,SEA),air:prog(QUAD,AIR),boat:prog(BOAT,BOATF),copy:prog(QUAD,COPY),bright:prog(QUAD,BRIGHT),blur:prog(QUAD,BLUR),post:prog(QUAD,POST)}}catch(e){console.error(e);return null}

const texF=(w,h,d)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,d);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};

// ---------- a shell drawn from the logo, in two poses. At rest it is a slender flat spiral, close round the pearl and opening evenly.
// Once you scroll, its outer end lifts, opens and turns to face you, and that is the way in.
const rest=[],bent=[];{const D=Math.PI/180,A0=60*D,A1=500*D,R0=.95,R1=3.0,B=Math.log(R1/R0)/(A1-A0),n=3000,m=1500,Lb=6.2,ds=Lb/m,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},wide=k=>.17+.43*k**1.1,sp=a=>{const q=R0*Math.exp(B*(a-A0));return[Math.cos(a)*q,Math.sin(a)*q]};
 const k0=.24,S=k0*(A1-A0),a0=A0+S,q0=R0*Math.exp(B*S); // opened up, the inner end turns to run straight into the pearl
 for(let i=0;i<=n;i++){const k=i/n,c=sp(A0+(A1-A0)*k),u=k/k0,ia=a0-S*.5*(1-u*u),iq=.64+(q0-.64)*(1-(1-u)**2),b=u<1?[Math.cos(ia)*iq,Math.sin(ia)*iq]:c;bent.push([...b,u<1?mix(.12,-.35*k0*k0,sm(0,1,u)):-.35*k*k,wide(k)]);rest.push([...c,0,(.09+.25*sm(0,.95,k))*(.12+.88*sm(0,.16,k))])}
 let p=bent.at(-1).slice(0,3),h=A1+Math.PI/2-Math.atan(B),up=0,a=A1;
 for(let i=1;i<=m;i++){const k=i/m,e=k*k*(3-2*k);up=82*D*Math.min(1,e*1.12);h+=ds/3.3*(1-.75*k);p=[p[0]+Math.cos(h)*Math.cos(up)*ds,p[1]+Math.sin(h)*Math.cos(up)*ds,p[2]+Math.sin(up)*ds];bent.push([...p,wide(1)+.30*k**3]);
  a+=ds/(R0*Math.exp(B*(a-A0)))*.92;rest.push([...sp(a),0,.34*(1-sm(.05,1,k))+.012])}
 bent.reverse();rest.reverse()}
const L=[0];for(let i=1;i<bent.length;i++)L.push(L[i-1]+len(sub(bent[i].slice(0,3),bent[i-1].slice(0,3))));
const LEN=L.at(-1),NC=1024,C=[],CR=[];for(let i=0,j=0;i<NC;i++){const d=i/(NC-1)*LEN;while(j<bent.length-2&&L[j+1]<d)j++;const k=cl((d-L[j])/(L[j+1]-L[j]));C.push(mixv(bent[j],bent[j+1],k));CR.push(mixv(rest[j],rest[j+1],k))}
const tans=c=>c.map((_,i)=>nor(sub(c[Math.min(NC-1,i+4)].slice(0,3),c[Math.max(0,i-4)].slice(0,3)))),Tn=tans(C),TR=tans(CR);
const pearl=[0,0,.12],cdat=new Float32Array(NC*16);[C,Tn,CR,TR].forEach((a,j)=>a.forEach((c,i)=>cdat.set(c.length>3?c:[...c,0],(j*NC+i)*4)));
const tCurve=texF(NC,4,cdat);
const at=s=>{const x=cl(s)*(NC-1),i=Math.min(NC-2,Math.floor(x));return mixv(C[i],C[i+1],x-i)},tan=s=>Tn[Math.round(cl(s)*(NC-1))];

// ---------- tube mesh, with rounded lips so the front view stays the logo
const RN=phone?460:760,SN=phone?40:64,vb=new Float32Array((RN+1)*(SN+1)*17),ib=new Uint32Array(RN*SN*6);
for(let i=0,o=0;i<=RN;i++){const s=i/RN,ix=Math.round(s*(NC-1)),d1=(1-s)*LEN,ring=(c,T)=>{const N=nor(cross([0,0,1],T)),B=cross(T,N),r=c[3]*(d1<c[3]*.8?.25+.75*Math.sqrt(1-(1-d1/(c[3]*.8))**2):1);return a=>{const n=add(mul(N,Math.cos(a)),mul(B,Math.sin(a)));return[add(c.slice(0,3),mul(n,r)),n]}},A=ring(at(s),Tn[ix]),R=ring(mixv(CR[Math.floor(s*(NC-1))],CR[Math.min(NC-1,Math.floor(s*(NC-1))+1)],s*(NC-1)%1),TR[ix]);
 for(let j=0;j<=SN;j++,o+=17){const a=j/SN*6.28318,p=A(a),q=R(a);vb.set([...p[0],...p[1],...Tn[ix],s,a,...q[0],...q[1]],o)}}
for(let i=0,o=0;i<RN;i++)for(let j=0;j<SN;j++,o+=6){const a=i*(SN+1)+j,b=a+SN+1;ib.set([a,b,a+1,a+1,b,b+1],o)}
const buf=(t,d,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
const vaoS=gl.createVertexArray();gl.bindVertexArray(vaoS);buf(gl.ARRAY_BUFFER,vb);[[3,0],[3,12],[3,24],[2,36],[3,44],[3,56]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,68,o)});buf(gl.ELEMENT_ARRAY_BUFFER,ib);
const vao0=gl.createVertexArray();
// ---------- a folded paper boat: hull, then sail
const vaoB=gl.createVertexArray(),nB=(()=>{const A=[-1,.62,0],B=[1,.62,0],a=[-.46,-.10,0],b=[.46,-.10,0],P=[0,1.06,0],l=[-.52,.20,0],r=[.52,.20,0],d=[];
 for(const z of[1,-1]){const S=[0,.17,.34*z],F=[0,.13,.22*z];for(const t of[[A,a,S],[a,b,S],[b,B,S],[P,l,F],[P,F,r]]){const n=nor(cross(sub(t[1],t[0]),sub(t[2],t[0])));t.forEach((p,i)=>d.push(...p,...n,+(i==0),+(i==1),+(i==2)))}}
 gl.bindVertexArray(vaoB);buf(gl.ARRAY_BUFFER,new Float32Array(d));for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}gl.bindVertexArray(null);return d.length/9})();

// ---------- grains
const DW=phone?256:512,DH=phone?200:256,N=DW*DH,seed=new Float32Array(N*4),pos=new Float32Array(N*4);for(let i=0;i<N*4;i++)seed[i]=Math.random();
for(let i=0;i<N;i++){const a=Math.random()*6.283,z=Math.random()*2-1,r=11+Math.random()*16,q=Math.sqrt(1-z*z);pos.set([Math.cos(a)*q*r,Math.sin(a)*q*r,z*r,1],i*4)}
const bS=buf(gl.ARRAY_BUFFER,seed),st=[0,1].map(()=>({p:buf(gl.ARRAY_BUFFER,pos,gl.DYNAMIC_COPY),v:buf(gl.ARRAY_BUFFER,new Float32Array(N*4),gl.DYNAMIC_COPY)}));
for(const s of st){for(const[k,d]of[['sim',0],['draw',1]]){s[k]=gl.createVertexArray();gl.bindVertexArray(s[k]);[s.p,s.v,bS].forEach((b,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(i,d)})}
 s.tf=gl.createTransformFeedback();gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,s.tf);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,s.p);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,1,s.v)}
gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
let cur=0;const zero=()=>new Float32Array(N*4),tText=texF(DW,DH,zero()),tFace=texF(DW,DH,zero()),tFaceN=texF(DW,DH,zero());
const up=(t,d)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,DW,DH,gl.RGBA,gl.FLOAT,d)};

// Any words become targets for every grain. Units: 1 is the height of the whole block.
let textW=1;
function setText(s,aspect,font='"Instrument Serif",Georgia,serif'){
 const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),F=150,f=`${F}px ${font}`;x.font=f;
 let best=null;const w=s.split(/\s+/);for(let n=1;n<=Math.min(6,w.length);n++){const tot=x.measureText(s).width/n;const ls=[''];for(const q of w){const t=(ls.at(-1)+' '+q).trim();if(ls.length<n&&ls.at(-1)&&x.measureText(t).width>tot*1.08)ls.push(q);else ls[ls.length-1]=t}
  const W=Math.max(...ls.map(l=>x.measureText(l).width)),H=ls.length*F*.98,k=Math.min(aspect/W,1/H);if(!best||k>best.k)best={ls,W,H,k}}
 c.width=Math.ceil(best.W)+20;c.height=Math.ceil(best.H)+50;x.font=f;x.textAlign='center';x.fillStyle='#fff';best.ls.forEach((l,i)=>x.fillText(l,c.width/2,F*.86+i*F*.98));
 const D=x.getImageData(0,0,c.width,c.height).data,px=[];for(let i=3,k=0;i<D.length;i+=4,k++)if(D[i]>120)px.push(k);if(!px.length)return 0;
 const d=zero();for(let i=0;i<N;i++){const k=px[Math.random()*px.length|0];d[i*4]=(k%c.width+Math.random()-c.width/2)/c.height;d[i*4+1]=.5-((k/c.width|0)+Math.random())/c.height}
 up(tText,d);textW=c.width/c.height;return textW}

// Rick's portrait, one grain for about every pixel, lifted a little by its light.
let faceOK=false;
function setFace(img,deep){const w=phone?300:440,h=Math.round(w*1182/1080),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});c.width=w;c.height=h;x.drawImage(img,0,0,w,h);const D=x.getImageData(0,0,w,h).data;
 const bg=new Uint8Array(w*h),q=[],ok=k=>{const r=D[k*4],g=D[k*4+1],b=D[k*4+2];return Math.min(r,g,b)>118&&Math.max(r,g,b)-Math.min(r,g,b)<46};
 for(let i=0;i<w;i++)q.push(i);for(let j=0;j<h;j++)q.push(j*w,j*w+w-1);while(q.length){const k=q.pop();if(bg[k]||!ok(k))continue;bg[k]=1;const i=k%w;if(i)q.push(k-1);if(i<w-1)q.push(k+1);if(k>=w)q.push(k-w);if(k<w*h-w)q.push(k+w)}
 // The depth picture says how far each point stands forward. Steep places get more grains, and a darker back closes the head.
 x.drawImage(deep,0,0,w,h);const E=x.getImageData(0,0,w,h).data,Z=420/1182*h/255,z=k=>E[k*4]*Z,cum=new Float32Array(w*h),nx=new Float32Array(w*h),ny=new Float32Array(w*h),nz=new Float32Array(w*h);let sum=0;
 for(let k=0;k<w*h;k++){const o=k*4,X=k%w/w,a=Math.min(D[o],D[o+1],D[o+2]),b=Math.max(D[o],D[o+1],D[o+2]);if(E[o]<4||(k>w*h*.7&&(X>.9||X<.12)&&a>95&&b-a<60))bg[k]=1}
 for(let k=0;k<w*h;k++){const X=k%w,Y=k/w|0;if(!bg[k]&&X>1&&Y>1&&X<w-2&&Y<h-2){const gx=(z(k+2)-z(k-2))/4,gy=(z(k+2*w)-z(k-2*w))/4,l=Math.hypot(gx,gy,1);nx[k]=-gx/l;ny[k]=gy/l;nz[k]=1/l}else nz[k]=1;if(!bg[k])sum+=Math.min(1/nz[k],3);cum[k]=sum}
 const d=zero(),m=zero();for(let i=0;i<N;i++){const v=(i*.61803398875%1)*sum;let a=0,b=w*h-1;while(a<b){const c=a+b>>1;cum[c]<v?a=c+1:b=c}const k=a,o=k*4,X=k%w,Y=k/w|0,e=Y>h*.9?(Y-h*.9)/(h*.1):0,back=i%9==0&&Y<h*.72,f=back?.42:1;
  d[i*4]=(X+Math.random()-w/2)/h;d[i*4+1]=.5-(Y+Math.random())/h-e*e*Math.random()*.12;d[i*4+2]=(back?z(k)*.55:-z(k))/h+e*(Math.random()-.5)*.1;
  d[i*4+3]=back?46+34*256+28*65536:D[o]+D[o+1]*256+D[o+2]*65536;m.set([nx[k],ny[k],back?-nz[k]:nz[k],back?1.6:1.12],i*4)}
 up(tFaceN,m);
 up(tFace,d);faceOK=N;}

// ---------- frame buffers
let W=0,H=0,scale=1,F={};
function target(w,h,depth){w=Math.max(2,w|0);h=Math.max(2,h|0);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function kill(o){if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);(o.r||[]).forEach(r=>gl.deleteRenderbuffer(r))}
function resize(){const vw=innerWidth,vh=cv.clientHeight||innerHeight,d=Math.min(devicePixelRatio||1,2),cap=phone?1.25e6:3e6;let k=d*Math.min(1,Math.sqrt(cap/(vw*vh*d*d)))*scale;const w=Math.round(vw*k),h=Math.round(vh*k);if(w==W&&h==H)return;W=cv.width=w;H=cv.height=h;
 Object.values(F).forEach(kill);F={a:target(W,H),sea:target(W*(phone?.6:.66),H*(phone?.6:.66)),b1:target(W/4,H/4),b2:target(W/4,H/4),c1:target(W/10,H/10),c2:target(W/10,H/10),d1:target(W/26,H/26),d2:target(W/26,H/26)};
 const f=gl.createFramebuffer(),n=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)?.[0]||0),r=[gl.RGBA16F,gl.DEPTH_COMPONENT24].map((m,i)=>{const b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,m,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,i?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,b);return b});F.ms={f,r,w:W,h:H,t:null}}
const tri=()=>{gl.bindVertexArray(vao0);gl.drawArrays(gl.TRIANGLES,0,3)};
const to=o=>{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null);gl.viewport(0,0,o?o.w:W,o?o.h:H)};

// ---------- camera
const Q0=.2,Q1=.80,sOf=q=>(q-Q0)/(Q1-Q0);
// One unbroken line from the resting view to the pearl. It meets the open end already facing the right way, at the speed it will keep inside.
const M0=C[0].slice(0,3),T0=Tn[0],K1=Q0*LEN/(Q1-Q0);let home=[0,0,17];
function path(q){if(q<Q0){const t=cl(q/Q0),a=t*t*t,b=t*t,k0=(home[2]-M0[2])*.75;return[0,1,2].map(i=>(2*a-3*b+1)*home[i]+(i==2?-k0:0)*(a-2*b+t)+(3*b-2*a)*M0[i]+(a-b)*K1*T0[i])}
 const s=sOf(q);if(s<1)return at(s).slice(0,3);const e=at(1).slice(0,3);return add(e,mul(Tn[NC-1],(q-Q1)*LEN/(Q1-Q0)))}
// Out of the tunnel the pearl has become a small sun, standing off ahead so there is room to come up to it.
const sunR=1.55,sunP=add(C[NC-1].slice(0,3),mul(Tn[NC-1],(1-Q1)*LEN/(Q1-Q0)+1.9));
// "Up" is carried along the tube without twisting, so nothing flips on the way in.
const Up=[];{let u=[0,1,0];for(let i=0;i<NC;i++){u=nor(sub(u,mul(Tn[i],dot(u,Tn[i]))));Up.push(u)}}
function basis(f,u,roll){f=nor(f);let r=nor(cross(f,u));u=cross(r,f);if(roll){const c=Math.cos(roll),s=Math.sin(roll);[r,u]=[add(mul(r,c),mul(u,s)),add(mul(u,c),mul(r,-s))]}return{f,r,u}}
function matrix(c){const{p,f,r,u,tx,ty,sx,sy}=c,n=.02,far=600,a=1/tx,b=1/ty,z=-(far+n)/(far-n),w=-2*far*n/(far-n),R=[r,u,mul(f,-1)],t=R.map(v=>-dot(v,p)),m=new Float32Array(16);
 for(let i=0;i<3;i++){m[i*4]=a*R[0][i]+sx*R[2][i];m[i*4+1]=b*R[1][i]+sy*R[2][i];m[i*4+2]=z*R[2][i];m[i*4+3]=-R[2][i]}
 m[12]=a*t[0]+sx*t[2];m[13]=b*t[1]+sy*t[2];m[14]=z*t[2]+w;m[15]=-t[2];return m}

// ---------- the state the page writes to
const S={q:0,sea:0,h:9,pitch:0,hz:.5,spd:4,amp:.3,day:0,storm:0,white:0,roll:0,calm:0,form:0,text:null,fee:0,feeOn:0,leave:0,face:null,vel:0,still:false,wind:1,air:[],dusk:0};
let sunNow=[0,1,0],boat=null,T=0,formT=0,prevForm=7,form=7,travel=0,PV=null,mesh=1.02,bend=0,pulse=-1,shock=9,hot=0,kick=0,mark=0,markD=0,sink=0,px=0,py=0,sx_=0,sy_=0,pf=0,near=0,seen=-9,lp=[0,0],pmoved=0,camS=null,boot=9,speed=0,lastP=null,wasSea=false,yaw=0,WT=0,ride=0,tilt=0,frames=0,ema=16,cool=0,ups=0;
addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=1-e.clientY/innerHeight*2;seen=T;pmoved=Math.min(1.4,pmoved+Math.hypot(e.movementX||0,e.movementY||0)*.012)},{passive:true});
const setForm=f=>{if(f==form)return;prevForm=form;form=f;formT=0;if(f==0&&kept){copyAll(kept,st[cur]);prevForm=0;formT=9}};
// The settled opening is kept, so scrolling back up finds the same picture.
let kept=null;const copyAll=(a,b)=>{for(const k of['p','v']){gl.bindBuffer(gl.COPY_READ_BUFFER,a[k]);gl.bindBuffer(gl.COPY_WRITE_BUFFER,b[k]);gl.copyBufferSubData(gl.COPY_READ_BUFFER,gl.COPY_WRITE_BUFFER,0,0,N*16)}gl.bindBuffer(gl.COPY_READ_BUFFER,null);gl.bindBuffer(gl.COPY_WRITE_BUFFER,null)};
const keep=()=>{if(kept)return;kept={};for(const k of['p','v']){kept[k]=gl.createBuffer();gl.bindBuffer(gl.COPY_WRITE_BUFFER,kept[k]);gl.bufferData(gl.COPY_WRITE_BUFFER,N*16,gl.STATIC_COPY)}copyAll(st[cur],kept)};
const pulseGo=()=>{pulse=-.12};

// The same waves the picture is made of, so the camera can ride them.
function swell(x,z,n){let a=1,h=0,w=0,f=.36;z-=travel;for(let i=0;i<n;i++){const k=1.7+1.3*Math.sin(i*2.4),dx=Math.cos(k),dz=Math.sin(k),q=(dx*x+dz*z)*f+WT*Math.sqrt(f)*1.7,s=Math.exp(Math.sin(q)-1);h+=s*a;w+=a;const m=s*Math.cos(q)*a*.62/f*.55;x-=dx*m;z-=dz*m;f*=1.38;a*=.7}return(h/w-.42)*Math.max(S.amp,.004)*2.4}

function frame(dt){
 dt=Math.min(dt,.04);const sd=dt;T+=dt;boot+=dt;formT+=dt;shock+=dt;frames++;
 resize();const asp=W/H,narrow=innerWidth<=820&&asp<1.05;
 sx_+=(px-sx_)*(1-Math.exp(-dt*4));sy_+=(py-sy_)*(1-Math.exp(-dt*4));pmoved*=Math.exp(-dt*3.2);pf+=(cl(pmoved)*(1-S.calm)-pf)*(1-Math.exp(-dt*9));
 const sea=S.sea>0;near+=((T-seen<5&&T>.5&&seen>0?1:0)*(1-S.calm)-near)*(1-Math.exp(-dt*1.6));
 // camera
 let c,q=S.q,tube=0;
 if(!sea){
  const intro=1-(1-cl(boot/2.6))**4,far=narrow?mix(2.5,2.2,Math.min(1,Math.max(0,(innerHeight-740)/104))):1.30;home=[0,0,13*far*mix(.62,1,intro)];
  const p=path(q),s=sOf(q),f=nor(mixv([0,0,-1],nor(sub(path(q+mix(.045,.018,ss(.10,.24,q))),p)),ss(0,.07,q))),roll=Math.sin(Math.max(0,s)*11)*.16*ss(0,.25,s)*(1-ss(.85,1,s)),u=s<=0?[0,1,0]:Up[Math.round(cl(s)*(NC-1))];tube=cl(s,-.2,1.06);bend=ss(.004,.115,q);
  const v=lastP&&!wasSea?len(sub(p,lastP))/Math.max(dt,.004):0;lastP=p;speed+=(v-speed)*(1-Math.exp(-dt*6));
  const fov=mix(mix(33,66,ss(.03,.24,q)),104,cl(speed/7)*ss(.12,.24,q))*Math.PI/360,ty=Math.tan(fov),sh=1-ss(.0,.13,q);
  c={p,...basis(f,u,roll),ty,tx:ty*asp,sx:narrow?0:-.46*sh,sy:narrow?-mix(.56,.51,Math.min(1,Math.max(0,(innerHeight-740)/104)))*sh:.0};
 }else{
  yaw+=((sx_*.22*(1-S.calm))-yaw)*(1-Math.exp(-dt*2));const ty=Math.tan((mix(52,82,cl(Math.abs(S.vel)*.35+S.white*.6))*Math.PI)/360);
  const bob=Math.sin(T*.9)*.05*(1-S.calm)+Math.sin(T*.53)*.1*S.amp;
  WT+=dt*(1-S.calm*.6);const lift=swell(0,-1.2,6),lead=swell(0,-5,6);ride+=(Math.max(S.h+bob+lift*.55,lift+.75,lead*.7+.6)-ride)*(ride?1-Math.exp(-dt*5):1);tilt+=((lead-lift)*.05-tilt)*(1-Math.exp(-dt*3));
  c={p:[0,ride,0],...basis([Math.sin(yaw),Math.sin(S.pitch+tilt+sy_*.03*(1-S.calm)),-Math.cos(yaw)],[0,1,0],-yaw*1.1+S.roll),ty,tx:ty*asp,sx:0,sy:S.hz*2-1};
  speed+=(cl(Math.abs(S.vel)*2.2+S.spd*.03,0,8)-speed)*(1-Math.exp(-dt*5));lastP=null;
  travel+=dt*(S.spd+Math.abs(S.vel)*26*(1-S.calm));
 }
 if(sea!=wasSea){PV=null;wasSea=sea}
 const VP=matrix(c),pv=PV||VP;PV=VP;
 // what the grains are being
 setForm(S.form);
 mesh+=((form==1?-.05:boot>1.0?1.02:0)-mesh)*(1-Math.exp(-dt*(form==1?5:2.3)));if(q>.05)mesh=Math.max(mesh,1.02);
 if(pulse<1.3){const b=pulse;pulse+=dt*mix(.55,1.1,cl(pulse));if(b<1.02&&pulse>=1.02){shock=0;hot=1}}hot*=Math.exp(-dt*1.6);
 const fs=S.fee;sink+=(fs-sink)*(1-Math.exp(-dt*1.5));kick*=Math.exp(-dt*5);mark+=((form==4?cl(1.15-sink):0)-mark)*(1-Math.exp(-dt*3));if(markD>0)markD=markD>3?0:markD+dt;
 const mx=form==6?sx_:px,my=form==6?sy_:py,D=nor(add(c.f,add(mul(c.r,(mx+c.sx)*c.tx),mul(c.u,(my+c.sy)*c.ty))));let ax=c;
 let o=[0,0,0],k=1;const mid=d=>add(c.p,mul(add(c.f,add(mul(c.r,c.sx*c.tx),mul(c.u,c.sy*c.ty))),d));
 if(form==1){const d=10;o=mid(d);k=Math.min(1.72*c.tx*d/textW,1.25*c.ty*d)}
 if(form==4){k=Math.min(5.6,1.72*c.tx*12.5/textW);o=[0,k*.155+.06,-12.5]}
 if(form==5&&S.face){const d=9,b=S.face,X=(b.x/innerWidth)*2-1,Y=1-(b.y/innerHeight)*2;o=add(c.p,mul(add(c.f,add(mul(c.r,(X+c.sx)*c.tx),mul(c.u,(Y+c.sy)*c.ty))),d));k=b.h/innerHeight*2*c.ty*d;ax=basis(sub(o,c.p),[0,1,0],0)}
 const turn=Math.sin(T*.42)*.17-.07+sx_*.05;
 const gu={uT:T,uDt:sd,uFT:formT,uTravel:travel,uTube:tube,uBend:bend,uSink:sink,uKick:kick,uShock:shock,uPF:pf,uCount:N,uBirds:phone?26:46,uLeave:S.leave,uWind:S.wind,uForm:form,uPrev:prevForm,uDim:[DW,DH],uCam:c.p,uPD:D,uO:o,uR:ax.r,uU:ax.u,uF:ax.f,uScale:k,uTurn:[Math.sin(turn),Math.cos(turn)],uPersp:k/9,uNear:near,uBirdG:phone?1.45:1.1,uText:tText,uFace:tFace,uFaceN:tFaceN,uCurve:tCurve,uPearl:pearl,
  uVP:VP,uPVP:pv,uRes:[W,H],uGain:(phone?1.9:1.05)*(k/7),uDay:S.day,uAlpha:1,uHeat:cl(1-formT/2),uMirror:0};
 // physics
 if(form!=7||formT<3){const a=st[cur],b=st[1-cur];P.sim.set(gu);gl.bindVertexArray(a.sim);gl.enable(gl.RASTERIZER_DISCARD);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,b.tf);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,N);gl.endTransformFeedback();gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);gl.disable(gl.RASTERIZER_DISCARD);cur=1-cur}
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 if(sea){const s=mix(.13,-.12,ss(.02,.34,S.day))+(S.day>.34?ss(.34,1,S.day)*.52:0);to(F.sea);
  const du=S.dusk,wide=innerWidth>=1000,sp=Math.max(.30,Math.atan(c.tx));sunNow=nor(mixv([mix(narrow?.09+Math.max(0,asp-.46)*.62:.42,narrow?.05:.16,S.day),s,-1],[-Math.min(.60*Math.tan(sp),c.tx*.62),wide?.125:.085,-1],du));
  // the boat sails in from the right and settles beside the words
  boat=null;if(du>.02){const come=ss(.05,1,du),off=wide?.17:.060,z=S.h/(2*off*c.ty),px=wide?.67:.82,k=(wide?Math.min(216,innerWidth*.15):64)/innerWidth*z*c.tx,x=(px+(1-come)*.75+Math.sin(T*.13)*.018)*z*c.tx,h=swell(x,-z,8),hx=swell(x+k,-z,8),hz=swell(x,-z+k,8);
   const r0=-.14+Math.sin(T*.21)*.12,tx_=Math.atan((hx-h)/k)*.9+Math.sin(T*.83)*.035,u=nor([-Math.sin(tx_),1,Math.atan((h-hz)/k)*.8+Math.sin(T*.61)*.03]),f0=[Math.sin(r0),0,Math.cos(r0)],rt=nor(cross(u,f0)),fw=cross(rt,u);boat={uVP:VP,uPos:[x,h,-z],uRt:rt,uUp:u,uFw:fw,uS:k,uT:T,uSun:sunNow,uCam:c.p,uA:ss(.02,.12,du)}}
  P.sea.set({uCam:c.p,uR:c.r,uU:c.u,uF:c.f,uSun:sunNow,uDusk:du,uSpan:sp,uBoat:boat?[boat.uPos[0],boat.uPos[2],boat.uS,boat.uA]:[0,0,1,0],uTan:[c.tx,c.ty],uShift:[c.sx,c.sy],uT:WT,uTravel:travel,uAmp:Math.max(S.amp,.004),uDay:S.day,uStorm:S.storm,uMark:mark,uMarkD:markD,uQ:phone?0:1});tri()}
 to(F.ms);gl.clear(gl.DEPTH_BUFFER_BIT);
 if(sea){P.copy.set({uA:F.sea.t});tri()}
 else{P.night.set({uT:T,uAsp:asp,uDeep:ss(.12,.24,q),uPt:[0,0]});tri();
  gl.enable(gl.DEPTH_TEST);
  if(mesh>0){P.shell.set({uVP:VP,uCam:c.p,uPearl:pearl,uT:T,uMesh:mesh,uCut:q>.5?tube-.06:-1,uPulse:pulse>1.25?-9:pulse,uTube:tube,uBend:bend,uLen:LEN,uGlow:1+hot*3+.15*Math.sin(T*1.1)});gl.bindVertexArray(vaoS);gl.drawElements(gl.TRIANGLES,ib.length,gl.UNSIGNED_INT,0)}
  const sun=q>.5,R=sun?sunR*(1+.012*Math.sin(T*.9)):.62,at_=sun?sunP:pearl,hu={uVP:VP,uPearl:at_,uT:T,uHot:hot,uRad:R,uFade:cl(mesh),uLife:sun?1:0,uNear_:ss(.86,.985,q),uR:c.r,uU:c.u};gl.bindVertexArray(vao0);
  P.pearl.set({...hu,uS:R*1.02,uHalo:0});if(mesh>.5)gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);P.pearl.set({...hu,uPearl:add(at_,mul(c.f,sun?-.02:-.9)),uS:sun?R*8:5.5+hot*5,uHalo:1});if(q<.14||sun)gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 // light or shade in the air behind the words, drawn into the sky so there is no edge to see and the face stands in front of it
 if(sea)for(const a of S.air)if(a.a>.004){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);P.air.set({uBox:[a.x/innerWidth,1-a.y/innerHeight,a.w/innerWidth/2,a.h/innerHeight/2],uCol:a.c,uA_:a.a,uAsp:asp,uT:T});tri()}
 if(sea&&boat){gl.bindVertexArray(vaoB);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);for(const i of[1,0]){P.boat.set({...boat,uFlip:i});gl.drawArrays(gl.TRIANGLES,0,nB);gl.clear(gl.DEPTH_BUFFER_BIT)}gl.disable(gl.DEPTH_TEST)}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 if(form!=7||formT<2){gl.bindVertexArray(st[cur].draw);if(form==4){P.grain.set({...gu,uMirror:1});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N)}const solid=(form==5||form==6)&&formT>1.1;if(solid){gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}P.grain.set({...gu,uMirror:0,uSolid:solid?1:0});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N)}
 gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.a.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 // light spilling over
 const blur=(a,b)=>{to(b);P.blur.set({uA:a.t,uPx:[1/a.w,0]});tri();to(a);P.blur.set({uA:b.t,uPx:[0,1/a.h]});tri()};
 to(F.b1);P.bright.set({uA:F.a.t,uPx:[1/W,1/H],uTh:sea?mix(mix(.70,1.05,S.day),.98,S.dusk):.80});tri();blur(F.b1,F.b2);
 to(F.c1);P.copy.set({uA:F.b1.t});tri();blur(F.c1,F.c2);blur(F.c1,F.c2);to(F.d1);P.copy.set({uA:F.c1.t});tri();blur(F.d1,F.d2);blur(F.d1,F.d2);
 const warp=sea?cl(Math.abs(S.vel)*.10+S.white*.25,0,.4)*(1-S.calm):cl((speed-1.2)*.045,0,.42)*ss(.03,.12,q);
 to(null);P.post.set({uA:F.a.t,uB:F.b1.t,uC:F.c1.t,uD:F.d1.t,uWarp:warp,uWhite:S.white,uT:T,uVig:sea?mix(mix(.45,.05,S.day),.16,S.dusk):.4,uBloom:sea?mix(.8,.3,S.day):.62,uMid:[.5-c.sx*.5*(sea?0:1),.5-c.sy*.5]});tri();
}
// Drop the resolution, never the motion, when a machine is struggling.
function pace(ms){ema+=(ms-ema)*.06;if(frames>50&&cool--<0){if(ema>21&&scale>.45){scale*=.84;cool=45}else if(ema<17.4&&scale<1&&ups<3){ups++;scale=Math.min(1,scale*1.08);cool=420}}}
return{S,frame,keep,rest(){pmoved=pf=0},calm(){setForm(7);formT=9;ride=yaw=tilt=speed=0;sx_=sy_=px=py=0;mark=0;PV=null},pace,setText,setFace,resize,sound:null,pulse:pulseGo,erupt(){kick=1;markD=.01},plop(){markD=.01},info:()=>({W,H,scale,ema,form,N,speed,face:faceOK,mesh}),get speed(){return speed}}
})();
