// The face and the cloud share the same currents. The picture underneath is their first frame.
const Cloud=(()=>{
const box=document.querySelector('#rick figure'),c=box.querySelector('canvas');
const F=HEAD+NOISE+`in vec2 uv;out vec4 o;uniform float uT;uniform sampler2D uP,uZ;
float f6(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
void main(){
 vec2 p=vec2(.52,.55)+vec2(1.25,-1.)*(uv-.5);
 vec2 w=vec2(f6(p*2.6+vec2(uT*.030,0.)),f6(p*2.6+vec2(4.3,uT*.022+9.)))-.48;
 vec2 q=p+w*.42+vec2(uT*.010,0.);
 float n=f6(q*vec2(2.3,3.4)+vec2(1.7,3.1)),fine=f6(q*vec2(7.,9.)-uT*.03);
 vec2 e=(p-vec2(.52,.60))/vec2(.58,.42);float heap=exp(-dot(e,e)*1.25);
 float d=smoothstep(.40,.80,n*.80+fine*.16+heap*.30-.06);
 vec2 r=(p-vec2(.53,.61))/vec2(.78,.855)+.5+w*.10+(vec2(fine,f6(q*8.+3.))-.48)*.05;
 float z=textureLod(uZ,r,3.4).r;
 z*=1.-smoothstep(.46,.50,max(abs(r.x-.5),abs(r.y-.5)));
 float m=smoothstep(.16,.46,z)*(1.-smoothstep(.66,.90,r.y));
 float l=dot(textureLod(uP,r,2.7).rgb,vec3(.35,.5,.15));l=mix(.22,1.,smoothstep(.05,.70,l));
 float k=m*smoothstep(.20,.62,n*.75+fine*.55);
 float up=f6((q+vec2(-.035,-.05))*vec2(2.3,3.4)+vec2(1.7,3.1));
 float lit=clamp(.60+(n-up)*3.2+(fine-.45)*.35,0.,1.);
 lit=mix(lit,l*.92+(fine-.45)*.30,k*.78);d=mix(d,max(d,.76),k*.72);
 vec3 col=mix(vec3(.53,.40,.66),vec3(1.,.90,.83),lit);
 float edge=1.-smoothstep(.61,1.,length((uv-.5)*2.));
 float a=d*edge*.90;o=vec4(col*a,a);}`;
let visible=false,started=false,draw,last=0,time=4.6;
new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0}).observe(box);
function still(){draw=null;box.classList.remove('moving')}
c.addEventListener('webglcontextlost',still);
async function init(){
 const pics=await Promise.all([FACE,FACEZ].map(async u=>{const i=new Image();i.src=u;await i.decode();return i}));
 const g=c.getContext('webgl2',{antialias:false,premultipliedAlpha:true});if(!g)return;
 const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,QUAD],[g.FRAGMENT_SHADER,F]]){
  const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);g.attachShader(p,h);g.deleteShader(h)}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return;g.useProgram(p);
 pics.forEach((i,k)=>{g.activeTexture(g.TEXTURE0+k);g.bindTexture(g.TEXTURE_2D,g.createTexture());
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  for(const w of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE);
  g.uniform1i(g.getUniformLocation(p,k?'uZ':'uP'),k)});
 const u=g.getUniformLocation(p,'uT');
 draw=w=>{if(c.width!=w){c.width=w;c.height=w*.8;g.viewport(0,0,c.width,c.height)}
  g.uniform1f(u,time);g.drawArrays(g.TRIANGLES,0,3);
  if(!box.classList.contains('moving')){if(g.isContextLost()||g.getError())return still();box.classList.add('moving')}}
}
return{frame(t){if(!visible||document.hidden)return;
 if(!started){started=true;init().catch(still);return}
 const small=innerWidth<=820;if(!draw||t-last<1000/(small?15:24))return;
 if(last)time+=Math.min(t-last,150)*.00038;last=t;draw(small?400:800)}}
})();
