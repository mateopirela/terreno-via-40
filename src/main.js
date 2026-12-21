import * as THREE from 'three';
import {MapControls} from 'three/examples/jsm/controls/MapControls.js';
import {CSS2DRenderer,CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import D from './data.json';
const $=s=>document.querySelector(s),phone=Math.min(innerWidth,innerHeight)<600,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HASH=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const C1=0xf59e0b,C2=0x3b82f6,V=(x,y,z=0)=>new THREE.Vector3(x,z,-y); // east, north, up
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('#map').append(renderer.domElement);
const labels=new CSS2DRenderer();labels.domElement.className='labels';$('#map').append(labels.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.5,9000);
const SUN=new THREE.Vector3(150,235,130).normalize();
scene.fog=new THREE.Fog(0xccdbe6,650,5200);
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const dome=new THREE.Mesh(new THREE.SphereGeometry(7000,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uSun:{value:SUN},uS:{value:0}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform vec3 uSun;uniform float uS;${NOISE}
float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(q);q=q*2.03+17.;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.80,.86,.90),vec3(.20,.43,.74),pow(h,.48));
float s=max(dot(d,uSun),0.);c+=vec3(1.,.92,.75)*(pow(s,420.)*1.6+pow(s,10.)*.16);
vec2 q=d.xz/(d.y+.09)*.85;float n=fbm(q+3.1),m=fbm(q*2.7+9.);float cl=smoothstep(.5,.74,n+m*.12)*smoothstep(.015,.14,d.y);
c=mix(c,mix(vec3(.86,.89,.93),vec3(1.),smoothstep(.5,.85,n)),cl*.88);
vec3 st=mix(vec3(.95,.96,.972),vec3(.70,.80,.93),pow(h,.6));st=mix(vec3(.875,.893,.912),st,smoothstep(-.5,.02,d.y));gl_FragColor=vec4(mix(c,st,uS),1.);}`}));
scene.add(dome);
scene.add(new THREE.HemisphereLight(0xdfecff,0x93886c,1.7));
const sun=new THREE.DirectionalLight(0xfff1dc,2.5);sun.position.copy(SUN).multiplyScalar(310);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-215,right:215,top:215,bottom:-215,near:10,far:640});sun.shadow.mapSize.set(phone?2048:4096,phone?2048:4096);sun.shadow.bias=-.0005;sun.shadow.normalBias=.3;scene.add(sun);

const load=(u,srgb=true)=>new Promise((ok,no)=>new THREE.TextureLoader().load(u,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();ok(t)},undefined,no));
// tiling close-up patterns: R grass, G soil and gravel, B pavement
function detailTex(){const S=512,ch=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,S,S);return x});
 const wrap=(x,px,py,r,f)=>{for(const ox of[-S,0,S])for(const oy of[-S,0,S]){if(px+ox<-r||px+ox>S+r||py+oy<-r||py+oy>S+r)continue;x.save();x.translate(px+ox,py+oy);f();x.restore()}},g=v=>`rgb(${v|0},${v|0},${v|0})`;
 let x=ch[0];for(let i=0;i<60;i++){const px=rnd()*S,py=rnd()*S,r=30+rnd()*50,v=rnd()<.5?70:185;wrap(x,px,py,r,()=>{const q=x.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${v},${v},${v},.35)`);q.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=q;x.fillRect(-r,-r,2*r,2*r)})}
 for(let i=0;i<9000;i++){const px=rnd()*S,py=rnd()*S,a=rnd()*6.283,l=10+rnd()*18,v=30+rnd()*215;wrap(x,px,py,l,()=>{x.rotate(a);x.strokeStyle=g(v);x.globalAlpha=.75;x.lineWidth=1.4+rnd()*2;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.5,l*.18,l,0);x.stroke()})}
 x=ch[1];for(let i=0;i<90;i++){const px=rnd()*S,py=rnd()*S,r=24+rnd()*60,v=rnd()<.5?80:180;wrap(x,px,py,r,()=>{const q=x.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${v},${v},${v},.4)`);q.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=q;x.fillRect(-r,-r,2*r,2*r)})}
 for(let i=0;i<7000;i++){const px=rnd()*S,py=rnd()*S,r=i<260?5+rnd()*7:1.3+rnd()*3.2,v=55+rnd()*170,a=rnd()*3.14;wrap(x,px,py,r+2,()=>{x.rotate(a);x.fillStyle='rgba(30,30,30,.5)';x.beginPath();x.ellipse(.6,.8,r,r*.7,0,0,6.3);x.fill();x.fillStyle=g(v);x.beginPath();x.ellipse(0,0,r,r*.7,0,0,6.3);x.fill();x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.ellipse(-r*.25,-r*.2,r*.45,r*.3,0,0,6.3);x.fill()})}
 for(let i=0;i<26;i++){let px=rnd()*S,py=rnd()*S,a=rnd()*6.283;x.strokeStyle='rgba(40,40,40,.45)';x.lineWidth=.9;for(let k=0;k<26;k++){const nx=px+Math.cos(a)*7,ny=py+Math.sin(a)*7;wrap(x,px,py,10,()=>{x.beginPath();x.moveTo(0,0);x.lineTo(nx-px,ny-py);x.stroke()});px=(nx+S)%S;py=(ny+S)%S;a+=(rnd()-.5)*.9}}
 x=ch[2];for(let i=0;i<45000;i++){const v=128+(rnd()-.5)*200,z=1.5+rnd()*2.5;x.fillStyle=g(v);x.globalAlpha=.6;x.fillRect(rnd()*S,rnd()*S,z,z)}x.globalAlpha=1;
 for(let i=0;i<14;i++){let px=rnd()*S,py=rnd()*S,a=rnd()*6.283;x.strokeStyle='rgba(20,20,20,.55)';x.lineWidth=1.1;for(let k=0;k<40;k++){const nx=px+Math.cos(a)*6,ny=py+Math.sin(a)*6;wrap(x,px,py,10,()=>{x.beginPath();x.moveTo(0,0);x.lineTo(nx-px,ny-py);x.stroke()});px=(nx+S)%S;py=(ny+S)%S;a+=(rnd()-.5)*.6}}
 const out=new Uint8Array(S*S*4),d=ch.map(c=>c.getImageData(0,0,S,S).data);for(let k=0;k<3;k++){let m=0;for(let i=0;i<S*S;i++)m+=d[k][i*4];m/=S*S;for(let i=0;i<S*S;i++)out[i*4+k]=Math.max(0,Math.min(255,d[k][i*4]+127.5-m))}for(let i=0;i<S*S;i++)out[i*4+3]=255;
 const t=new THREE.DataTexture(out,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.needsUpdate=true;return t}
let tDet,tWat;
// ground material: sharp close-up detail chosen by what the photo shows, plus reflective river water
const groundMat=(map,o={})=>{const m=new THREE.MeshLambertMaterial({map,...o});m.onBeforeCompile=s=>{s.uniforms.tDet={value:tDet};s.uniforms.tWat={value:tWat};s.uniforms.uBo={value:new THREE.Vector3(...D.bo)};s.uniforms.uSun={value:SUN};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;uniform sampler2D tDet,tWat;uniform vec3 uBo,uSun;${NOISE}\nfloat wv(vec2 p){return vn(p*.09)+.5*vn(p*.23+3.)+.3*vn(p*.61+7.)+.15*vn(p*1.7);}`)
 .replace('#include <map_fragment>',`#include <map_fragment>
float dC=distance(cameraPosition,vW);vec3 c0=diffuseColor.rgb;float mx=max(c0.r,max(c0.g,c0.b)),mn=min(c0.r,min(c0.g,c0.b)),lu=dot(c0,vec3(.3,.59,.11));
float veg=smoothstep(0.,.035,c0.g-max(c0.r,c0.b)*.97),pav=(1.-veg)*smoothstep(.075,.025,mx-mn)*smoothstep(.4,.24,lu);vec3 w=vec3(veg,(1.-veg)*(1.-pav),pav);vec2 q=vW.xz;
float d0=dot(w,texture2D(tDet,q/37.+.13).rgb)-.5,d1=dot(w,texture2D(tDet,q/8.7).rgb)-.5,d2=dot(w,texture2D(tDet,q.yx/2.4+.41).rgb)-.5;
float det=d0*.55*smoothstep(420.,80.,dC)+d1*1.15*smoothstep(120.,14.,dC)+d2*1.1*smoothstep(28.,3.,dC);
c0*=1.+det;c0=mix(c0,c0*vec3(.9,1.12,.78),veg*smoothstep(70.,8.,dC)*.55);diffuseColor.rgb=c0;`)
 .replace('#include <opaque_fragment>',`vec2 wu=vec2((vW.x-uBo.x)/uBo.z,1.-(uBo.y+vW.z)/uBo.z);float wm=smoothstep(.4,.62,texture2D(tWat,wu).r);
if(wm>.001){vec2 p=vW.xz;float e=.6,h0=wv(p);vec3 n=normalize(vec3((h0-wv(p+vec2(e,0.)))*.55,1.,(h0-wv(p+vec2(0.,e)))*.55));
vec3 vd=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(n,vd),0.),4.);vec3 r=reflect(-vd,n);r.y=abs(r.y);
vec3 sk=mix(vec3(.62,.70,.76),vec3(.22,.36,.58),clamp(r.y*1.4,0.,1.));float sd=max(dot(r,uSun),0.);
vec3 wc=mix(outgoingLight*.96,sk,.05+fr*.5)+vec3(1.,.93,.8)*(pow(sd,300.)*2.2+pow(sd,22.)*.1);outgoingLight=mix(outgoingLight,wc,wm);}
#include <opaque_fragment>`)};return m};
const uvIn=(x,y,b)=>[(x-b[0])/b[2],1-(b[1]-y)/b[2]];
const planar=(g,b)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++)u.set(uvIn(p.getX(i),-p.getZ(i),b),i*2);g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
const inPoly=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const L1=D.lots['0029'],L2=D.lots['0028'],inLots=(x,y)=>inPoly(x,y,L1)||inPoly(x,y,L2);
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.05;
let OUT=[];{const r=L2.slice(0,-1),s=r.findIndex(p=>near(p,L1[0]));for(let i=0;i<r.length;i++){const p=r[(s+i)%r.length];OUT.push(p);if(near(p,L1[1]))break}OUT=OUT.concat(L1.slice(2,-1))}
const own=new THREE.Group(),veg=new THREE.Group(),around=new THREE.Group(),vegA=new THREE.Group(),block=new THREE.Group();block.visible=false;around.add(vegA);scene.add(own,veg,around,block);
const fromPx=(x,y)=>[D.bi[0]+x*D.bi[2]/3072,D.bi[1]-y*D.bi[2]/3072];

function ground(ti,to){
 const pl=(b,t,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(b[2],b[2]).rotateX(-Math.PI/2),groundMat(t));m.position.set(b[0]+b[2]/2,y,-(b[1]-b[2]/2));m.receiveShadow=true;return m};
 const o=pl(D.bo,to,-.6);o.material.polygonOffset=true;o.material.polygonOffsetFactor=2;o.material.polygonOffsetUnits=8;around.add(o,pl(D.bi,ti,0));
 const far=new THREE.Mesh(new THREE.RingGeometry(1700,6800,64,1).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0x6f7f66}));far.position.y=-2;around.add(far);
 // the two lots as a solid block, shown when the surroundings are hidden
 const sh=new THREE.Shape(OUT.map(p=>new THREE.Vector2(...p))),tm=new THREE.Mesh(planar(new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2),D.bi),groundMat(ti));tm.receiveShadow=true;
 const pos=[],col=[],H=[0,-1.2,-3.6,-9],K=[0x8a6a48,0x6b4e35,0x6b4e35,0x3b2c20].map(c=>new THREE.Color(c));
 OUT.forEach((p,i)=>{const q=OUT[(i+1)%OUT.length];for(let k=0;k<3;k++)[[p,k],[q,k],[q,k+1],[p,k],[q,k+1],[p,k+1]].forEach(([w,j])=>{pos.push(w[0],H[j],-w[1]);col.push(K[j].r,K[j].g,K[j].b)})});
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));sg.computeVertexNormals();
 block.add(tm,new THREE.Mesh(sg,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})))}

function buildings(ti,to){
 const roofs={i:[],o:[],own:[]},walls=[],ownW=[],tones=[0xd9d3c6,0xc9c4ba,0xe3dccd,0xbfb8ab,0xcfc0a8],hiT=[0xe8e4dc,0xd7dde2,0xcfd3d6,0xf0ece4,0xc8ccd0];
 const one=(h,r,tall)=>{let cx=0,cy=0;r.forEach(p=>{cx+=p[0]/r.length;cy+=p[1]/r.length});
  const mine=inLots(cx,cy),ins=r.every(p=>p[0]>D.bi[0]&&p[0]<D.bi[0]+D.bi[2]&&p[1]<D.bi[1]&&p[1]>D.bi[1]-D.bi[2]);
  const g=new THREE.ShapeGeometry(new THREE.Shape(r.map(p=>new THREE.Vector2(...p)))).rotateX(-Math.PI/2).translate(0,h,0);planar(g,ins?D.bi:D.bo);(mine?roofs.own:ins?roofs.i:roofs.o).push(g);
  const c=new THREE.Color((tall?hiT:tones)[Math.floor(rnd()*5)]),pos=[],col=[];let ar=0;r.forEach((p,i)=>{const q=r[(i+1)%r.length];ar+=p[0]*q[1]-q[0]*p[1]});const rr=ar<0?[...r].reverse():r,n=tall?Math.round(h/3.05):1;
  rr.forEach((p,i)=>{const q=rr[(i+1)%rr.length];for(let f=0;f<n;f++){const y0=h*f/n,y1=h*(f+1)/n;[[p,y0],[q,y0],[q,y1],[p,y0],[q,y1],[p,y1]].forEach(([w,y])=>{pos.push(w[0],y,-w[1]);const s=tall?(y===y1?1:.72):(y?1:.62);col.push(c.r*s,c.g*s,c.b*s)})}});
  const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));w.setAttribute('color',new THREE.Float32BufferAttribute(col,3));w.computeVertexNormals();(mine?ownW:walls).push(w)};
 D.b.forEach(([h,r])=>one(h,r,false));D.hi.forEach(([h,r])=>one(h,r,true));
 const add=(l,mat,grp)=>{if(!l.length)return;const m=new THREE.Mesh(mergeGeometries(l),mat);m.castShadow=m.receiveShadow=true;grp.add(m)};
 const R=t=>new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide}),W=()=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 add(roofs.i,R(ti),around);add(roofs.o,R(to),around);add(walls,W(),around);add(roofs.own,R(ti),own);add(ownW,W(),own)}

function leafTex(){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
 const leaf=(px,py,a,len,l)=>{x.save();x.translate(px,py);x.rotate(a);const g=x.createLinearGradient(0,0,len,0),k=v=>`rgb(${v*.9|0},${v|0},${v*.7|0})`;g.addColorStop(0,k(l*.72));g.addColorStop(1,k(l));x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.5,-len*.34,len,0);x.quadraticCurveTo(len*.5,len*.34,0,0);x.fill();x.strokeStyle='rgba(30,45,20,.3)';x.lineWidth=1.4;x.beginPath();x.moveTo(0,0);x.lineTo(len*.9,0);x.stroke();x.restore()};
 for(let s=0;s<34;s++){const a=rnd()*6.283,r=Math.sqrt(rnd())*S*.36,cx=S/2+Math.cos(a)*r,cy=S/2+Math.sin(a)*r,n=5+(rnd()*4|0),b=rnd()*6.283,l=150+rnd()*105;for(let i=0;i<n;i++)leaf(cx,cy,b+i/n*6.283+rnd()*.5,S*(.075+rnd()*.055),l*(.85+rnd()*.15))}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function crown(n,size){const pos=[],nor=[],uv=[],col=[],a=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),d=new THREE.Vector3(),nn=new THREE.Vector3();
 const lobes=[...Array(7)].map(()=>new THREE.Vector3((rnd()-.5)*1.1,(rnd()-.3)*.6,(rnd()-.5)*1.1));lobes.push(new THREE.Vector3(0,.15,0));
 for(let i=0;i<n;i++){const L=lobes[i%lobes.length];d.set(rnd()-.5,rnd()-.4,rnd()-.5).normalize();a.copy(L).addScaledVector(d,.3+rnd()*.22);
  nn.copy(d).add(u.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.9)).normalize();u.set(rnd()-.5,rnd()-.5,rnd()-.5).cross(nn).normalize();v.copy(nn).cross(u);
  const s=size*(.75+rnd()*.55),sn=a.clone().setY(a.y+.4).normalize().lerp(d,.3).normalize(),sh=Math.min(1.12,.5+(a.y+.6)*.42+(a.length()-.4)*.3)+(rnd()-.5)*.14;
  [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]].forEach(([i,j])=>{pos.push(a.x+(u.x*i+v.x*j)*s,a.y+(u.y*i+v.y*j)*s,a.z+(u.z*i+v.z*j)*s);nor.push(sn.x,sn.y,sn.z);uv.push((i+1)/2,(j+1)/2);col.push(sh,sh,sh*.96)})}
 const g=new THREE.BufferGeometry();[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]].forEach(([k,l,s])=>g.setAttribute(k,new THREE.Float32BufferAttribute(l,s)));return g}
function coreGeo(){const g=new THREE.IcosahedronGeometry(.47,1),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.28*Math.sin(x*7+y*3)*Math.cos(z*6+x*2);p.setXYZ(i,x*k*1.15,y*k*.8+.05,z*k*1.15);const s=.13+.16*(y+.47)/.94;c.push(s,s,s)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
function trunkGeo(){const l=[new THREE.CylinderGeometry(.06,.115,1,7).translate(0,.5,0)];for(let i=0;i<4;i++){const b=new THREE.CylinderGeometry(.022,.045,.75,5).translate(0,.375,0).rotateZ(.75+rnd()*.3).rotateY(i*1.57+rnd()).translate(0,.5+rnd()*.25,0);l.push(b)}return mergeGeometries(l)}
function trees(){const tex=leafTex(),lm=()=>new THREE.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide}),bark=new THREE.MeshLambertMaterial({color:0x67553f}),cm=new THREE.MeshLambertMaterial({vertexColors:true}),cg=coreGeo(),tg=trunkGeo();
 const sets={own:[[],[],[],[]],nearby:[[],[],[]],far:[[],[]]};
 D.t.forEach((t,i)=>{const d=Math.hypot(t[0],t[1]),s=t[6]?sets.own:d<240?sets.nearby:sets.far;s[i%s.length].push(t)});
 const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),c=new THREE.Color(),S=new THREE.Vector3();
 for(const k in sets)sets[k].forEach(list=>{if(!list.length)return;const n=k==='far'?(phone?40:60):k==='own'?(phone?170:420):(phone?80:150),geo=crown(n,k==='far'?.34:k==='own'?(phone?.22:.2):.23);
  const m=new THREE.InstancedMesh(geo,lm(),list.length),co=k==='far'?null:new THREE.InstancedMesh(cg,cm,list.length),tr=k==='far'?null:new THREE.InstancedMesh(tg,bark,list.length);
  list.forEach((t,i)=>{const lum=(t[3]+t[4]+t[5])/3,low=lum>66,r=t[2]*1.15,h=(low?r*.95:2.8+r*1.5)*(.85+rnd()*.35),cy=low?r*.42:h-r*.6;Q.setFromAxisAngle(Y,rnd()*6.283);
   M.compose(V(t[0],t[1],cy),Q,S.set(r*1.12,r*(low?.66:.95),r*1.12));m.setMatrixAt(i,M);const b=.92+rnd()*.3;c.setRGB(Math.min(t[3]*1.3+30,125)/255*b,Math.min(t[4]*1.32+40,150)/255*b,Math.min(t[5]*1.05+6,70)/255*b,THREE.SRGBColorSpace);m.setColorAt(i,c);
   if(co){co.setMatrixAt(i,M);co.setColorAt(i,c);M.compose(V(t[0],t[1],0),Q,S.set(r*.9,Math.max(.3,cy),r*.9));tr.setMatrixAt(i,M)}});
  m.castShadow=m.receiveShadow=k!=='far';const g=k==='own'?veg:vegA;g.add(m);if(co){co.castShadow=true;tr.castShadow=k==='own';g.add(co,tr)}})}
function grass(img){const xs=OUT.map(p=>p[0]),ys=OUT.map(p=>p[1]),s=img.width/D.bi[2],x0=Math.floor((Math.min(...xs)-D.bi[0])*s),y0=Math.floor((D.bi[1]-Math.max(...ys))*s),w=Math.ceil((Math.max(...xs)-Math.min(...xs))*s),h=Math.ceil((Math.max(...ys)-Math.min(...ys))*s);
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,x0,y0,w,h,0,0,w,h);const p=x.getImageData(0,0,w,h).data,L=[],max=phone?7000:26000;
 for(let i=0;i<max*14&&L.length<max;i++){const a=rnd()*w,b=rnd()*h,k=((b|0)*w+(a|0))*4,X=D.bi[0]+(x0+a)/s,Y=D.bi[1]-(y0+b)/s;if(p[k+1]>p[k]*.99&&p[k+1]>p[k+2]*1.1&&inLots(X,Y))L.push([X,Y,p[k],p[k+1],p[k+2]])}
 const pos=[],col=[];for(let i=0;i<11;i++){const a=rnd()*6.283,r=rnd()*.25,bx=Math.cos(a)*r,bz=Math.sin(a)*r,l=.5+rnd()*.6,t=rnd()*6.283,lean=.2+rnd()*.3,wd=.026;pos.push(bx-Math.sin(a)*wd,0,bz+Math.cos(a)*wd,bx+Math.sin(a)*wd,0,bz-Math.cos(a)*wd,bx+Math.cos(t)*lean,l,bz+Math.sin(t)*lean);col.push(.55,.55,.55,.55,.55,.55,1.2,1.2,1.1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
 const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),L.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),k=new THREE.Color();
 L.forEach((q,i)=>{const s=.4+rnd()*.8;Q.setFromAxisAngle(U,rnd()*6.283);M.compose(V(q[0],q[1]),Q,new THREE.Vector3(s*1.3,s,s*1.3));m.setMatrixAt(i,M);k.setRGB((q[2]*1.15+14)/255,(q[3]*1.28+20)/255,q[4]/255,THREE.SRGBColorSpace);m.setColorAt(i,k)});m.receiveShadow=true;veg.add(m)}

const lines=[],bnd=new THREE.Group();scene.add(bnd);
function borders(){const wall=(r,c)=>{const p=[],a=[];for(let i=0;i<r.length-1;i++){const s=r[i],e=r[i+1];[[s,0],[e,0],[e,4],[s,0],[e,4],[s,4]].forEach(([q,y])=>{p.push(q[0],y,-q[1]);a.push(y?0:1)})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('a',new THREE.Float32BufferAttribute(a,1));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,v*v*v*.34);}'}));m.renderOrder=3;
  const s=[];for(let i=0;i<r.length-1;i++)s.push(r[i][0],.3,-r[i][1],r[i+1][0],.3,-r[i+1][1]);const geo=new LineSegmentsGeometry().setPositions(s),mt=new LineMaterial({color:c,linewidth:3.2}),mg=new LineMaterial({color:c,linewidth:3.2,transparent:true,opacity:.55,depthTest:false,depthWrite:false}),l=new LineSegments2(geo,mt),lg=new LineSegments2(geo,mg);lg.renderOrder=5;lines.push(mt,mg);bnd.add(m,l,lg)};wall(L1,C1);wall(L2,C2)}
const fills={};
function lotFills(){[[1,L1,C1],[2,L2,C2]].forEach(([n,r,c])=>{const m=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(r.slice(0,-1).map(p=>new THREE.Vector2(...p)))).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0,depthWrite:false}));m.position.y=.14;m.renderOrder=2;scene.add(m);fills[n]=m})}
function floorShadow(){const xs=OUT.map(p=>p[0]),ys=OUT.map(p=>p[1]),m=80,x0=Math.min(...xs)-m,x1=Math.max(...xs)+m,y0=Math.min(...ys)-m,y1=Math.max(...ys)+m,S=2,c=document.createElement('canvas');c.width=(x1-x0)*S;c.height=(y1-y0)*S;const x=c.getContext('2d');
 x.shadowOffsetX=20000;x.shadowBlur=90;x.shadowColor='rgba(30,41,59,.42)';x.beginPath();OUT.forEach((p,i)=>{const X=(p[0]-x0)*S-20000,Y=(y1-p[1])*S;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();x.fill();
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));pl.position.set((x0+x1)/2,-9.4,-(y0+y1)/2);block.add(pl)}

// ---- units and labels
const nf=(v,d=0)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
let imperial=false;
const fmtL=m=>{const v=imperial?m*3.28084:m;return nf(v,v<100?1:0)+(imperial?' ft':' m')};
const fmtA=a=>imperial?nf(a*10.7639)+' ft²':nf(a)+' m²',fmtA2=a=>imperial?nf(a/4046.856,2)+' ac':nf(a/1e4,2)+' ha';
const tagList=[];
const mk=(cls,html,x,y,z)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;const o=new CSS2DObject(e);o.position.copy(V(x,y,z));scene.add(o);return o};
const tag=(cls,fn,x,y,z)=>{const o=mk(cls,fn(),x,y,z);o.userData.fn=fn;tagList.push(o);return o};
const mix=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],dims=[],names=[],places=[];
function tags(){const a=mix(mix(L1[0],L1[1],.52),mix(L1[12],L1[11],.52)),b=mix(mix(L1[0],L1[1],.2),mix(L2[0],L2[1],.08));
 names.push(tag('lot l1',()=>`<i></i><b>Lot 1</b><span>${fmtA(7904)}</span>`,...a,16),tag('lot l2',()=>`<i></i><b>Lot 2</b><span>${fmtA(8443)}</span>`,...b,9));
 [[31.8,mix(L1[1],L1[11])],[17,mix(L2[1],L2[3])],[21.5,mix(L1[13],L1[14])],[40,mix(L2[4],L2[5])],[300,mix(L1[0],L1[1],.76)]].forEach(([v,p])=>dims.push(tag('dim',()=>fmtL(v),...p,7)));
 [['Vía 40',-170,28,8],['Río Magdalena',330,400,4],['Gran Malecón',215,150,6],['Puerta de Oro',-215,205,20]].forEach(([t,x,y,z])=>places.push(mk('place',t,x,y,z)))}

// ---- navigation: drag moves, right-drag or two fingers turn, wheel or pinch zooms to the pointer
const ctl=new MapControls(cam,renderer.domElement);Object.assign(ctl,{enableDamping:true,dampingFactor:.1,maxPolarAngle:Math.PI/2-.02,minDistance:3,maxDistance:1700,zoomToCursor:true,rotateSpeed:.55});
let dirty=90,fly=null,zoomLeft=0,anchor=new THREE.Vector3(),spin=false,sel=0,hov=0,down=null;const wake=(n=40)=>{dirty=Math.max(dirty,n)};
const show={bnd:true,dims:true,labels:true,veg:true,ctx:HASH.ctx!=='0'},ptr={x:0,y:0,moved:false};
const R=Math.PI/180,tall=()=>innerWidth/innerHeight<.8,panel=$('#panel'),el=renderer.domElement;
const getPose=()=>{const o=cam.position.clone().sub(ctl.target),d=o.length();return{t:ctl.target.clone(),d,az:Math.atan2(-o.x,o.z),el:Math.asin(Math.min(1,o.y/d))}};
const setPose=q=>{ctl.target.copy(q.t);const c=Math.cos(q.el)*q.d;cam.position.set(q.t.x-Math.sin(q.az)*c,q.t.y+Math.sin(q.el)*q.d,q.t.z+Math.cos(q.az)*c);cam.lookAt(q.t)};
const P=(x,y,d,az,el,h=0)=>({t:V(x,y,h),d,az:az*R,el:el*R}); // az = compass direction you look toward
const VIEW={overview:()=>P(2,-26,tall()?680:440,22,40),plan:()=>P(4,8,tall()?830:455,0,89.5),lot1:()=>tall()?P(-9,12,640,52,40):P(-9,12,400,84,40),lot2:()=>tall()?P(3,-15,640,22,40):P(3,-15,400,-10,40),ground:()=>P(40,30,26,34,5,2.2)};
const viewBtns=[...document.querySelectorAll('[data-v]')],markView=k=>viewBtns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===k));
const setSpin=s=>{spin=s;$('#spin').setAttribute('aria-pressed',s);wake()};
const flyTo=(b,ms=1800)=>{setSpin(false);zoomLeft=0;const a=getPose();b.az=a.az+((b.az-a.az+Math.PI*3)%(Math.PI*2)-Math.PI);fly={a,b,s:performance.now(),ms:calm?0:ms}};
const go=(k,ms)=>{flyTo(VIEW[k](),ms);markView(k)};
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),nd=new THREE.Vector2();
const cast=(x,y)=>{const r=el.getBoundingClientRect();nd.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(nd,cam);return ray.ray.intersectPlane(plane,new THREE.Vector3())};
const hit=(x,y)=>{const p=cast(x,y);return p&&p.distanceTo(cam.position)<cam.position.distanceTo(ctl.target)*3?p:ctl.target.clone()};
const groundAt=(x,y)=>{const p=cast(x,y);return p&&p.distanceTo(cam.position)<3000?[p.x,-p.z]:null};
const zoom=(amt,x,y)=>{fly=null;markView('');anchor=x===undefined?ctl.target.clone():hit(x,y);zoomLeft=Math.max(-2.4,Math.min(2.4,zoomLeft+amt));wake()};
const toastEl=$('#toast');let tt;const toast=(s,ms=2600)=>{toastEl.textContent=s;toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toastEl.classList.remove('on'),ms)},used=()=>toastEl.classList.remove('on');

// ---- lot selection
const lotAt=g=>inPoly(g[0],g[1],L1)?1:inPoly(g[0],g[1],L2)?2:0;
const paint=()=>{for(const n of[1,2])fills[n].material.opacity=sel===n?.16:hov===n?.09:0;document.querySelectorAll('[data-lot]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.lot===sel));$('#facts').dataset.sel=sel;wake()};
const select=(n,f)=>{sel=n;paint();if(f&&n)go('lot'+n)};
document.querySelectorAll('[data-lot]').forEach(b=>b.onclick=()=>select(sel===+b.dataset.lot?0:+b.dataset.lot,true));

// ---- measuring
const M={on:false,pts:[],cur:null,objs:[],ln:[]},mLine=new LineMaterial({color:0xffffff,linewidth:2.8,depthTest:false,depthWrite:false,transparent:true}),mEdge=new LineMaterial({color:0x0f172a,linewidth:6,depthTest:false,depthWrite:false,transparent:true,opacity:.75});lines.push(mLine,mEdge);
function drawMeasure(){M.objs.forEach(o=>scene.remove(o));M.ln.forEach(l=>{scene.remove(l);l.geometry.dispose()});M.objs=[];M.ln=[];
 const pts=M.on&&M.cur&&M.pts.length?[...M.pts,M.cur]:M.pts;let tot=0;
 if(pts.length>1){const s=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]);tot+=d;s.push(a[0],.6,-a[1],b[0],.6,-b[1]);if(d>.3)M.objs.push(mk('mdim',fmtL(d),(a[0]+b[0])/2,(a[1]+b[1])/2,.8))}
  const g=new LineSegmentsGeometry().setPositions(s),e=new LineSegments2(g,mEdge),l=new LineSegments2(g,mLine);e.renderOrder=8;l.renderOrder=9;scene.add(e,l);M.ln.push(e,l)}
 M.pts.forEach(p=>M.objs.push(mk('mdot','',p[0],p[1],.6)));
 let ar=0;M.pts.forEach((p,i)=>{const q=M.pts[(i+1)%M.pts.length];ar+=p[0]*q[1]-q[0]*p[1]});ar=Math.abs(ar)/2;
 $('#mbar').hidden=!M.on&&!M.pts.length;$('#mtotal').textContent=fmtL(tot);$('#minfo').textContent=M.pts.length>2?`Enclosed area ${fmtA(ar)}`:M.on?(M.pts.length?'Click the next point':'Click the first point'):'';
 $('#mundo').hidden=!M.on||!M.pts.length;$('#mdone').hidden=!M.on;wake()}
const setMeasure=on=>{if(on&&!M.on)M.pts=[];M.on=on;M.cur=null;$('#measure').setAttribute('aria-pressed',on);el.style.cursor=on?'crosshair':'';if(on){hov=0;paint()}drawMeasure()};
$('#measure').onclick=()=>setMeasure(!M.on);$('#mdone').onclick=()=>setMeasure(false);$('#mundo').onclick=()=>{M.pts.pop();drawMeasure()};$('#mclear').onclick=()=>{M.pts=[];M.on?drawMeasure():setMeasure(false)};

// ---- pointer, wheel, keys
$('#map').addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();used();const u=e.deltaMode===1?16:e.deltaMode===2?200:1;zoom(Math.max(-.6,Math.min(.6,e.deltaY*u*(e.ctrlKey?.012:.0024))),e.clientX,e.clientY)},{capture:true,passive:false});
el.addEventListener('pointerdown',e=>{fly=null;zoomLeft=0;setSpin(false);used();down={x:e.clientX,y:e.clientY,b:e.button,c:e.ctrlKey||e.shiftKey||e.metaKey}});
addEventListener('pointerup',e=>{if(!down)return;const d=down;down=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6){markView('');return}if(d.b!==0||d.c||e.target!==el)return;const g=groundAt(e.clientX,e.clientY);
 if(M.on){if(g){M.pts.push(g);drawMeasure()}}else{const n=g?lotAt(g):0;select(n===sel?0:n,false)}});
el.addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.moved=e.pointerType==='mouse'});el.addEventListener('pointerleave',()=>{if(hov){hov=0;paint()}});
el.addEventListener('dblclick',e=>{if(M.on){M.pts.pop();setMeasure(false)}else zoom(-1,e.clientX,e.clientY)});el.addEventListener('contextmenu',e=>e.preventDefault());
$('#in').onclick=()=>zoom(-.6);$('#out').onclick=()=>zoom(.6);$('#north').onclick=()=>{const q=getPose();q.az=0;flyTo(q,800)};
viewBtns.forEach(b=>b.onclick=()=>{const v=b.dataset.v;if(v.startsWith('lot'))select(+v[3],false);go(v)});$('#spin').onclick=()=>{fly=null;setSpin(!spin)};
const help=$('#help'),setHelp=o=>{help.hidden=!o;$('#helpb').setAttribute('aria-expanded',o)};$('#helpb').onclick=e=>{e.stopPropagation();setHelp(help.hidden)};addEventListener('pointerdown',e=>{if(!help.hidden&&!help.contains(e.target)&&e.target.id!=='helpb')setHelp(false)});
const fs=$('#fs');if(!document.documentElement.requestFullscreen)fs.hidden=true;fs.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$('#share').onclick=async()=>{const q=getPose(),u=`${location.origin}${location.pathname}#p=${[q.t.x,-q.t.z,q.d,q.az/R,q.el/R,q.t.y].map(v=>+v.toFixed(1)).join(',')}`;try{await navigator.clipboard.writeText(u);setHelp(false);toast('Link to this view copied')}catch{history.replaceState(null,'',u);toast('Link to this view is in the address bar')}};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase(),v=['overview','plan','ground'][+k-1];if(v){if(v.startsWith('lot'))select(+v[3],false);go(v)}else if(k==='+'||k==='=')zoom(-.45);else if(k==='-')zoom(.45);else if(k==='m')setMeasure(!M.on);else if(k==='escape'){setHelp(false);if(M.on)setMeasure(false)}});
ctl.addEventListener('change',()=>wake(3));

// ---- panel: layers, units, collapse
function refresh(){document.querySelectorAll('[data-a]').forEach(e=>{const a=+e.dataset.a;e.innerHTML=`${fmtA(a)}<small>${fmtA2(a)}</small>`});document.querySelectorAll('[data-l]').forEach(e=>e.textContent=fmtL(+e.dataset.l));
 document.querySelectorAll('[data-r]').forEach(e=>{const [a,b]=e.dataset.r.split(',').map(Number),k=imperial?3.28084:1;e.textContent=`${nf(a*k)}–${nf(b*k)} ${imperial?'ft':'m'}`});
 document.querySelectorAll('[data-a1]').forEach(e=>e.textContent=fmtA(+e.dataset.a1));$('#total').textContent=fmtA(16347);$('#total2').textContent=fmtA2(16347);tagList.forEach(o=>o.element.innerHTML=o.userData.fn());lastScale='';drawMeasure()}
document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{imperial=b.dataset.unit==='ft';document.querySelectorAll('[data-unit]').forEach(x=>x.setAttribute('aria-pressed',x===b));refresh()});
const apply=()=>{bnd.visible=show.bnd;veg.visible=vegA.visible=show.veg;around.visible=show.ctx;block.visible=!show.ctx;dome.material.uniforms.uS.value=show.ctx?0:1;scene.fog.near=show.ctx?650:8000;scene.fog.far=show.ctx?5200:9000;document.body.classList.toggle('ctx',show.ctx);document.querySelectorAll('[data-layer]').forEach(b=>b.setAttribute('aria-pressed',show[b.dataset.layer]));renderer.shadowMap.needsUpdate=true;wake()};
document.querySelectorAll('[data-layer]').forEach(b=>b.onclick=()=>{const k=b.dataset.layer;show[k]=!show[k];apply()});
const size=()=>{const w=innerWidth,h=innerHeight;renderer.setSize(w,h);labels.setSize(w,h);cam.aspect=w/h;if(HASH.clean)cam.clearViewOffset();else if(w>900)cam.setViewOffset(w,h,-150,0,w,h);else if(w<=720)cam.setViewOffset(w,h,0,-Math.round(h*.09),w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();lines.forEach(m=>m.resolution.set(w,h));wake()};addEventListener('resize',size);
$('#collapse').onclick=()=>{const c=panel.classList.toggle('collapsed');$('#collapse').setAttribute('aria-expanded',!c)};

// ---- frame
let last=performance.now(),lastScale='';const needle=$('#north svg'),sb=$('#scale i'),sbl=$('#scale span');
function scaleBar(q){const mpp=2*q.d*Math.tan(cam.fov*R/2)/innerHeight,u=imperial?.3048:1,max=120*mpp/u;let L=1;for(const s of[1,2,5,10,20,50,100,200,500,1000,2000])if(s<=max)L=s;const w=Math.round(L*u/mpp),key=L+'|'+w+imperial;if(key!==lastScale){lastScale=key;sb.style.width=w+'px';sbl.textContent=nf(L)+(imperial?' ft':' m')}}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(60,t-last);last=t;
 if(fly){const k=fly.ms?Math.min(1,(performance.now()-fly.s)/fly.ms):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,{a,b}=fly;setPose({t:a.t.clone().lerp(b.t,e),d:Math.exp(Math.log(a.d)+(Math.log(b.d)-Math.log(a.d))*e),az:a.az+(b.az-a.az)*e,el:a.el+(b.el-a.el)*e});if(k===1)fly=null;wake()}
 else if(Math.abs(zoomLeft)>.001){const st=zoomLeft*(1-Math.exp(-dt*.012));zoomLeft-=st;const d=cam.position.distanceTo(ctl.target),s=Math.max(3,Math.min(1700,d*Math.exp(st)))/d;cam.position.sub(anchor).multiplyScalar(s).add(anchor);ctl.target.sub(anchor).multiplyScalar(s).add(anchor);wake()}
 if(spin){const q=getPose();q.az+=dt*.00011;setPose(q);wake()}
 const lim=show.ctx?900:170;ctl.target.x=Math.max(-lim,Math.min(lim,ctl.target.x));ctl.target.z=Math.max(-lim,Math.min(lim,ctl.target.z));ctl.target.y=Math.max(0,Math.min(ctl.target.y,20));ctl.update();if(cam.position.y<1.4){cam.position.y=1.4;cam.lookAt(ctl.target)}
 if(ptr.moved&&!down){ptr.moved=false;const g=groundAt(ptr.x,ptr.y);if(M.on){M.cur=g;drawMeasure()}else{const n=g?lotAt(g):0;if(n!==hov){hov=n;el.style.cursor=n?'pointer':'';paint()}}}
 if(dirty-->0){const q=getPose();cam.near=Math.max(.15,Math.min(5,cam.position.y*.05));cam.updateProjectionMatrix();dims.forEach(o=>o.visible=show.dims&&q.d>70&&q.d<750);names.forEach(o=>o.visible=show.labels&&q.d>50);places.forEach(o=>o.visible=show.ctx&&show.labels&&q.d>120);
  needle.style.transform=`rotate(${-q.az/R}deg)`;scaleBar(q);renderer.render(scene,cam);labels.render(scene,cam)}else dirty=0}
(async()=>{const [ti,to,tw]=await Promise.all([load('inner.jpg'),load('outer.jpg'),load('water.png',false)]);tDet=detailTex();tWat=tw;
 D.b.push([7,[[2040,1045],[2325,1245],[2290,1310],[2003,1095]].map(p=>fromPx(...p))]); // malecón building missing from the city footprints
 ground(ti,to);floorShadow();buildings(ti,to);trees();grass(ti.image);borders();lotFills();tags();
 if(HASH.clean)document.body.classList.add('clean');
 size();apply();refresh();
 if(HASH.p)setPose(P(...HASH.p.split(',').map(Number)));else if(HASH.v&&VIEW[HASH.v]){setPose(VIEW[HASH.v]());markView(HASH.v);if(HASH.v.startsWith('lot'))select(+HASH.v[3],false)}else if(calm){setPose(VIEW.overview());markView('overview')}else{setPose(P(0,0,1500,-30,62));go('overview',3600)}
 if(!HASH.p&&!HASH.v)setTimeout(()=>toast(matchMedia('(pointer:coarse)').matches?'One finger moves · two fingers rotate and zoom':'Drag to move · scroll to zoom · right-drag to rotate',7000),calm?300:3600);
 renderer.shadowMap.needsUpdate=true;$('#load').remove();window.__v={cam,ctl,renderer,go,zoom,getPose,setPose,P,M,select};requestAnimationFrame(frame)})().catch(e=>{$('#load').textContent='This browser could not open the 3D view.';console.error(e)});
