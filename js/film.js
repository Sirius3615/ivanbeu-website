/* The opening film: real devices in a quiet studio. Scroll position drives film time t (0 to END).
   Every move is a keyframe track in K, every screen change a row in CUTS or SHOWN. */
import * as T from './vendor/three.module.min.js';
const END=10.2;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion: reduce)');
let R;const cv=$('#c');try{R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){document.documentElement.classList.add('nogl');throw e}
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.05,60);cam.position.z=10;

/* ---------- the studio: only softboxes, seen as reflections ---------- */
{const e=new T.Scene();e.background=new T.Color(.012,.012,.013);
 const box=(i,x,y,z,w,h,warm=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i*(1+warm*.06),i,i*(1-warm*.1)),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
 box(16,-7,1.5,2.5,1.5,9,1);box(7,-6,2,-5,4,6);box(20,7.5,.5,1,.55,10);box(5,4,1,-7,5,5);box(9,0,8,1,8,2.4,1);box(1.1,2.5,1,9,5,7);box(1.6,0,-7,2,9,3);
 const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(e,.012).texture}

/* ---------- devices ---------- */
const rr=(w,h,r,n=2.25)=>{const s=new T.Shape(),k=[],q=16,a=w/2-r,b=h/2-r;const c=(cx,cy,f)=>{for(let i=0;i<=q;i++){const t=f+i/q*Math.PI/2,C=Math.cos(t),S=Math.sin(t);k.push([cx+Math.sign(C)*Math.abs(C)**(2/n)*r,cy+Math.sign(S)*Math.abs(S)**(2/n)*r])}};c(a,b,0);c(-a,b,Math.PI/2);c(-a,-b,Math.PI);c(a,-b,Math.PI*1.5);s.moveTo(...k[0]);k.slice(1).forEach(p=>s.lineTo(...p));s.closePath();return s};
const solid=(w,h,d,r,b,m)=>{const g=new T.ExtrudeGeometry(rr(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:6});g.translate(0,0,-d/2+b);
 // smooth the outline so highlights run cleanly along the frame
 const p=g.attributes.position,n=g.attributes.normal,map={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(4)).join();(map[k]??=[]).push(i)}
 for(const k in map){const L=map[k];const N=L.map(i=>new T.Vector3().fromBufferAttribute(n,i));L.forEach((i,a)=>{const s=new T.Vector3();N.forEach(v=>{if(v.dot(N[a])>.72)s.add(v)});s.normalize();n.setXYZ(i,s.x,s.y,s.z)})}
 return new T.Mesh(g,m)};
const flat=(w,h,r)=>{const g=new T.ShapeGeometry(rr(w,h,r)),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g};
const metal=(c,r=.27)=>new T.MeshStandardMaterial({color:c,metalness:1,roughness:r});
const black=new T.MeshStandardMaterial({color:0x020202,roughness:.12,metalness:0});
const FIRST=['home','live','nms'],LATER=['cab','bsn'],
 // screens for the supporting devices, which only wide windows show
 WIDE=['week','menza','wallet','focus','stop','trip','lines','bus','rack','ports','cab2','sum'];
const tl=new T.TextureLoader(),tex={},load=k=>tl.loadAsync(window.SHOTS?.[k]||`/assets/film/${k}.jpg`).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;R.initTexture(t);tex[k]=t});
const ready=Promise.all(FIRST.map(load));
const screenMat=()=>new T.ShaderMaterial({uniforms:{a:{value:null},b:{value:null},p:{value:0},on:{value:0},w:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D a,b;uniform float p,on,w;
 void main(){vec3 A,B,c;float e=p;
  {float x=u.x+e*1.04;A=texture2D(a,vec2(min(x+e*-.7,1.),u.y)).rgb*(1.-.45*e);B=texture2D(b,vec2(clamp(x-1.04,0.,1.),u.y)).rgb;c=x<1.04?A:B;}
  c*=on;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`});
const gloss=()=>new T.MeshStandardMaterial({color:0,roughness:.06,metalness:0,transparent:true,blending:T.AdditiveBlending,depthWrite:false,envMap:scene.environment,envMapIntensity:.17});
const PW=1.437,PH=3;
/* the back: satin glass panel, raised camera plate, three lenses, flash and microphone */
const lensM=[new T.MeshStandardMaterial({color:0x050506,roughness:.18,metalness:0}),new T.MeshStandardMaterial({color:0x0b0f1d,roughness:.04,metalness:.35}),new T.MeshStandardMaterial({color:0x010102,roughness:.03,metalness:0}),new T.MeshStandardMaterial({color:0xf0e6cf,roughness:.5,metalness:0})];
const back=(g,tone)=>{const b=new T.Group();b.rotation.y=Math.PI;b.position.z=-.083;const body=new T.Color(tone).lerp(new T.Color(0x3a3a3c),.55);
 const panel=new T.Mesh(flat(PW-.05,PH-.05,.212),new T.MeshStandardMaterial({color:body,roughness:.42,metalness:.25}));panel.position.z=.0012;b.add(panel);
 const plate=solid(.66,.68,.05,.17,.014,new T.MeshStandardMaterial({color:body.clone().multiplyScalar(1.12),roughness:.22,metalness:.35}));plate.position.set(-.33,1.09,.02);b.add(plate);
 const disc=(x,y,r,h,z,m)=>{const c=new T.Mesh(new T.CylinderGeometry(r,r,h,48),m);c.rotation.x=Math.PI/2;c.position.set(x,y,z+h/2);b.add(c)};
 for(const[x,y]of[[-.485,1.25],[-.485,.93],[-.18,1.09]]){disc(x,y,.142,.03,.043,metal(tone,.2));disc(x,y,.122,.004,.0715,lensM[0]);disc(x,y,.074,.003,.0745,lensM[1]);disc(x,y,.034,.002,.0768,lensM[2])}
 disc(-.18,1.31,.04,.006,.044,lensM[3]);disc(-.18,.87,.012,.005,.044,lensM[0]);g.add(b)};
const phone=(tone)=>{const g=new T.Group(),m=metal(tone);g.add(solid(PW,PH,.166,.235,.026,m));
 const glass=new T.Mesh(flat(PW-.03,PH-.03,.222),black);glass.position.z=.0835;g.add(glass);
 const s=new T.Mesh(flat(PW-.088,PH-.088,.195),screenMat());s.position.z=.0845;g.add(s);
 const o=new T.Mesh(flat(PW-.03,PH-.03,.222),gloss());o.position.z=.0865;o.renderOrder=3;g.add(o);
 for(const[x,y,h]of[[-1,.78,.13],[-1,.5,.24],[-1,.19,.24],[1,.42,.4]]){const b=solid(.03,h,.07,.014,.006,m);b.position.set(x*(PW/2+.006),y,0);g.add(b)}
 for(const y of[1.18,-1.18])for(const x of[-1,1]){const l=new T.Mesh(new T.BoxGeometry(.003,.022,.166),new T.MeshStandardMaterial({color:0x3a3937,roughness:.6}));l.position.set(x*PW/2,y,0);g.add(l)}
 back(g,tone);
 g.userData={s:s.material.uniforms,o:o.material};scene.add(g);return g};
const main=phone(0xa7a29b),side=phone(0x56565a);
const display=()=>{const g=new T.Group(),w=4.3,h=w*.625;g.add(solid(w+.09,h+.09,.09,.09,.018,metal(0x8b8a88,.3)));const k=new T.Mesh(flat(w+.05,h+.05,.075),black);k.position.z=.046;g.add(k);const s=new T.Mesh(flat(w,h,.05),screenMat());s.position.z=.047;g.add(s);const o=new T.Mesh(flat(w+.05,h+.05,.075),gloss());o.position.z=.05;o.renderOrder=3;g.add(o);g.userData={s:s.material.uniforms,o:o.material};scene.add(g);return g};
const disp=display();
/* supporting cast for wide windows: [device, side, how far out, first screen, next screen] */
const crew=[[-1,1,'week','stop'],[1,1,'menza','trip'],[-1,2,'wallet','lines'],[1,2,'focus','bus']].map(([d,n,a,b],i)=>({g:phone([0x56565a,0xc9c5be,0x7d8088,0x8b8a88][i]),d,n,a,b}));
const wings=[[-1,'ports','cab2'],[1,'rack','sum']].map(([d,a,b])=>({g:display(),d,a,b}));
const sw2=new T.Group();sw2.visible=false;scene.add(sw2);let parts2=[];
/* the Wawe switch, from its original part files (hundredths of a millimetre, front faces -z) */
const sw=new T.Group();sw.visible=false;scene.add(sw);let parts=[],led;
const buildSwitch=async()=>{const D=window.SWITCH||await(await fetch('/assets/film/switch.json')).json();
 const geo=b=>{const q=new Int16Array(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(q,v=>v*.000256),3));g.rotateY(Math.PI);g.computeVertexNormals();
  const p=g.attributes.position,n=g.attributes.normal,m={};for(let i=0;i<p.count;i++)(m[[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()]??=[]).push(i);
  for(const k in m){const L=m[k],N=L.map(i=>new T.Vector3().fromBufferAttribute(n,i));L.forEach((i,a)=>{const s=new T.Vector3();N.forEach(v=>{if(v.dot(N[a])>.8)s.add(v)});s.normalize();n.setXYZ(i,s.x,s.y,s.z)})}return g};
 const plastic=(c,r)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:0,side:T.DoubleSide});
 // [part, resting depth, exploded offset]
 parts=[['cover',4.7,1.5,plastic(0xe9e7e2,.42)],['top',8.3,.5,plastic(0xf1efeb,.36)],['bottom',6.15,-.12,plastic(0x9d9b97,.5)],['house',-19.55,-1.1,plastic(0x2b2b2d,.46)]].map(([k,z,x,m])=>{const o=new T.Mesh(geo(D[k]),m);sw.add(o);return{o,z:z*.0256,x}});
 // the cover's part file has coarse corners, so its face is redrawn smooth at the same size: 82 mm, 11 mm corners, 24.4 x 53 mm opening
 const mm=.0256,face=rr(80*mm,80*mm,10*mm,2);face.holes.push(new T.Path(rr(26.4*mm,55*mm,1.2*mm,2).getPoints().map(p=>new T.Vector2(p.x-.2*mm,p.y-.3*mm))));
 const fg=new T.ExtrudeGeometry(face,{depth:7*mm,bevelEnabled:true,bevelSize:mm,bevelThickness:mm,bevelSegments:5});fg.translate(0,0,-4*mm);const front=new T.Mesh(fg,plastic(0xe9e7e2,.42));parts[0].o.add(front);parts[0].o.scale.set(.985,.985,1);front.scale.set(1/.985,1/.985,1);front.position.z=.004;
 led=new T.Mesh(new T.CircleGeometry(.021,24),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));led.position.set(0,-8.22*.0256,.045);parts[1].o.add(led);
 parts2=parts.map(p=>{const o=p.o.clone();sw2.add(o);return{...p,o}})};
/* soft shadow on the backdrop when the studio is bright */
const sh=(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');g.filter='blur(16px)';g.fillStyle='#000';g.beginPath();g.roundRect(34,38,60,180,16);g.fill();const m=new T.Mesh(new T.PlaneGeometry(3.2,4.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,toneMapped:false}));m.renderOrder=-1;scene.add(m);return m})();

/* ---------- the edit: everything is a track over film time t ---------- */
const sm=x=>x*x*x*(x*(x*6-15)+10),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const at=(keys,t)=>{if(t<=keys[0][0])return keys[0].slice(1);for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const a=keys[i-1],b=keys[i],e=sm((t-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>v+(b[j+1]-v)*e)}return keys[keys.length-1].slice(1)};
let W,H,mob,K;
const direct=()=>{const M=mob;
 // one moment per project: arrive, hold, hand over to the next
 K={main:[[0,0,M?-1.1:-1.12,M?-.6:1,-.05,M?-.3:-.34,0],[.4,0,M?-1.1:-1.12,M?-.6:1,-.05,M?-.3:-.34,0],[1.3,0,M?-.35:-1.2,M?-1.4:1.7,0,.02,0],[2.05,0,M?-.32:-1.14,M?-1.3:1.8,0,-.14,0],
  [2.5,0,M?-.34:-1.03,M?-1.6:1.4,0,-.62,0],[3,0,M?-.35:-.92,M?-1.4:1.7,0,0,0],[3.7,0,M?-.33:-.88,M?-1.3:1.78,0,-.22,0],[4.5,M?-4:-5.6,-.3,.6,0,.9,0]],
 side:[[0,M?-.72:-1.78,M?-1.5:-1.42,M?-3:-.7,0,.5,0],[.4,M?-.72:-1.78,M?-1.5:-1.42,M?-3:-.7,0,.5,0],[1.3,M?-4:-5.6,-1.6,-.4,0,1.0,0]],
 disp:[[0,M?1.35:2.15,M?-1.6:-1.35,M?-6:-2,0,-.44,0],[.4,M?1.35:2.15,M?-1.6:-1.35,M?-6:-2,0,-.44,0],[1.3,M?7:7.6,-1.6,-1.6,0,-.9,0],
  [3.7,M?9:9.5,-.5,M?-10:-1.4,0,-1.1,0],[4.6,0,M?.35:-.74,M?-10.4:-.7,0,-.05,0],[5.3,0,M?.35:-.72,M?-10.2:-.55,0,.05,0],[6.05,M?-9:-7.8,-.2,M?-8:-1,0,1,0],
  [7,0,M?-7:-4.6,M?-10.4:-.7,-.9,0,0],[7.4,0,M?-7:-4.6,M?-10.4:-.7,-.9,0,0],[8.25,0,M?.35:-.74,M?-10.4:-.7,0,.06,0],[8.95,0,M?.35:-.72,M?-10.2:-.6,0,-.05,0],[9.6,0,M?.35:-.82,M?-10.1:1.1,0,0,0],[10.2,0,M?.35:-.8,M?-10:1.2,0,.05,0]],
 // the last number is how far apart the switch parts float
 sw:[[5.3,M?0:.3,M?-6:-4,M?-7:-1.5,.5,-1.5,.1,1.3],[6.05,M?0:.4,M?.25:-.3,M?-8.4:-.5,.28,-1,.05,1],[6.85,M?0:1.35,M?-.2:-.34,M?-.9:-.2,.05,-.5,0,0],[7.4,M?0:1.33,M?-.2:-.32,M?-.8:-.1,.04,-.26,0,0],[8.05,M?0:1.4,M?6:4.4,M?-3:-.5,.6,.3,0,0]],
 bg:[[0,13,13,14],[.45,13,13,14],[1.3,222,221,218],[2.2,222,221,218],[2.9,13,13,14],[3.7,13,13,14],[4.5,222,221,218],[5.25,222,221,218],[5.95,13,13,14],[7.4,13,13,14],[8.2,222,221,218],[8.9,222,221,218],[9.55,13,13,14]],
 lamp:[[0,1],[.45,1],[1.3,1.25],[2.2,1.2],[2.5,1.1],[3,1],[3.7,1],[4.5,1.25],[5.25,1.2],[6.05,.7],[6.85,1.25],[7.4,1.2],[8.2,1.25],[8.95,1.2],[9.6,1]],
 spin:[[0,0],[1.3,.9],[2.05,1.05],[2.5,1.6],[3,2.15],[3.7,2.45],[4.6,3.8],[5.3,4.2],[6.05,5.6],[6.85,6.42],[7.4,6.6],[8.25,7.4],[10.2,8.5]]}};
// [start, end, from, to, fade?]
const CUTS=[[2.25,2.8,'home','live']];
const SHOWN=[[0,0,'nms','nms'],[6.7,6.7,'cab','cab'],[8.95,9.5,'cab','bsn']];
const play=(L,u,t)=>{let q=null;for(const k of L)if(t>=k[0])q=k;if(!q)return false;u.a.value=tex[q[2]]||null;u.b.value=tex[q[3]]||null;u.p.value=q[1]>q[0]?sm(cl((t-q[0])/(q[1]-q[0]))):1;return true};
const size=()=>{W=$('#stage').clientWidth;H=$('#stage').clientHeight;mob=W<=760;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();direct()};
const set=(g,p)=>{g.position.set(p[0],p[1],p[2]);g.rotation.set(p[3],p[4],p[5])};
let mx=.35,my=.3,lx=.35,ly=.3,drag=null,ry=0,rx=0,t=0,t0=null,last=0;
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight;if(drag){ry+=(e.clientX-drag[0])*.008;rx=cl(rx+(e.clientY-drag[1])*.004,-.7,.7);drag=[e.clientX,e.clientY]}},{passive:true});
cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>drag=null);
const words=$$('[data-t]').map(e=>({e,k:e.dataset.t.split(',').map(Number),say:e.classList.contains('say'),veil:e.className==='veil',word:e.classList.contains('word'),low:e.classList.contains('low')}));
const film=()=>{const b=$('#film').getBoundingClientRect();return cl(-b.top/(b.height-H))*END};
const tick=now=>{requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000||.016);last=now;t0??=now;if($('#film').getBoundingClientRect().bottom<0)return;const s=calm.matches?9:(now-t0)/1000;
 const goal=film();t=calm.matches||Math.abs(goal-t)>3?goal:t+(goal-t)*(1-Math.exp(-dt*7));
 lx+=(mx-lx)*(1-Math.exp(-dt*4));ly+=(my-ly)*(1-Math.exp(-dt*4));if(!drag){const k=Math.exp(-dt*1.6);ry*=k;rx*=k}
 // lights come up, then the screens wake one by one
 const up=sm(cl((s-.1)/1.7)),wake=d=>sm(cl((s-d)/.8)),open=1-sm(cl(t/.9));
 const c=at(K.bg,t).map(Math.round),lum=c[0];document.documentElement.style.setProperty('--bg',`rgb(${c})`);document.body.classList.toggle('day',lum>120);
 const air=$('#air').style;air.setProperty('--lx',lx*100+'%');air.setProperty('--ly',ly*70+'%');air.setProperty('--la',lum>120?.55:.075*up);
 scene.environmentIntensity=at(K.lamp,t)[0]*(.12+.88*up);scene.environmentRotation.set((ly-.4)*.5,at(K.spin,t)[0]+(lx-.5)*1.5+(1-up)*-1.6,0);
 const idle=calm.matches?0:1,p=at(K.main,t),calmZ=cl((p[2]-3)/3);p[4]+=ry+(lx-.5)*.13*(1-calmZ)+Math.sin(now/2900)*.018*idle*(1-calmZ);p[3]+=rx+(ly-.5)*.07*(1-calmZ);p[1]+=Math.sin(now/2100)*.014*idle*(1-calmZ)-(1-up)*.12;set(main,p);
 const u=main.userData.s;if(!play(CUTS,u,t)){u.a.value=u.b.value=tex.home;u.p.value=0}u.on.value=wake(.9);main.visible=t<4.55;main.userData.o.envMapIntensity=.17*(1-cl((p[2]-5.6)/1.5))*(1-.8*cl((t-1.95)/.15)*(1-cl((t-2.7)/.3)));for(const g of[main,side,disp])g.userData.o.envMapRotation.copy(scene.environmentRotation);
 const A=at(K.side,t);side.visible=t<1.4;A[4]+=(lx-.5)*.1;set(side,A);side.userData.s.on.value=wake(1.25)*.92;const B=at(K.disp,t);disp.visible=t<1.35||t>3.65&&t<6.1||t>7.3;B[4]+=(lx-.5)*.08+(t>3.4?ry*.5:0);if(t>3.4)B[1]+=Math.sin(now/2300)*.012*idle;play(SHOWN,disp.userData.s,t);set(disp,B);disp.userData.s.on.value=t>3.4?.96:wake(1.6)*.94;disp.userData.o.envMapIntensity=t>3.4?.012:.17;
 sw.visible=parts.length>0&&t>5.25&&t<8.05;if(sw.visible){const S=at(K.sw,t);S[4]+=ry+(lx-.5)*.3;S[3]+=rx+(ly-.5)*.12;S[1]+=Math.sin(now/2300)*.014*idle;set(sw,S);for(const d of parts)d.o.position.z=d.z+d.x*S[6];led.material.color.setScalar(.25+.75*cl((t-6.75)/.1))}
 if(!mob){const k=cl(W/H/1.67,.72,1.3),turn=p[4],L=x=>sm(cl(x));
  // four more phones stand either side; they change app together with the middle one
  for(const c of crew){const g=c.g,i=c.n-1,come=L((t-.85-i*.12)/.5),go=L((t-3.65)/.85),late=i*.1+(c.d>0?.06:0);g.visible=t>.8&&t<4.55;if(!g.visible)continue;
   set(g,[c.d*(i?3.12:1.66)*k-go*9.5,-1.2-i*.13-(1-come)*4+Math.sin(now/2100+c.d+i)*.014*idle,i?-.1:.8,0,c.d*(i?-.3:-.16)+turn*.8,0]);
   const s=g.userData.s;s.a.value=tex[c.a]||null;s.b.value=tex[c.b]||null;s.p.value=sm(cl((t-2.25-late)/.55));s.on.value=.95;g.userData.o.envMapIntensity=.05;g.userData.o.envMapRotation.copy(scene.environmentRotation)}
  // two more displays, angled in like a desk
  for(const w of wings){const g=w.g,two=t>6.6,come=two?L((t-7.55)/.7):L((t-3.85)/.75),go=two?L((t-8.9)/.6):L((t-5.25)/.8);g.visible=t>3.7&&t<6.1||t>7.45&&t<9.55;if(!g.visible)continue;
   const x=w.d*3.75*k,y=-.62;set(g,two?[x+w.d*go*6,y-(1-come)*4.4,-2.3,-(1-come)*.7,-w.d*.5+(lx-.5)*.08,0]:[x+(1-come)*9-go*10,y,-2.3,0,-w.d*.5+(lx-.5)*.08+go*.6,0]);
   const s=g.userData.s;s.a.value=s.b.value=tex[two?w.b:w.a]||null;s.p.value=0;s.on.value=.94;g.userData.o.envMapIntensity=.012;g.userData.o.envMapRotation.copy(scene.environmentRotation)}
  // the same switch taken apart, beside the finished one
  sw2.visible=parts2.length>0&&t>6.05&&t<8.05;if(sw2.visible){const e=L((t-6.1)/.8),o=L((t-7.4)/.65);set(sw2,[-1.45*k-(1-e)*5,-.3+o*4.6+Math.sin(now/2500)*.014*idle,-1.1-o*.6,.24+(ly-.5)*.12+o*.3,-1.02+(lx-.5)*.3,.05]);for(const d of parts2)d.o.position.z=d.z+d.x*.72}
 }else{for(const c of crew)c.g.visible=false;for(const w of wings)w.g.visible=false;sw2.visible=false}
 const day=cl((lum-120)/90);sh.position.set(p[0]+.16,p[1]-.22,p[2]-.55);sh.rotation.z=p[5];sh.scale.set(Math.max(.35,Math.cos(p[4])),1,1);sh.material.opacity=.34*day*(1-calmZ)*(t>3.4?0:1);
 for(const w of words){const[a,b,d,e]=w.k,i=sm(cl((t-a)/(b-a))),o=sm(cl((t-d)/(e-d))),v=i*(1-o);w.e.style.opacity=v;w.e.style.visibility=v<.004?'hidden':'visible';if(w.word)w.e.style.transform=`translate3d(${(lx-.5)*-14}px,${(1-i)*9-o*13}vh,0)`;else if(!w.veil)w.e.style.transform=`translate3d(0,calc(${w.low||mob?'0%':'-50%'} + ${(1-i)*5-o*5}vh),0)`}
 R.render(scene,cam)};
size();new ResizeObserver(size).observe($('#stage'));
await ready;side.userData.s.a.value=side.userData.s.b.value=tex.live;
document.documentElement.classList.add('film');requestAnimationFrame(tick);
// draw everything once, off screen, so nothing has to be prepared mid-scroll
const warm=()=>{const all=[main,side,disp,sw,sw2,sh,...crew.map(c=>c.g),...wings.map(w=>w.g)],was=all.map(o=>o.visible),rt=new T.WebGLRenderTarget(64,64);all.forEach(o=>{o.visible=true;o.traverse(c=>c.frustumCulled=false)});R.setRenderTarget(rt);R.render(scene,cam);R.setRenderTarget(null);all.forEach((o,i)=>{o.visible=was[i];o.traverse(c=>c.frustumCulled=true)});rt.dispose()};
buildSwitch().then(warm).catch(console.error);
const more=L=>L.forEach(k=>load(k).catch(()=>console.warn('Screen not loaded:',k)));
more(LATER);
// phones never download the wide-window screens
let wide=false;const widen=()=>{if(!wide&&!mob){wide=true;more(WIDE)}};widen();addEventListener('resize',widen);
window.__film=()=>t;
