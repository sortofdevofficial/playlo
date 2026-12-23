import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
export function mountBonkly(container=document.body){
const w=()=>container.clientWidth||innerWidth,h=()=>container.clientHeight||innerHeight;
const sc=new T.Scene();sc.background=new T.Color(0x7dd3fc);sc.fog=new T.FogExp2(0x93c5fd,.014);
const cam=new T.PerspectiveCamera(62,w()/h(),.1,160),ren=new T.WebGLRenderer({antialias:1});
ren.setSize(w(),h());ren.shadowMap.enabled=1;container.innerHTML="";container.appendChild(ren.domElement);
sc.add(new T.HemisphereLight(0xe0f2fe,0x365314,1.3));
const sun=new T.DirectionalLight(0xfffbeb,1.5);sun.position.set(16,26,14);sun.castShadow=1;sc.add(sun);
const M=(c,r=.8)=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1});
const bone=M(0xf5f1e6,.5),shade=M(0xc9c0ab,.65),dark=M(0x070a12,.9),eyeC=new T.MeshBasicMaterial({color:0x38bdf8});
const isl=new T.Mesh(new T.CylinderGeometry(42,46,3,18),M(0x78350f,.95));isl.position.y=-1.5;isl.receiveShadow=1;sc.add(isl);
const gnd=new T.Mesh(new T.CircleGeometry(41.8,24),M(0x65a30d,.9));gnd.rotation.x=-Math.PI/2;gnd.position.y=.01;gnd.receiveShadow=1;sc.add(gnd);
const solids=[];
const tree=(x,z,s=1)=>{const g=new T.Group();g.position.set(x,0,z);const tr=new T.Mesh(new T.CylinderGeometry(.25*s,.38*s,1.8*s,5),M(0x5c3a21,.9));tr.position.y=.9*s;tr.castShadow=1;g.add(tr);
[[2*s,2.3*s,2.5*s,0x166534],[1.55*s,2.1*s,4*s,0x15803d],[1.1*s,1.9*s,5.3*s,0x166534]].forEach(([r,h,y,c])=>{const n=new T.Mesh(new T.ConeGeometry(r,h,6),M(c,.85));n.position.y=y;n.castShadow=1;g.add(n);});sc.add(g);solids.push({x,z,r:.6*s,topY:1.8*s});};
const rock=(x,z,s=1)=>{const m=new T.Mesh(new T.DodecahedronGeometry(.95*s,0),M(0x64748b,.9));m.scale.set(1.2,.85,1);m.position.set(x,.55*s,z);m.castShadow=1;sc.add(m);solids.push({x,z,r:1*s,topY:1.05*s});};
for(let i=0;i<24;i++){const a=i/24*6.28,r=36+(i%3)*2;tree(Math.cos(a)*r,Math.sin(a)*r,1.1+(i%3)*.2);}
[[-11,-10,1.1],[12,-11,1.2],[-14,10,1],[11,13,1.15],[0,-17,1.25],[-19,-2,1]].forEach(([x,z,s])=>tree(x,z,s));
[[-5,-5,1.1],[6,-4,.95],[-7,5,1.2],[5,6,1],[-14,-13,1.3],[14,9,1.2]].forEach(([x,z,s])=>rock(x,z,s));
const root=new T.Group();sc.add(root);
const hips=new T.Group();hips.position.y=.86;root.add(hips);
hips.add(new T.Mesh(new T.BoxGeometry(.48,.16,.28),shade));
const spine=new T.Group();spine.position.y=.12;hips.add(spine);
spine.add(new T.Mesh(new T.CylinderGeometry(.05,.065,.68,5),shade)).position.y=.34;
for(let i=0;i<4;i++){const rib=new T.Mesh(new T.BoxGeometry(.52-i*.05,.05,.32-i*.03),bone);rib.position.y=.56-i*.11;rib.castShadow=1;spine.add(rib);}
const skull=new T.Group();skull.position.y=.9;spine.add(skull);
const cr=new T.Mesh(new T.DodecahedronGeometry(.27,0),bone);cr.scale.set(.95,1.02,1.1);cr.position.y=.08;cr.castShadow=1;skull.add(cr);
const br=new T.Mesh(new T.BoxGeometry(.36,.065,.14),shade);br.position.set(0,.12,.21);skull.add(br);
const ck=new T.Mesh(new T.BoxGeometry(.38,.1,.16),bone);ck.position.set(0,-.02,.19);skull.add(ck);
const jaw=new T.Mesh(new T.BoxGeometry(.25,.1,.2),shade);jaw.position.set(0,-.2,.11);jaw.castShadow=1;skull.add(jaw);
const mth=new T.Mesh(new T.BoxGeometry(.22,.055,.04),dark);mth.position.set(0,-.115,.24);skull.add(mth);
const ns=new T.Mesh(new T.ConeGeometry(.045,.09,3),dark);ns.rotation.x=Math.PI;ns.position.set(0,-.01,.265);skull.add(ns);
[-1,1].forEach(s=>{const sk=new T.Mesh(new T.BoxGeometry(.115,.115,.07),dark);sk.position.set(s*.105,.045,.235);sk.rotation.z=-s*.14;skull.add(sk);const pp=new T.Mesh(new T.BoxGeometry(.035,.035,.03),eyeC);pp.position.set(s*.105,.045,.272);skull.add(pp);});
for(let i=-2;i<=2;i++){const t=new T.Mesh(new T.BoxGeometry(.032,.048,.025),bone);t.position.set(i*.042,-.115,.262);skull.add(t);}
const limb=(len,leg)=>{const p=new T.Group(),u=new T.Mesh(new T.CylinderGeometry(.048,.036,len*.48,5),bone);u.position.y=-len*.24;u.castShadow=1;
const b=new T.Group();b.position.y=-len*.5;const l=new T.Mesh(new T.CylinderGeometry(.038,.03,len*.48,5),bone);l.position.y=-len*.24;l.castShadow=1;b.add(l);
if(leg){const f=new T.Mesh(new T.BoxGeometry(.12,.065,.25),bone);f.position.set(0,-len*.5,.07);f.castShadow=1;b.add(f);}p.add(u,b);return{p,b};};
const legL=limb(.78,1),legR=limb(.78,1);legL.p.position.set(-.16,-.05,0);legR.p.position.set(.16,-.05,0);hips.add(legL.p,legR.p);
const armL=limb(.6,0),armR=limb(.6,0);armL.p.position.set(-.36,.56,0);armR.p.position.set(.36,.56,0);spine.add(armL.p,armR.p);
const pl={x:0,y:0,z:0,vy:0,spd:15.5,yaw:0,at:0,sa:0,gnd:1,lt:0,tk:0};
let cYaw=0,cPitch=.4;const keys=new Set();
ren.domElement.onclick=()=>ren.domElement.requestPointerLock?.();
onmousemove=e=>{if(document.pointerLockElement!==ren.domElement)return;cYaw-=e.movementX*.0034;cPitch=Math.max(.08,Math.min(1.25,cPitch+e.movementY*.0034));};
onkeydown=e=>{const k=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();if(k===" "&&pl.gnd){pl.vy=14.5;pl.gnd=0;}keys.add(k);};
onkeyup=e=>keys.delete(e.key.toLowerCase());
onresize=()=>{cam.aspect=w()/h();cam.updateProjectionMatrix();ren.setSize(w(),h());};
const hitX=()=>{const d=Math.hypot(pl.x,pl.z);if(d>41.3){pl.x=pl.x/d*41.3;pl.z=pl.z/d*41.3;}
for(const s of solids){if(pl.y>=s.topY-.14)continue;const dx=pl.x-s.x,dz=pl.z-s.z,dist=Math.hypot(dx,dz)||.001,m=s.r+.42;if(dist<m){pl.x=s.x+dx/dist*m;pl.z=s.z+dz/dist*m;}}};
const supY=()=>{let y=0;for(const s of solids)if(Math.hypot(pl.x-s.x,pl.z-s.z)<=s.r+.3&&pl.y>=s.topY-.22&&s.topY>y)y=s.topY;return y;};
const pose=(mv,air,t)=>{
  const w=Math.sin(pl.tk*.65);
  if(air){const up=pl.vy>0,fl=Math.sin(t*9)*.12;spine.rotation.x=up?.18:-.1;spine.rotation.z=w*.08;
    legL.p.rotation.x=up?-.65:-.18;legR.p.rotation.x=up?-.42:.1;legL.b.rotation.x=up?1:.25;legR.b.rotation.x=up?.72:.18;
    armL.p.rotation.x=(up?-1.95:-.9)+fl;armR.p.rotation.x=(up?-1.7:-.75)-fl;hips.position.y=.86;return;}
  if(pl.lt>0){hips.position.y=.76;spine.rotation.x=.18;legL.p.rotation.x=legR.p.rotation.x=-.28;legL.b.rotation.x=legR.b.rotation.x=.62;armL.p.rotation.x=armR.p.rotation.x=-.35;return;}
  if(mv){const ph=t*6,s=Math.sin(ph),c=Math.cos(ph);hips.position.y=.86+Math.abs(s)*.05;spine.rotation.x=.1+Math.abs(c)*.035;spine.rotation.z=s*.06+w*.02;
    legL.p.rotation.x=s*.62;legR.p.rotation.x=-s*.62;legL.b.rotation.x=Math.max(0,-c*.72);legR.b.rotation.x=Math.max(0,c*.72);
    armL.p.rotation.x=-s*.65;armR.p.rotation.x=s*.65;}
  else{hips.position.y=.86+Math.abs(w)*.02;spine.rotation.x=.02*Math.cos(pl.tk*.4);spine.rotation.z=w*.045;legL.p.rotation.x=legR.p.rotation.x=legL.b.rotation.x=legR.b.rotation.x=0;armL.p.rotation.x=w*.08;armR.p.rotation.x=-w*.08;}
};
let last=performance.now();
(function loop(now){const dt=Math.min(.033,(now-last)/1e3);last=now;
  let f=0,r=0;if(keys.has("w")||keys.has("arrowup"))f++;if(keys.has("s")||keys.has("arrowdown"))f--;if(keys.has("d")||keys.has("arrowright"))r++;if(keys.has("a")||keys.has("arrowleft"))r--;
  const len=Math.hypot(f,r),mv=len>0,s=Math.sin(cYaw),c=Math.cos(cYaw);
  if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.x+=mx*pl.spd*dt;pl.z+=mz*pl.spd*dt;pl.yaw=Math.atan2(mx,mz);}
  hitX();
  const wg=pl.gnd,py=pl.y;pl.vy-=34*dt;pl.y+=pl.vy*dt;const sy=supY();
  if(pl.vy<=0&&py>=sy-.12&&pl.y<=sy){pl.y=sy;if(!wg)pl.lt=.12;pl.vy=0;pl.gnd=1;}else pl.gnd=0;
  hitX();pl.lt=Math.max(0,pl.lt-dt);root.position.set(pl.x,pl.y,pl.z);root.rotation.y=pl.yaw;
  pl.sa+=dt;while(pl.sa>=1/5){pl.sa-=1/5;pl.at+=1/5;pl.tk++;pose(mv,!pl.gnd,pl.at);}
  const h=Math.cos(cPitch)*9.2;cam.position.set(pl.x+Math.sin(cYaw)*h,pl.y+1.35+Math.sin(cPitch)*9.2,pl.z+Math.cos(cYaw)*h);cam.lookAt(pl.x,pl.y+1.25,pl.z);
  ren.render(sc,cam);requestAnimationFrame(loop);
})(last);
}