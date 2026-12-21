import * as THREE from 'three';
import {MapControls} from 'three/examples/jsm/controls/MapControls.js';
import {CSS2DRenderer,CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import {LineSegments2} from 'three/examples/jsm/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import D from './data2.json';
import innerURL from './land.jpg';
const $=s=>document.querySelector(s),phone=Math.min(innerWidth,innerHeight)<600,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const HASH=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const C1=0xffd23f,C2=0x4fe0ff,V=(x,y,z=0)=>new THREE.Vector3(x,z,-y); // east, north, up
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
$('#map').append(renderer.domElement);
const labels=new CSS2DRenderer();labels.domElement.className='labels';$('#map').append(labels.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.5,9000);
const SUN=new THREE.Vector3(150,235,130).normalize();
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const dome=new THREE.Mesh(new THREE.SphereGeometry(7000,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uSun:{value:SUN}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform vec3 uSun;${NOISE}
float fbm(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(q);q=q*2.03+17.;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.80,.86,.90),vec3(.20,.43,.74),pow(h,.48));c=mix(vec3(.40,.47,.54),c,smoothstep(-.55,0.,d.y));
float s=max(dot(d,uSun),0.);c+=vec3(1.,.92,.75)*(pow(s,420.)*1.6+pow(s,10.)*.16);
vec2 q=d.xz/(d.y+.09)*.85;float n=fbm(q+3.1),m=fbm(q*2.7+9.);float cl=smoothstep(.5,.74,n+m*.12)*smoothstep(.015,.14,d.y);
c=mix(c,mix(vec3(.86,.89,.93),vec3(1.),smoothstep(.5,.85,n)),cl*.88);gl_FragColor=vec4(c,1.);}`}));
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
let tDet;
// ground material: sharp close-up detail chosen by what the photo shows, plus reflective river water
const groundMat=(map,o={})=>{const m=new THREE.MeshLambertMaterial({map,...o});m.onBeforeCompile=s=>{s.uniforms.tDet={value:tDet};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;uniform sampler2D tDet;${NOISE}\nfloat wv(vec2 p){return vn(p*.09)+.5*vn(p*.23+3.)+.3*vn(p*.61+7.)+.15*vn(p*1.7);}`)
 .replace('#include <map_fragment>',`#include <map_fragment>
float dC=distance(cameraPosition,vW);vec3 c0=diffuseColor.rgb;float mx=max(c0.r,max(c0.g,c0.b)),mn=min(c0.r,min(c0.g,c0.b)),lu=dot(c0,vec3(.3,.59,.11));
float veg=smoothstep(0.,.035,c0.g-max(c0.r,c0.b)*.97),pav=(1.-veg)*smoothstep(.075,.025,mx-mn)*smoothstep(.4,.24,lu);vec3 w=vec3(veg,(1.-veg)*(1.-pav),pav);vec2 q=vW.xz;
float d0=dot(w,texture2D(tDet,q/37.+.13).rgb)-.5,d1=dot(w,texture2D(tDet,q/8.7).rgb)-.5,d2=dot(w,texture2D(tDet,q.yx/2.4+.41).rgb)-.5;
float det=d0*.55*smoothstep(420.,80.,dC)+d1*1.15*smoothstep(120.,14.,dC)+d2*1.1*smoothstep(28.,3.,dC);
c0*=1.+det;c0=mix(c0,c0*vec3(.9,1.12,.78),veg*smoothstep(70.,8.,dC)*.55);diffuseColor.rgb=c0;`)};return m};
const uvIn=(x,y,b)=>[(x-b[0])/b[2],1-(b[1]-y)/b[3]];
const planar=(g,b)=>{const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++)u.set(uvIn(p.getX(i),-p.getZ(i),b),i*2);g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
const inPoly=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>y)!==(r[j][1]>y)&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const L1=D.lots['0029'],L2=D.lots['0028'],inLots=(x,y)=>inPoly(x,y,L1)||inPoly(x,y,L2);
const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.05;
let OUT=[];{const r=L2.slice(0,-1),s=r.findIndex(p=>near(p,L1[0]));for(let i=0;i<r.length;i++){const p=r[(s+i)%r.length];OUT.push(p);if(near(p,L1[1]))break}OUT=OUT.concat(L1.slice(2,-1))}
const around=new THREE.Group(),own=new THREE.Group();scene.add(around,own);

function ground(ti){
 const sh=new THREE.Shape(OUT.map(p=>new THREE.Vector2(...p))),tm=new THREE.Mesh(planar(new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2),D.bi),groundMat(ti));tm.receiveShadow=true;
 const pos=[],col=[],H=[0,-1.2,-3.6,-9],K=[0x8a6a48,0x6b4e35,0x6b4e35,0x3b2c20].map(c=>new THREE.Color(c));
 OUT.forEach((p,i)=>{const q=OUT[(i+1)%OUT.length];for(let k=0;k<3;k++)[[p,k],[q,k],[q,k+1],[p,k],[q,k+1],[p,k+1]].forEach(([w,j])=>{pos.push(w[0],H[j],-w[1]);col.push(K[j].r,K[j].g,K[j].b)})});
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));sg.computeVertexNormals();
 scene.add(tm,new THREE.Mesh(sg,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})))}

function buildings(ti){const roofs=[],walls=[],tones=[0xd9d3c6,0xc9c4ba,0xe3dccd,0xbfb8ab,0xcfc0a8];
 for(const [h,r] of D.b){roofs.push(planar(new THREE.ShapeGeometry(new THREE.Shape(r.map(p=>new THREE.Vector2(...p)))).rotateX(-Math.PI/2).translate(0,h,0),D.bi));
  const c=new THREE.Color(tones[Math.floor(rnd()*5)]),pos=[],col=[];let ar=0;r.forEach((p,i)=>{const q=r[(i+1)%r.length];ar+=p[0]*q[1]-q[0]*p[1]});const rr=ar<0?[...r].reverse():r;
  rr.forEach((p,i)=>{const q=rr[(i+1)%rr.length];[[p,0],[q,0],[q,h],[p,0],[q,h],[p,h]].forEach(([w,y])=>{pos.push(w[0],y,-w[1]);const s=y?1:.62;col.push(c.r*s,c.g*s,c.b*s)})});
  const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));w.setAttribute('color',new THREE.Float32BufferAttribute(col,3));w.computeVertexNormals();walls.push(w)}
 if(!roofs.length)return;const a=new THREE.Mesh(mergeGeometries(roofs),new THREE.MeshLambertMaterial({map:ti,side:THREE.DoubleSide})),b=new THREE.Mesh(mergeGeometries(walls),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));a.castShadow=a.receiveShadow=b.castShadow=b.receiveShadow=true;own.add(a,b)}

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
  m.castShadow=m.receiveShadow=k!=='far';const g=k==='own'?own:around;g.add(m);if(co){co.castShadow=true;tr.castShadow=k==='own';g.add(co,tr)}})}
function grass(img){const xs=OUT.map(p=>p[0]),ys=OUT.map(p=>p[1]),s=img.width/D.bi[2],x0=Math.floor((Math.min(...xs)-D.bi[0])*s),y0=Math.floor((D.bi[1]-Math.max(...ys))*s),w=Math.ceil((Math.max(...xs)-Math.min(...xs))*s),h=Math.ceil((Math.max(...ys)-Math.min(...ys))*s);
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,x0,y0,w,h,0,0,w,h);const p=x.getImageData(0,0,w,h).data,L=[],max=phone?7000:26000;
 for(let i=0;i<max*14&&L.length<max;i++){const a=rnd()*w,b=rnd()*h,k=((b|0)*w+(a|0))*4,X=D.bi[0]+(x0+a)/s,Y=D.bi[1]-(y0+b)/s;if(p[k+1]>p[k]*.99&&p[k+1]>p[k+2]*1.1&&inLots(X,Y))L.push([X,Y,p[k],p[k+1],p[k+2]])}
 const pos=[],col=[];for(let i=0;i<11;i++){const a=rnd()*6.283,r=rnd()*.25,bx=Math.cos(a)*r,bz=Math.sin(a)*r,l=.5+rnd()*.6,t=rnd()*6.283,lean=.2+rnd()*.3,wd=.026;pos.push(bx-Math.sin(a)*wd,0,bz+Math.cos(a)*wd,bx+Math.sin(a)*wd,0,bz-Math.cos(a)*wd,bx+Math.cos(t)*lean,l,bz+Math.sin(t)*lean);col.push(.55,.55,.55,.55,.55,.55,1.2,1.2,1.1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));
 const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),L.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),k=new THREE.Color();
 L.forEach((q,i)=>{const s=.4+rnd()*.8;Q.setFromAxisAngle(U,rnd()*6.283);M.compose(V(q[0],q[1]),Q,new THREE.Vector3(s*1.3,s,s*1.3));m.setMatrixAt(i,M);k.setRGB((q[2]*1.15+14)/255,(q[3]*1.28+20)/255,q[4]/255,THREE.SRGBColorSpace);m.setColorAt(i,k)});m.receiveShadow=true;own.add(m)}

const lines=[];
function borders(){const wall=(r,c)=>{const p=[],a=[];for(let i=0;i<r.length-1;i++){const s=r[i],e=r[i+1];[[s,0],[e,0],[e,4],[s,0],[e,4],[s,4]].forEach(([q,y])=>{p.push(q[0],y,-q[1]);a.push(y?0:1)})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('a',new THREE.Float32BufferAttribute(a,1));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,v*v*v*.34);}'}));m.renderOrder=3;
  const s=[];for(let i=0;i<r.length-1;i++)s.push(r[i][0],.3,-r[i][1],r[i+1][0],.3,-r[i+1][1]);const geo=new LineSegmentsGeometry().setPositions(s),mt=new LineMaterial({color:c,linewidth:3.4}),mg=new LineMaterial({color:c,linewidth:3.4,transparent:true,opacity:.55,depthTest:false,depthWrite:false}),l=new LineSegments2(geo,mt),lg=new LineSegments2(geo,mg);lg.renderOrder=5;lines.push(mt,mg);scene.add(m,l,lg)};wall(L1,C1);wall(L2,C2)}
const tag=(cls,html,x,y,z)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;const o=new CSS2DObject(e);o.position.copy(V(x,y,z));scene.add(o);return o};
const mix=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],dims=[],names=[];
function tags(){const a=mix(mix(L1[0],L1[1],.52),mix(L1[12],L1[11],.52)),b=mix(mix(L1[0],L1[1],.2),mix(L2[0],L2[1],.08));
 names.push(tag('lot','<b>Lote 1</b><span>7.904 m²</span>',...a,16),tag('lot','<b>Lote 2</b><span>8.443 m²</span>',...b,9));
 dims.push(tag('dim','31,8 m',...mix(L1[1],L1[11]),7),tag('dim','17 m',...mix(L2[1],L2[3]),7),tag('dim','21,5 m',...mix(L1[13],L1[14]),7),tag('dim','40 m',...mix(L2[4],L2[5]),7),tag('dim','300 m',...mix(L1[0],L1[1],.76),7));}

// ---- navigation: drag moves, right-drag or two fingers turn, wheel or pinch zooms to the pointer
const ctl=new MapControls(cam,renderer.domElement);Object.assign(ctl,{enableDamping:true,dampingFactor:.1,maxPolarAngle:Math.PI/2-.02,minDistance:3,maxDistance:900,zoomToCursor:true,rotateSpeed:.55});
let dirty=90,fly=null,zoomLeft=0,anchor=new THREE.Vector3(),spin=false;const wake=(n=40)=>{dirty=Math.max(dirty,n)};
const R=Math.PI/180,tall=()=>innerWidth/innerHeight<.8;
const getPose=()=>{const o=cam.position.clone().sub(ctl.target),d=o.length();return{t:ctl.target.clone(),d,az:Math.atan2(-o.x,o.z),el:Math.asin(Math.min(1,o.y/d))}};
const setPose=q=>{ctl.target.copy(q.t);const c=Math.cos(q.el)*q.d;cam.position.set(q.t.x-Math.sin(q.az)*c,q.t.y+Math.sin(q.el)*q.d,q.t.z+Math.cos(q.az)*c);cam.lookAt(q.t)};
const P=(x,y,d,az,el,h=0)=>({t:V(x,y,h),d,az:az*R,el:el*R}); // az = compass direction you look toward
const VIEW={all:()=>P(2,-26,tall()?590:440,22,40),l1:()=>P(-14,8,tall()?340:225,112,30),l2:()=>P(22,8,tall()?340:225,-50,32),walk:()=>P(40,30,26,34,5,2.2)};
const flyTo=(b,ms=2200)=>{setSpin(false);zoomLeft=0;const a=getPose();b.az=a.az+((b.az-a.az+Math.PI*3)%(Math.PI*2)-Math.PI);fly={a,b,s:performance.now(),ms:calm?0:ms}};
const go=(k,ms)=>flyTo(VIEW[k](),ms);
const setSpin=s=>{spin=s;$('#spin').setAttribute('aria-pressed',s);wake()};
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),nd=new THREE.Vector2();
const hit=(x,y)=>{const r=renderer.domElement.getBoundingClientRect();nd.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(nd,cam);const p=ray.ray.intersectPlane(plane,new THREE.Vector3());return p&&p.distanceTo(cam.position)<cam.position.distanceTo(ctl.target)*3?p:ctl.target.clone()};
const zoom=(amt,x,y)=>{fly=null;anchor=x===undefined?ctl.target.clone():hit(x,y);zoomLeft=Math.max(-2.4,Math.min(2.4,zoomLeft+amt));wake()};
const hint=$('#hint'),used=()=>hint.classList.add('off');if(matchMedia('(pointer:coarse)').matches)hint.textContent='Un dedo mueve · dos dedos giran y acercan';
$('#map').addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();used();const u=e.deltaMode===1?16:e.deltaMode===2?200:1;zoom(Math.max(-.6,Math.min(.6,e.deltaY*u*(e.ctrlKey?.012:.0024))),e.clientX,e.clientY)},{capture:true,passive:false});
const el=renderer.domElement;el.addEventListener('dblclick',e=>zoom(-1,e.clientX,e.clientY));el.addEventListener('pointerdown',()=>{fly=null;zoomLeft=0;setSpin(false);used()});el.addEventListener('contextmenu',e=>e.preventDefault());
$('#in').onclick=()=>zoom(-.6);$('#out').onclick=()=>zoom(.6);$('#north').onclick=()=>{const q=getPose();q.az=0;flyTo(q,900)};
addEventListener('keydown',e=>{if(e.key==='+'||e.key==='=')zoom(-.45);if(e.key==='-')zoom(.45)});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>go(b.dataset.v));$('#spin').onclick=()=>{fly=null;setSpin(!spin)};
ctl.addEventListener('change',()=>wake(3));
const size=()=>{const w=innerWidth,h=innerHeight;renderer.setSize(w,h);labels.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();lines.forEach(m=>m.resolution.set(w,h));wake()};addEventListener('resize',size);
let last=performance.now();const needle=$('#north svg');
function frame(t){requestAnimationFrame(frame);const dt=Math.min(60,t-last);last=t;
 if(fly){const k=fly.ms?Math.min(1,(performance.now()-fly.s)/fly.ms):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,{a,b}=fly;setPose({t:a.t.clone().lerp(b.t,e),d:Math.exp(Math.log(a.d)+(Math.log(b.d)-Math.log(a.d))*e),az:a.az+(b.az-a.az)*e,el:a.el+(b.el-a.el)*e});if(k===1)fly=null;wake()}
 else if(Math.abs(zoomLeft)>.001){const st=zoomLeft*(1-Math.exp(-dt*.012));zoomLeft-=st;const d=cam.position.distanceTo(ctl.target),s=Math.max(3,Math.min(900,d*Math.exp(st)))/d;cam.position.sub(anchor).multiplyScalar(s).add(anchor);ctl.target.sub(anchor).multiplyScalar(s).add(anchor);wake()}
 if(spin){const q=getPose();q.az+=dt*.00011;setPose(q);wake()}
 ctl.target.x=Math.max(-170,Math.min(170,ctl.target.x));ctl.target.z=Math.max(-170,Math.min(170,ctl.target.z));ctl.target.y=Math.max(0,Math.min(ctl.target.y,20));ctl.update();if(cam.position.y<1.4){cam.position.y=1.4;cam.lookAt(ctl.target)}
 if(dirty-->0){const q=getPose();cam.near=Math.max(.15,Math.min(5,cam.position.y*.05));cam.updateProjectionMatrix();dims.forEach(o=>o.visible=q.d>70&&q.d<750);names.forEach(o=>o.visible=q.d>50&&q.d<1300);
  needle.style.transform=`rotate(${-q.az/R}deg)`;renderer.render(scene,cam);labels.render(scene,cam)}else dirty=0}
(async()=>{const ti=await load(innerURL);tDet=detailTex();
 ground(ti);buildings(ti);trees();grass(ti.image);borders();tags();size();
 if(HASH.p){const a=HASH.p.split(',').map(Number);setPose(P(...a))}else if(HASH.v)setPose(VIEW[HASH.v]());else if(calm)setPose(VIEW.all());else{setPose(P(0,0,880,-40,64));go('all',3800)}
 if(HASH.v||HASH.p)used();
 renderer.shadowMap.needsUpdate=true;$('#load').remove();window.__v={cam,ctl,renderer,go,zoom,getPose,setPose,P};requestAnimationFrame(frame)})().catch(e=>{$('#load').textContent='No se pudo abrir el 3D en este navegador.';console.error(e)});
