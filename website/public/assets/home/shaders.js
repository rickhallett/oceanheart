// Every picture on the page is drawn by these programs. world.js feeds them.
const NOISE=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`;
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
`;
const QUAD=HEAD+`out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

// The centre line of the logo, turned into a tube you can fly down.
const CURVE=`
uniform sampler2D uCurve;uniform vec3 uPearl;uniform float uBend;
void curve(float s,out vec3 c,out float r,out vec3 T){float x=clamp(s,0.,1.)*1023.;int i=int(min(floor(x),1022.));float f=x-float(i);
 ivec2 A=ivec2(i,0),B=ivec2(i+1,0),y=ivec2(0,1);
 vec4 a=mix(mix(texelFetch(uCurve,A+y*2,0),texelFetch(uCurve,B+y*2,0),f),mix(texelFetch(uCurve,A,0),texelFetch(uCurve,B,0),f),uBend);c=a.xyz;r=a.w;
 T=normalize(mix(texelFetch(uCurve,A+y*3,0).xyz,mix(texelFetch(uCurve,A+y,0).xyz,texelFetch(uCurve,B+y,0).xyz,f),uBend));
 if(s>1.){float k=(s-1.)*12.;c=mix(c,uPearl,min(k,1.2));r*=1.+k*.6;}}
`;

// Physics for each grain. Runs on the graphics chip, one step a frame.
const SIM=HEAD+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aV;layout(location=2) in vec4 aS;
out vec4 oP;out vec4 oV;
uniform float uT,uDt,uFT,uTravel,uTube,uSink,uKick,uShock,uPF,uCount,uBirds,uLeave,uWind;
uniform int uForm;uniform ivec2 uDim;uniform vec3 uCam,uPD,uO,uR,uU,uF;uniform float uScale;
uniform sampler2D uText,uFace;
${CURVE}
uniform vec2 uTurn;uniform float uPersp,uNear;
// One gull: wings with an elbow and separate flight feathers, a rounded body, a head, a beak and a fanned tail. x right, y up, z forward.
vec3 bird(vec4 s,float a1,float a2){
 if(s.z<.70){float u=s.x*2.-1.,a=pow(abs(u),.9),q=max(a-.42,0.)/.58,in_=min(a,.42);
  float le=.10+.13*smoothstep(0.,.42,a)-.50*pow(q,1.7),ch=mix(.30,.25,smoothstep(0.,.42,a))*sqrt(max(1.-q*q*.97,0.));
  float fe=fract(a*17.);ch*=1.-smoothstep(.35,1.,a)*.42*smoothstep(.55,1.,abs(fe*2.-1.))*step(.35,s.y);
  float v=s.y;vec2 w=vec2(cos(a1),sin(a1))*in_+vec2(cos(a1+a2),sin(a1+a2))*(a-in_);
  return vec3(sign(u)*(w.x+.03),w.y+.035*sin(v*3.14)*(1.-a)+.03,le-ch*v);}
 float r=s.x*6.2832;
 if(s.z<.90){float v=s.y*2.-1.,R=.085*pow(max(1.-v*v,0.),.6)*(1.-.25*v*-1.*step(v,0.));return vec3(cos(r)*R,sin(r)*R*.9,v*.34);}
 if(s.z<.955){float y=acos(s.y*2.-1.);return vec3(sin(y)*cos(r)*.058,.035+cos(y)*.055,.36+sin(y)*sin(r)*.066);}
 if(s.z<.965)return vec3(cos(r)*.014*(1.-s.y),.022+sin(r)*.012*(1.-s.y),.42+s.y*.085);
 float x=s.x*2.-1.;return vec3(x*(.045+.10*s.y),.005,-.30-s.y*(.19-.03*x*x));}
vec3 curl(vec3 p){return vec3(sin(p.y*1.7+uT*.6)+cos(p.z*1.3),sin(p.z*1.5+uT*.5)+cos(p.x*1.9),sin(p.x*1.4-uT*.4)+cos(p.y*1.6));}
void main(){
 vec3 p=aP.xyz,v=aV.xyz,g=p;vec4 s=aS;float dt=uDt;bool flow=false;float k=22.,c=5.5,n=.0;ivec2 id=ivec2(gl_VertexID%uDim.x,gl_VertexID/uDim.x);
 if(uForm==0){ // skin of the shell, with a slow tide running down it
  float q=fract(s.x-uT*.006*(.4+s.w));vec3 o,T;float r;curve(q,o,r,T);vec3 N=normalize(cross(vec3(0,0,1),T)),B=cross(T,N);
  float a=s.y*6.2832+uT*.05*(s.z-.5),w=s.w>.8?1.1+pow(s.z,3.)*1.7:1.015+s.z*.05;g=o+(N*cos(a)+B*sin(a))*r*w;
  if(s.w>.965){float b=s.y*6.2832+uT*.03;g=vec3(cos(b)*(5.+s.x*9.),(s.z-.5)*13.,sin(b)*(3.+s.x*7.)-3.);}
  n=.5;if(uFT>1.5&&s.w<=.965&&length(g-p)>1.4){oP=vec4(g,1);oV=vec4(0);gl_Position=vec4(0);return;} // back to the start of the tide, never straight across
 }else if(uForm==1||uForm==4){vec4 t=texelFetch(uText,id,0);g=uO+(uR*t.x+uU*(t.y-(uForm==4?uSink:0.)))*uScale+uF*(s.z-.5)*uScale*.05;k=uForm==1?46.:26.;c=uForm==1?8.:6.;n=.35;
  if(uForm==4&&s.w>.95){g+=uU*pow(s.z,3.)*uScale*.5;n=1.;}
 }else if(uForm==2){ // racing past you, down the inside
  float L=.3,q=uTube-.015+L*fract((s.x*L-uT*.02*(.4+s.w)-uTube)/L);vec3 o,T;float r;curve(q,o,r,T);vec3 N=normalize(cross(vec3(0,0,1),T)),B=cross(T,N);
  float a=s.y*6.2832+q*30.+uT*.3;g=o+(N*cos(a)+B*sin(a))*r*(.32+.62*sqrt(s.z));flow=true;
 }else if(uForm==3){ // spray over the water
  float L=30.;g=vec3((s.x-.5)*34.+sin(uT*.5+s.w*20.)*.4,.05+pow(s.z,4.)*7.+sin(uT*.8+s.x*40.)*.15,2.-L+L*fract(s.y+uTravel*(.8+.4*s.w)/L));g.x+=sin(g.z*.4+s.w*6.)*.8;float st=(uWind-1.)*.25;if(s.w<st*.6){float fy=fract(s.z-uT*(1.1+.5*s.w));g.y=fy*9.-.5;g.x+=(fy-.5)*5.;}flow=true;
 }else if(uForm==5){ // a head with a front and a back, turning on its own neck
  vec4 t=texelFetch(uFace,id,0);vec3 h=vec3(t.xy*(1.+t.z*uPersp),t.z)-vec3(.05,0,-.13);h=vec3(h.x*uTurn.y-h.z*uTurn.x,h.y,h.x*uTurn.x+h.z*uTurn.y)+vec3(.05,0,-.13);
  g=uO+(uR*h.x+uU*h.y+uF*h.z)*uScale;k=60.;c=13.;n=.03;
 }else if(uForm==6){ // the same grains, as birds
  float m=floor(float(gl_VertexID)*uBirds/uCount),e=fract(sin(m*12.9898)*43758.5453),f=fract(e*57.31),h=fract(f*91.7);
  float t=uT*.22+e*.9;vec3 o=vec3(sin(t*1.1+f*2.)*4.+(f-.5)*13.,2.7+sin(t*1.7+e*5.)*.9+(h-.5)*2.4,-9.-h*7.+cos(t)*2.);
  o=mix(o,vec3((f-.5)*14.+17.,17.+e*7.,-54.-h*22.),uLeave);
  // a whole bird steers round the pointer; no single grain is ever pulled out of it
  vec3 w=o-uCam;w-=uPD*dot(w,uPD);float l=length(w),near=exp(-l*l/5.)*uNear;vec3 away=w/(l+.05)*near;o+=away*2.1;
  vec3 dir=normalize(vec3(cos(t*1.1+f*2.)*1.2,cos(t*1.7+e*5.)*.3,-.9-uLeave)+away*.7),sd=normalize(cross(dir,vec3(0,1,0))),up=cross(sd,dir);
  float bank=-sin(t*1.1+f*2.)*.45+dot(away,sd)*.6;vec3 r2=sd*cos(bank)-up*sin(bank);up=up*cos(bank)+sd*sin(bank);sd=r2;
  float go=.25+.75*smoothstep(.25,.45,fract(uT*.11+e))*(1.-smoothstep(.85,1.,fract(uT*.11+e))),ph=uT*(5.+e*2.5)+e*40.;
  vec3 b=bird(s,sin(ph)*.62*go+.10,sin(ph-1.1)*.75*go-.16);g=o+(sd*b.x+up*b.y+dir*b.z)*(.70+.28*h);k=170.;c=24.;
 }else{g=p+vec3(.2,1.5,-2.);k=1.;c=1.;}
 if(uForm==2||uForm==3){vec3 d=g-p;float far=step(uFT<1.6?3.5:(uForm==2?1.1:14.),length(d));float m=max(far*step(.8,uFT+s.w),max(1.-exp(-dt*(3.+9.*min(uFT,1.))),smoothstep(.9,1.6,uFT)));vec3 np=mix(p,g,m);v=far>.5?vec3(0):mix(v,(np-p)/dt,.5);p=np;
 }else{
  float on=smoothstep(s.w*.55,s.w*.55+.7,uFT);
  vec3 a=(g-p)*k*on+curl(p*.9+s.xyz)*n*(.4+on*.6);
  if(uKick>.0)a+=vec3((s.x-.5)*14.,30.*s.z,(s.y-.5)*10.)*uKick;
  if(uForm==0&&uShock<2.5){vec3 d=p-uPearl;float l=length(d);a+=d/l*exp(-pow((l-uShock*5.)*1.6,2.))*90.*exp(-uShock*1.4);}
  if(uForm<5){vec3 q=p-uCam;float z=max(dot(q,uPD),.1);vec3 d=q-uPD*z;float R=z*.085,l=length(d);
   a+=(d/(l+.001)*1.2+cross(uPD,d/(l+.001)))*exp(-l*l/(R*R))*uPF*z*5.;}
  v=(v+a*dt)*exp(-c*dt);p+=v*dt;
 }
 oP=vec4(p,1);oV=vec4(v,0);gl_Position=vec4(0);
}`;
const SIMF=HEAD+`out vec4 o;void main(){o=vec4(0);}`;

const GRAIN=HEAD+`
layout(location=0) in vec4 aP;layout(location=1) in vec4 aV;layout(location=2) in vec4 aS;
uniform mat4 uVP,uPVP;uniform vec2 uRes;uniform float uT,uDt,uFT,uMirror,uGain,uBirdG,uTube,uDay,uAlpha,uHeat;uniform int uForm,uPrev;uniform ivec2 uDim;uniform sampler2D uFace,uFaceN;uniform vec2 uTurn;
out vec4 vC;out vec3 vQ;
void look(int f,out vec3 c,out float a,out float z,out float add){vec4 s=aS;vec3 sh=vec3(.60,.57,.96),pe=vec3(.97,.81,.68);
 c=mix(sh,pe,step(.72,s.z));a=.5;z=.011;add=1.;
 if(f==0){c=mix(c,vec3(1),s.x*s.y*.5);a=.035+.26*pow(.5+.5*sin(uT*2.+s.w*400.),22.);z=.0075+.014*pow(s.y,10.);}
 else if(f==1){c=mix(vec3(1),pe,s.y);c*=1.+uHeat*1.2;a=.17;z=.0095;}
 else if(f==2){a=.38;z=.0032+.006*pow(s.y,5.);}
 else if(f==3){c=mix(c,vec3(1),.3);a=.5*(1.-uDay*.75);z=.007+.018*pow(s.x,12.);}
 else if(f==4){c=mix(pe,vec3(1),s.y*.25);a=.05+.35*pow(.5+.5*sin(uT*1.7+s.x*80.),30.);z=.014;}
 else if(f==5){int id=gl_InstanceID;float w=texelFetch(uFace,ivec2(id%uDim.x,id/uDim.x),0).w;c=vec3(mod(w,256.),mod(floor(w/256.),256.),floor(w/65536.))/255.;
  vec4 nn=texelFetch(uFaceN,ivec2(id%uDim.x,id/uDim.x),0);vec3 n=vec3(nn.x*uTurn.y+nn.z*uTurn.x,nn.y,nn.z*uTurn.y-nn.x*uTurn.x); // sunrise from the right, cool sky from the left
  c*=.70+.46*max(dot(n,normalize(vec3(.55,.45,.70))),0.);c+=vec3(1.,.66,.42)*pow(clamp(1.-n.z,0.,1.),2.)*max(n.x,0.)*.34+vec3(.42,.38,.85)*pow(clamp(1.-n.z,0.,1.),2.)*max(-n.x,0.)*.22;
  a=nn.w>1.4&&n.z<-.5?0.:.97;z=.0118*uGain*nn.w;add=0.;}
 else if(f==6){// slate back, pale belly, dark tips, an amber beak
  float w=abs(s.x*2.-1.);
  if(s.z<.70){float fe=abs(fract(pow(w,.9)*17.)*2.-1.);c=mix(vec3(.22,.19,.40),vec3(.46,.41,.64),s.y*(1.-w));c*=1.-.45*smoothstep(.6,1.,fe)*smoothstep(.2,.5,w)-.25*smoothstep(.12,.0,s.y);c=mix(c,vec3(.05,.04,.13),smoothstep(.72,.88,w));}
  else if(s.z<.955)c=mix(mix(vec3(.80,.72,.82),vec3(.24,.21,.42),smoothstep(-.35,.45,sin(s.x*6.2832))),vec3(.20,.17,.36),step(.90,s.z)*.75);
  else if(s.z<.965)c=vec3(.98,.60,.25);else c=mix(vec3(.55,.50,.70),vec3(.10,.08,.20),smoothstep(.7,.85,s.y));
  a=.95;z=.0085*uBirdG;add=0.;}
 else{a=0.;}
}
void main(){
 vec3 c1,c2;float a1,a2,z1,z2,d1,d2;look(uPrev,c1,a1,z1,d1);look(uForm,c2,a2,z2,d2);float m=smoothstep(aS.w*.5,aS.w*.5+.8,uFT);
 vec3 c=mix(c1,c2,m);float a=mix(a1,a2,m)*uAlpha,z=mix(z1,z2,m),add=mix(d1,d2,m);
 vec3 p=aP.xyz,q=p-aV.xyz*min(uDt,.03);
 if(uForm==2)a*=mix(.05,1.,smoothstep(-.10,.14,uTube))*(1.-smoothstep(.74,.92,uTube));
 if(uForm==4){float w=sin(p.x*2.+uT)*.05;a*=smoothstep(-.02,.10,p.y-w);if(uMirror>.5){float e=.12*sin(p.y*9.-uT*3.+p.x)*(.3+p.y*.5);p.y=-p.y;p.x+=e;q=p;a*=.32;}}
 vec4 A=uVP*vec4(p,1),B=uPVP*vec4(q,1);
 vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 if(A.w<.03||a<.004){gl_Position=vec4(2,2,2,1);vC=vec4(0);vQ=vec3(0);return;}
 vec2 n=A.xy/A.w,o=B.w>.03?B.xy/B.w:n;vec2 d=(n-o)*uRes*.5;float l=length(d);if(l>uRes.y*.22){d*=uRes.y*.22/l;l=uRes.y*.22;}
 float r=z*uVP[1][1]*uRes.y*.5/A.w;if(uForm==2||uForm==0||uForm==3||uForm==4)r*=1.;
 float ov=min(1.,r/.8);a*=ov*ov;r=max(r,.8);float big=min(r,uRes.y*.012);a*=mix(1.,.35,smoothstep(uRes.y*.004,uRes.y*.012,r));r=big;
 a*=r/(r+l*.35);a*=smoothstep(.03,.22,A.w);if(uForm==2)a*=exp(-A.w*.34);
 vec2 t=l>.5?d/l:vec2(0,1),e=vec2(-t.y,t.x);
 vec2 off=e*k.x*(r+.7)+t*(k.y*(r+.7+l*.5)-l*.5);
 gl_Position=vec4((n+off*2./uRes)*A.w,A.z,A.w);
 vC=vec4(c*a,a*(1.-add));vQ=vec3(k.x*(r+.7),k.y*(r+.7+l*.5),r);vC.a=a*(1.-add);
 vQ.y=max(abs(vQ.y)-l*.5,0.)*sign(vQ.y);
}`;
const GRAINF=HEAD+`in vec4 vC;in vec3 vQ;out vec4 o;uniform float uSolid;void main(){float d=length(vQ.xy);float a=clamp(vQ.z+.7-d,0.,1.);a*=mix(1.,smoothstep(vQ.z+.7,0.,d)*1.5,smoothstep(2.,5.,vQ.z));if(uSolid>.5&&a<.45)discard;o=vC*a;}`;

// The shell itself: polished inside and out, lit by its pearl.
const SHELL=HEAD+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aT;layout(location=3) in vec2 aQ;layout(location=4) in vec3 aP0;layout(location=5) in vec3 aN0;
uniform float uBend;uniform mat4 uVP;out vec3 P,N,T;out vec2 Q;void main(){P=mix(aP0,aP,uBend);N=normalize(mix(aN0,aN,uBend)+1e-4);T=aT;Q=aQ;gl_Position=uVP*vec4(P,1);}`;
const SHELLF=HEAD+NOISE+`
in vec3 P,N,T;in vec2 Q;out vec4 o;uniform vec3 uCam,uPearl;uniform float uCut,uT,uMesh,uPulse,uTube,uLen,uGlow;
void main(){if(Q.x<uCut)discard;
 float ds=vn(P.xy*3.+P.z*2.)*.6+vn(P.xy*11.+P.z*7.)*.4;if(ds>uMesh*1.15)discard;
 vec3 V=uCam-P;float dist=length(V);V/=dist;vec3 n=normalize(N);float in_=gl_FrontFacing?1.:0.;if(in_>.5)n=-n;
 float ph=Q.x*uLen*46.+sin(Q.y*2.+Q.x*21.)*1.6+vn(vec2(Q.x*uLen*2.2,1.))*16.,fw=fwidth(ph);float rib=cos(ph)*(1.-smoothstep(1.,3.,fw));
 float ph2=Q.x*uLen*5.+vn(vec2(Q.x*40.,cos(Q.y)*1.5))*5.;float sw=fbm(vec2(Q.x*uLen*1.1-uT*.03,cos(Q.y)*1.6)+vec2(sin(Q.y)*1.3,0.));float str=vn(vec2(Q.y*22.9183,Q.x*uLen*.7))*.6+vn(vec2(Q.y*57.2958,Q.x*uLen*1.3))*.4;
 n=normalize(n+T*(rib*.012+cos(ph2)*.05+(sw-.5)*.5)+cross(n,T)*(vn(vec2(Q.y*9.,Q.x*uLen*3.))-.5)*.16);
 float nv=max(dot(n,V),0.),fr=pow(1.-nv,3.);
 vec3 ir=.5+.5*cos(6.2832*(nv*1.1+sw*1.7+Q.x*2.+vec3(.0,.12,.27)));
 vec3 lil=vec3(.604,.573,.957),deep=vec3(.20,.18,.52),lite=vec3(.80,.77,1.),pe=vec3(.97,.81,.68);
 vec3 L1=normalize(vec3(.55,.75,.75)),L2=normalize(vec3(-.8,-.1,.25)),Lp=uPearl-P;float dp=length(Lp);Lp/=dp;
 float pulse=exp(-pow((Q.x-uPulse)*13.,2.));
 vec3 c;
 if(in_<.5){
  float dif=max(dot(n,L1),0.),wr=dot(n,L1)*.5+.5;
  c=mix(vec3(.30,.26,.74),mix(lil,lite,.25),wr)*(.52+.62*dif);c=mix(c,c*(.70+ir*.62),.55);c=mix(c,pe*(.5+.6*dif),smoothstep(.62,.80,sw)*.45);
  c+=lite*pow(max(dot(n,normalize(L1+V)),0.),90.)*.75+lite*pow(max(dot(n,normalize(L1+V)),0.),14.)*.10;
  c+=vec3(.42,.36,1.)*pow(max(dot(n,normalize(L2+V)),0.),18.)*.5+mix(lil,pe,ir.x)*fr*.40;
  c+=pe*max(dot(n,Lp),0.)*.75*uGlow/(1.+dp*dp*.9);
  c=mix(c*.8,mix(vec3(.27,.23,.66),vec3(.74,.69,1.),smoothstep(.05,.95,wr)),.68);c=mix(c,pe,smoothstep(.72,1.,Q.x)*.35);c*=.86;c+=vec3(.55,.50,.95)*fr*.22;
  c+=pe*pulse*(.16+.4*fr);
 }else{
  float warm=smoothstep(.25,1.,Q.x);vec3 fog=mix(vec3(.05,.045,.16),pe*.95,warm*warm*warm);
  c=mix(vec3(.13,.11,.36),lil*.86,.12+.7*pow(max(dot(n,normalize(L1+V*.4)),0.),1.6));
  c=mix(c,c*(.55+ir*1.0),.7);c=mix(c,pe*.62,smoothstep(.55,.80,sw)*.5);c+=ir*pow(1.-nv,2.)*vec3(.20,.15,.30)*(.3+sw);
  c+=lite*pow(max(dot(reflect(-V,n),T),0.),9.)*.22;
  c*=(.95+.05*rib)*(.74+.42*str)*(.6+.8*sw);
  float run=pow(.5+.5*cos(6.2832*(Q.x*uLen*.55-uT*1.4)),26.);c+=mix(lil,pe,warm)*run*(.25+.5*str)*.8;
  c+=pe*warm*.35*pow(max(dot(-V,T),0.),2.);
  c=mix(fog+vec3(.09,.08,.22)*(1.-smoothstep(-.12,.05,uTube)),c,exp(-dist*dist*mix(.012,.055,smoothstep(-.12,.05,uTube))));c+=pe*pulse*.5;c*=mix(1.,.62,warm*warm);c=mix(c,pe*.80,smoothstep(.90,1.,Q.x)*.6);
 }
 float ed=smoothstep(.14,0.,uMesh*1.15-ds)*step(uMesh,.995);c+=mix(pe,vec3(1),.3)*ed*2.2;
 o=vec4(c,1);
}`;

const PEARL=HEAD+`uniform mat4 uVP;uniform vec3 uR,uU,uPearl;uniform float uS;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=uVP*vec4(uPearl+(uR*q.x+uU*q.y)*uS,1);}`;
const PEARLF=HEAD+NOISE+`in vec2 q;out vec4 o;uniform float uT,uHot,uS,uRad,uFade,uLife,uNear_;uniform int uHalo;
void main(){float d=length(q)*uS/uRad;vec3 pe=vec3(.97,.81,.68);
 if(uLife>.5){ // a kind sun: slow fire under the skin, a soft edge, and light that breathes outwards
  vec2 dir=normalize(q+1e-5);
  if(uHalo==1){float e=max(d-1.,0.),f=fbm(dir*2.1+vec2(uT*.05,-uT*.04)-dir*e*.4),g=fbm(dir*5.+vec2(-uT*.06,uT*.05)-dir*(e*1.1-uT*.09));
   float ray=.72+.62*(smoothstep(.2,.8,f)*(.5+g)-.35),n=uNear_*uNear_;
   float fall=(exp(-e*mix(1.55-.5*f,.55,n))*1.05+exp(-e*mix(.52,.12,n))*mix(.30,.95,n))*(.93+.07*sin(uT*.9));
   vec3 c=mix(vec3(.93,.55,.52),vec3(1.,.86,.66),exp(-e*.8));c=mix(c,vec3(.55,.44,.92),smoothstep(1.4,5.5,e)*.65*(1.-n));
   o=vec4(c*fall*ray*mix(smoothstep(1.,.35,length(q)),1.,n)*smoothstep(.93,1.,d)*uFade,0);return;}
  if(d>1.)discard;float z=sqrt(1.-d*d);vec2 p=q*uS/uRad/(.55+z)*2.3;
  vec2 k=vec2(fbm(p*1.1+uT*.05),fbm(p*1.1-uT*.045+5.2));float a=fbm(p*1.3+k*1.7+vec2(uT*.06,-uT*.04)),b=fbm(p*5.+k*2.-vec2(uT*.10,uT*.06));
  float h=smoothstep(.20,.80,a*.62+b*.42);vec3 c=mix(vec3(.97,.66,.50),vec3(1.,.82,.58),smoothstep(0.,.5,h));c=mix(c,vec3(1.,.95,.84),smoothstep(.38,1.,h)*.9);
  c=mix(c,vec3(1.,.95,.85),pow(z,2.)*.42);c=mix(c,vec3(1.,.90,.74),pow(1.-z,1.6)*.8);c=mix(c,vec3(1.,.97,.90),uNear_*.55);c*=1.02+.07*sin(uT*.9);o=vec4(c,1);return;}
 if(uHalo==1){float g=exp(-d*.95)*.60+exp(-d*3.)*.2;float a=atan(q.y,q.x);g*=1.+.18*sin(a*7.+uT*.5)*sin(a*11.-uT*.35);g*=smoothstep(1.,.55,length(q));o=vec4(mix(vec3(.62,.50,.95),pe,exp(-d*.5))*g*(.26+uHot*.7)*uFade,0);return;}
 if(d>1.)discard;vec3 n=vec3(q*uS/uRad,sqrt(1.-d*d));float l=dot(n,normalize(vec3(.5,.65,.6)));
 vec3 ir=.5+.5*cos(6.2832*(n.z*1.1+vn(n.xy*2.+uT*.1)*.5+vec3(0,.12,.3)));
 vec3 c=mix(vec3(.62,.44,.62),pe*1.04,smoothstep(-.7,.7,l));c=mix(c,c*(.72+ir*.6),.4);c+=pow(max(l,0.),40.)*.8;c+=vec3(.6,.55,1.)*pow(1.-n.z,3.)*.7;c*=.94+uHot*.5;
 o=vec4(c,1);}`;

const NIGHT=HEAD+NOISE+`in vec2 uv;out vec4 o;uniform float uT,uAsp,uDeep;uniform vec2 uPt;
void main(){vec2 p=(uv-vec2(.72,.5))*vec2(uAsp,1.);float d=length(p);
 vec3 c=mix(vec3(.047,.043,.122),vec3(.17,.16,.42),smoothstep(1.15,.0,d));
 float n=fbm(p*2.2+vec2(uT*.02,-uT*.015)+fbm(p*3.+uT*.03)*1.3);c+=vec3(.22,.19,.58)*pow(n,3.)*1.1*smoothstep(1.4,.1,d);
 c+=vec3(.6,.42,.45)*pow(fbm(p*1.6-uT*.01+4.),5.)*1.2;
 vec2 g=uv*vec2(uAsp,1.)*90.+uPt*1.5;float s=h1(floor(g));c+=step(.985,s)*smoothstep(.45,.0,length(fract(g)-.5))*(.35+.4*sin(uT*1.5+s*900.));
 o=vec4(c*(1.-uDeep*.7),1);}`;

// The sea inside it.
const SEA=HEAD+NOISE+`in vec2 uv;out vec4 o;
uniform vec3 uCam,uR,uU,uF,uSun;uniform vec2 uTan,uShift;uniform float uT,uTravel,uAmp,uDay,uStorm,uMark,uMarkD,uDusk,uSpan;uniform vec4 uBoat;uniform int uQ;
vec3 pal(vec3 a,vec3 b,vec3 c){return uDay<.55?mix(a,b,smoothstep(0.,.55,uDay)):mix(b,c,smoothstep(.55,1.,uDay));}
// The sunset from the film: brushed orange, a low sun, and lilac hills stepping in from the right.
float gR=1.;
float rg(float x,float f){return (vn(vec2(x*f,f))-.5)+(vn(vec2(x*f*2.3,f+3.))-.5)*.5+(vn(vec2(x*f*5.1,f+7.))-.5)*.25;}
vec3 dusk(vec3 d,float s,bool full){
 float L=length(d.xz),e=max(d.y/L,0.),az=atan(d.x,-d.z),x=az/uSpan;
 vec3 c=mix(vec3(1.,.50,.33),vec3(1.,.66,.45),smoothstep(0.,.16,e));c=mix(c,vec3(.95,.66,.62),smoothstep(.14,.34,e));c=mix(c,vec3(.68,.55,.84),smoothstep(.30,.80,e));
 if(full){vec2 b=vec2(az*3.2-uT*.006,e*13.+az*1.3);float w=fbm(b+fbm(b*1.6)*.9),br=vn(vec2(az*34.+e*60.,e*210.-az*40.))*.6+vn(vec2(az*90.-e*40.,e*420.))*.4;
  c=mix(c,vec3(.80,.52,.68),smoothstep(.52,.78,w)*.55*smoothstep(.02,.12,e));c=mix(c,vec3(1.,.80,.50),smoothstep(.50,.24,w)*.38*smoothstep(.0,.08,e));c*=.955+.09*br;}
 c+=vec3(1.,.62,.28)*(pow(s,10.)*.10+pow(s,90.)*.15+pow(s,900.)*.10);
 if(full)c=mix(c,vec3(1.7,1.16,.70),smoothstep(.99905,.99922,s));
 if(gR>.5){float up=smoothstep(.10,.95,uDusk),px=full?.0016:.016;float br=full?vn(vec2(az*70.+e*160.,e*190.-az*60.)):.5;
  float a=up*(.030+.050*exp(-pow((x-.12)*2.1,2.))+.020*smoothstep(.2,1.,x)+rg(x+4.,3.)*.020);c=mix(c,mix(vec3(.93,.56,.55),vec3(.70,.47,.70),smoothstep(0.,.06,e))*(.96+.08*br),smoothstep(px,-px,e-a)*.92);
  a=up*(smoothstep(-.12,.80,x)*(.150+rg(x+9.,3.4)*.045)-.004);c=mix(c,mix(vec3(.64,.44,.66),vec3(.42,.34,.68),smoothstep(0.,.07,e))*(.92+.16*br),smoothstep(px,-px,e-a));
  a=up*(smoothstep(-.45,-1.25,x)*(.055+rg(x+2.,4.)*.03)-.004);c=mix(c,mix(vec3(.74,.42,.52),vec3(.52,.34,.56),smoothstep(0.,.04,e))*(.94+.12*br),smoothstep(px,-px,e-a));
  a=up*(smoothstep(.34,1.12,x)*(.098+rg(x+13.,5.)*.050)-.003);c=mix(c,mix(vec3(.36,.27,.50),vec3(.25,.21,.45),smoothstep(0.,.06,e))*(.82+.36*br),smoothstep(px,-px,e-a));}
 return c;}
vec3 sky(vec3 d,bool full){
 float e=max(d.y,0.);
 vec3 z=pal(vec3(.040,.036,.115),vec3(.47,.41,.80),vec3(.66,.72,.97)),m=pal(vec3(.135,.125,.36),vec3(.95,.69,.74),vec3(.95,.90,.96)),h=pal(vec3(.36,.31,.66),vec3(1.,.80,.61),vec3(1.,.90,.79));
 float s=max(dot(d,uSun),0.);if(uDusk>.995)return dusk(d,s,full);
 vec3 c=mix(h,m,smoothstep(0.,.20,e));c=mix(c,z,smoothstep(.10,.75,e));
 vec3 pe=mix(vec3(.97,.81,.68),vec3(1.,.95,.86),uDay);
 c+=pe*(pow(s,6.)*.12+pow(s,40.)*.22+pow(s,300.)*.5)*(1.-uStorm*.45);
 if(full){
  if(uDay<.5){vec2 g=d.xy/(abs(d.z)+.3)*110.;float q=h1(floor(g));c+=step(.988,q)*smoothstep(.45,0.,length(fract(g)-.5))*(.6+.4*sin(uT*2.+q*800.))*smoothstep(.02,.25,e)*(1.-uDay*2.)*(1.-uStorm);}
  float disc=smoothstep(.99885,.99905,s)*(1.-uStorm*.85);c=mix(c,pe*1.35,disc);
  vec2 p=d.xz/(d.y+.10)*vec2(.55,.8)+vec2(uT*.012,-uTravel*.006);float n=fbm(p+fbm(p*1.7+3.)*.7);float k=smoothstep(mix(.50,.30,uStorm),.88,n)*smoothstep(.0,.16,d.y);
  vec3 cl=mix(z*1.5+h*.18,pe,pow(s,5.)*.7+uDay*.55);cl=mix(cl,mix(vec3(.07,.06,.17),vec3(.34,.29,.62),n*n),uStorm*.75);c=mix(c,cl,k*(.62+uStorm*.3));
 }
 if(uDusk>.002)c=mix(c,dusk(d,s,full),uDusk);
 return mix(c,c*vec3(.62,.60,.74),uStorm*.5);
}
float H(vec2 p,int n){float a=1.,h=0.,w=0.,f=.36;for(int i=0;i<n;i++){float k=1.7+1.3*sin(float(i)*2.4);vec2 d=vec2(cos(k),sin(k));float x=dot(d,p)*f+uT*sqrt(f)*1.7,s=exp(sin(x)-1.);h+=s*a;w+=a;p-=d*s*cos(x)*a*.62/f*.55;f*=1.38;a*=.70;}return (h/w-.42)*uAmp*2.4;}
void main(){
 vec2 q=uv*2.-1.+uShift;vec3 d=normalize(uF+uR*q.x*uTan.x+uU*q.y*uTan.y);
 vec3 c;float top=uAmp*1.3+.01,lip=.30+uAmp*.42;bool sk=uCam.y>top&&d.y>-.0015;float t=uCam.y>top?(top-uCam.y)/min(d.y,-.0015):.15,tm=d.y<-.0015?min((-uAmp*1.05-uCam.y)/d.y,460.):240.;vec2 tr=vec2(0,-uTravel);vec3 p;
 if(!sk){float pt=t,dh=0.;int N=uQ>0?64:34,O=uQ>0?6:5;bool hit=false;
  for(int i=0;i<64;i++){if(i>=N)break;p=uCam+d*t;if(d.y>0.&&p.y>top){sk=true;break;}dh=p.y-H(p.xz+tr,O);if(dh<.0012*t){hit=true;break;}if(t>tm)break;pt=t;t+=max(dh/(lip+max(-d.y,0.)),.004*t);}
  if(hit){float a=pt,b=t;for(int i=0;i<5;i++){float m=(a+b)*.5;vec3 q2=uCam+d*m;if(q2.y<H(q2.xz+tr,O))b=m;else a=m;}t=b;}
  if(d.y>=-.0015&&!hit)sk=true;}
 if(sk){c=sky(d,true);}
 else{
  t=min(t,tm);p=uCam+d*t;
  float e=.012+t*.0035;int K=uQ>0?15:10;vec2 b=p.xz+tr;float h0=H(b,K);vec3 n=normalize(vec3(h0-H(b+vec2(e,0),K),e,h0-H(b+vec2(0,e),K)));
  n=normalize(mix(n,vec3(0,1,0),clamp(t/170.,0.,.86)));
  if(uBoat.w>0.){vec2 g=p.xz-uBoat.xy;float l=length(g)/uBoat.z;n=normalize(n+vec3(g.x,0,g.y)/(l*uBoat.z+.01)*sin(l*9.-uT*2.6)*exp(-l*.95)*.085*uBoat.w);}
  float nv=max(dot(n,-d),0.),F=.02+.98*pow(1.-nv,5.);vec3 r=reflect(d,n);r.y=abs(r.y)+.004;r=normalize(r);
  vec3 deep=pal(vec3(.018,.016,.062),vec3(.27,.20,.42),vec3(.36,.45,.70)),sc=pal(vec3(.30,.27,.72),vec3(.80,.52,.62),vec3(.66,.80,.95));
  deep=mix(deep,vec3(.17,.125,.36),uDusk);sc=mix(sc,vec3(.60,.38,.66),uDusk);
  float cr=clamp(h0/(uAmp+.02)*.7+.35,0.,1.);vec3 pe=mix(mix(vec3(.97,.81,.68),vec3(1.,.95,.86),uDay),vec3(1.,.64,.30),uDusk);
  c=deep+sc*uStorm*(.10+.55*cr*cr*cr)+sc*(.10+.42*cr*cr*pow(1.-nv,1.5)+.25*pow(max(dot(d,uSun),0.),4.)*cr);
  c=mix(c,sky(r,false),F);
  float sp=max(dot(r,uSun),0.);c+=pe*(pow(sp,420.)*3.2+pow(sp,60.)*.19*(1.-uDay*.55))*(1.-uStorm*.35)*(1.-uMark*.72)*(1.-uDusk*.97);
  if(uDusk>.0){float ey=max(-d.y,.001),da=(atan(d.x,-d.z)-atan(uSun.x,-uSun.z)),ro=log(ey),w=.030+.020*smoothstep(-4.,-1.2,ro);
   float st=vn(vec2(da*46.+uT*.35,ro*30.+uT*.9))*.6+vn(vec2(da*90.-uT*.5,ro*62.-uT*1.3))*.4;da+=(vn(vec2(ro*16.,uT*.4))-.5)*.035;
   c+=vec3(1.,.60,.26)*uDusk*uDusk*exp(-da*da/(w*w))*smoothstep(.40,.72,st)*1.05*smoothstep(-.9,-2.0,ro)+vec3(1.,.50,.30)*uDusk*exp(-da*da/(w*w*7.))*.16*smoothstep(-.9,-2.6,ro);}
  // the lit fee, lying in the water
  if(uMark>0.){vec2 g=(p.xz-vec2(0,-12.5))*vec2(.32,.17);c+=vec3(.97,.81,.68)*exp(-dot(g,g))*uMark*(.10+.9*pow(max(r.y,0.),.5))*.55;}
  if(uMarkD>0.){float l=length(p.xz-vec2(0,-12.5));float w=exp(-pow((l-uMarkD*7.)*1.1,2.))*exp(-uMarkD*.7);c+=vec3(.97,.81,.68)*w*.9;}
  float fo=smoothstep(.80,1.30,h0/(uAmp+.02)*.7+.35+uStorm*.10)*smoothstep(.35,.75,fbm(b*2.3+uT*.15))*smoothstep(.12,.6,uAmp)*exp(-t*.02);c=mix(c,mix(vec3(.80,.78,1.),vec3(1),uDay),fo*.85);
  float fg=1.-exp(-pow(t*.0105,1.6));gR=0.;fg*=1.-uDusk*.45;c=mix(c,sky(normalize(vec3(d.x,.012,d.z)),false),clamp(fg,0.,1.));
 }
 c*=1.-uDusk*.42*smoothstep(.42,.0,uv.y);
 o=vec4(c,1);
}`;

// The paper boat from the teacup. The same sheet is drawn once upside down, for the water.
const BOAT=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aB;uniform mat4 uVP;uniform vec3 uPos,uRt,uUp,uFw;uniform float uS,uFlip,uT;out vec3 N,Bc;out float Y;out vec3 L;
void main(){vec3 p=(uRt*aP.x+uUp*aP.y+uFw*aP.z)*uS;N=uRt*aN.x+uUp*aN.y+uFw*aN.z;Y=p.y/uS;L=aP;if(uFlip>.5){p.y=-p.y*1.05;p.x+=sin(p.y/uS*11.+uT*2.2)*.05*uS*clamp(-p.y/uS*2.,0.,1.);}Bc=aB;gl_Position=uVP*vec4(uPos+p,1);}`;
const BOATF=HEAD+NOISE+`in vec3 N,Bc,L;in float Y;out vec4 o;uniform vec3 uSun,uPos,uCam;uniform float uFlip,uA;
void main(){if(Y<-.03)discard;vec3 n=normalize(N),v=normalize(uCam-uPos);if(dot(n,v)<0.)n=-n;float l=dot(n,normalize(vec3(-.62,.42,.66)))*.5+.5;
 vec3 c=mix(vec3(.66,.52,.68),vec3(1.02,.89,.75),smoothstep(.42,.86,l));c+=vec3(1.,.50,.22)*pow(max(dot(n,normalize(uSun)),0.),1.5)*.28;
 c*=.95+.08*vn(L.xy*24.+L.z*9.);float e=min(Bc.x,min(Bc.y,Bc.z));c+=vec3(.16,.14,.12)*smoothstep(.028,.0,e);c*=mix(.72,1.,smoothstep(-.03,.22,Y));
 float a=uA;if(uFlip>.5){a*=.50*smoothstep(1.,.0,Y);c*=vec3(.98,.76,.74);}o=vec4(c*a,a);}`;

const COPY=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uA;void main(){o=vec4(texture(uA,uv).rgb,1);}`;
const BRIGHT=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;uniform float uTh;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(texture(uA,uv+(vec2(i&1,i>>1)*2.-1.)*uPx).rgb,vec3(6));c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh+.7,l),1);}`;
const BLUR=HEAD+`in vec2 uv;out vec4 o;uniform sampler2D uA;uniform vec2 uPx;void main(){vec3 c=texture(uA,uv).rgb*.227;c+=(texture(uA,uv+uPx*1.385).rgb+texture(uA,uv-uPx*1.385).rgb)*.316;c+=(texture(uA,uv+uPx*3.231).rgb+texture(uA,uv-uPx*3.231).rgb)*.0703;o=vec4(c,1);}`;
const POST=HEAD+NOISE+`in vec2 uv;out vec4 o;uniform sampler2D uA,uB,uC,uD;uniform float uWarp,uWhite,uT,uVig,uBloom;uniform vec2 uMid;
void main(){vec2 d=uv-uMid;float r=dot(d,d);vec3 c;float w=uWarp;
 if(w<.004)c=vec3(texture(uA,uv+d*r*.006).r,texture(uA,uv).g,texture(uA,uv-d*r*.006).b);
 else{c=vec3(0);float j=h1(uv*917.+fract(uT));for(int i=0;i<12;i++){float k=(float(i)+j)/12.;float z=1.-w*k*(.25+r*2.2);c+=vec3(texture(uA,uMid+d*(z+w*r*.10)).r,texture(uA,uMid+d*z).g,texture(uA,uMid+d*(z-w*r*.10)).b);}c/=12.;}
 c+=(texture(uB,uv).rgb*.42+texture(uC,uv).rgb*.36+texture(uD,uv).rgb*.34)*uBloom;
 c*=1.-uVig*smoothstep(.10,.62,r);
 c=mix(c,vec3(1.,.935,.865)*1.02,uWhite);
 c=mix(c,1.-exp(-(c-.75)*4.)*.25,step(.75,c));
 c+=(h1(uv*1331.+fract(uT*7.))-.5)*.022;
 o=vec4(c,1);}`;

// Mist or shade behind words, with no straight side anywhere.
const AIR=HEAD+NOISE+`in vec2 uv;out vec4 o;uniform vec4 uBox;uniform vec3 uCol;uniform float uA_,uAsp,uT;
void main(){vec2 p=uv-uBox.xy;float n=fbm(vec2(uv.x*uAsp,uv.y*1.6)*1.5+vec2(uT*.02,0.));vec2 half_=uBox.zw*vec2(uAsp,1.);p.x*=uAsp;
 vec2 e=p/(half_*.86+vec2(.30,.27)*mix(.7,1.,min(uAsp,1.)));float d=pow(pow(abs(e.x),2.6)+pow(abs(e.y),2.6),1./2.6)+(n-.5)*.34;
 float a=uA_*exp(-pow(max(d,0.),3.2)*1.25);a+=(h1(uv*713.)-.5)*.012*a;o=vec4(uCol*a,a);}`;
