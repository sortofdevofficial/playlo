import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
export function mountBonkly(container=document.body){
const R=210,S=72,w=()=>container.clientWidth||innerWidth,h=()=>container.clientHeight||innerHeight;
const sc=new T.Scene();sc.background=new T.Color(0x7dd3fc);sc.fog=new T.FogExp2(0x93c5fd,.0045);
const cam=new T.PerspectiveCamera(62,w()/h(),.1,340),ren=new T.WebGLRenderer({antialias:1});
ren.setSize(w(),h());ren.shadowMap.enabled=1;container.innerHTML="";container.appendChild(ren.domElement);

const timerHud=document.createElement("div");
timerHud.style.cssText="position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:27;background:#090d16d9;color:#f8fafc;border:1px solid #ffffff28;border-radius:999px;padding:6px 18px;font:800 18px/1.1 system-ui;letter-spacing:.06em;font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 8px 24px #0006;display:flex;align-items:center;gap:10px";
const hud=document.createElement("div");
hud.style.cssText="position:fixed;left:14px;bottom:14px;z-index:27;background:#090d16df;color:#f8fafc;border:1px solid #ffffff24;border-radius:14px;padding:11px 13px;font:600 12px/1.4 system-ui;pointer-events:none;min-width:230px;backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006";
const lvBox=document.createElement("div");
lvBox.style.cssText="position:fixed;inset:0;z-index:28;display:none;align-items:center;justify-content:center;background:#050811b8;backdrop-filter:blur(6px)";
container.append(timerHud,hud,lvBox);

sc.add(new T.HemisphereLight(0xe0f2fe,0x365314,1.35));
const sun=new T.DirectionalLight(0xfffbeb,1.5);sun.position.set(60,95,50);sun.castShadow=1;sc.add(sun);
const M=(c,r=.8,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1,...o});
const bone=M(0xf5f1e6,.45),shade=M(0xc9c0ab,.6),dark=M(0x070a12,.9),eyeC=new T.MeshBasicMaterial({color:0x38bdf8}),xpM=new T.MeshBasicMaterial({color:0x4ade80});
const barkM=M(0x7c4a24,.9),barkEndM=M(0xd6b385,.8),mossM=M(0x3f6212,.9),twigM=M(0x4a2e16,.9);
const blobM=M(0x22c55e,.25,{transparent:1,opacity:.86}),blobCoreM=M(0x86efac,.3),whiteM=new T.MeshBasicMaterial({color:0xffffff}),pupilM=new T.MeshBasicMaterial({color:0x0f172a});
const hpBgM=new T.MeshBasicMaterial({color:0x0f172a,side:T.DoubleSide}),hpFgM=new T.MeshBasicMaterial({color:0xef4444,side:T.DoubleSide});

// Height-grid terrain + exact bilinear sampling (prevents sinking)
const hRaw=(x,z)=>{const d=Math.hypot(x,z),f=Math.min(1,Math.max(0,(d-12)/28));return f*(Math.sin(x*.045)*Math.cos(z*.04)*7.5+Math.sin((x+z)*.025)*5.5+Math.cos(x*.09-z*.08)*2.2);};
const gGeo=new T.PlaneGeometry(R*2,R*2,S,S);gGeo.rotateX(-Math.PI/2);
const pos=gGeo.attributes.position,cols=new Float32Array(pos.count*3),H=new Float32Array((S+1)*(S+1));
for(let iz=0;iz<=S;iz++)for(let ix=0;ix<=S;ix++){const i=iz*(S+1)+ix,x=pos.getX(i),z=pos.getZ(i),y=hRaw(x,z);H[i]=y;pos.setY(i,y);const k=Math.max(0,Math.min(1,(y+8)/22));cols[i*3]=.22+k*.18;cols[i*3+1]=.48+k*.2;cols[i*3+2]=.1+k*.08;}
gGeo.setAttribute("color",new T.BufferAttribute(cols,3));gGeo.computeVertexNormals();
const gnd=new T.Mesh(gGeo,new T.MeshStandardMaterial({vertexColors:1,roughness:.92,flatShading:1}));gnd.receiveShadow=1;sc.add(gnd);
const groundY=(x,z)=>{const gx=Math.max(0,Math.min(S-1e-4,(x+R)/(R*2)*S)),gz=Math.max(0,Math.min(S-1e-4,(z+R)/(R*2)*S)),ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*(S+1)+ix;return H[i]*(1-fx)*(1-fz)+H[i+1]*fx*(1-fz)+H[i+S+1]*(1-fx)*fz+H[i+S+2]*fx*fz;};

const solids=[];
const tree=(x,z,s=1)=>{const y=groundY(x,z),g=new T.Group();g.position.set(x,y,z);const tr=new T.Mesh(new T.CylinderGeometry(.25*s,.38*s,1.8*s,5),M(0x5c3a21,.9));tr.position.y=.9*s;tr.castShadow=1;g.add(tr);[[2*s,2.3*s,2.5*s,0x166534],[1.55*s,2.1*s,4*s,0x15803d],[1.1*s,1.9*s,5.3*s,0x166534]].forEach(([r,hh,yy,c])=>{const n=new T.Mesh(new T.ConeGeometry(r,hh,6),M(c,.85));n.position.y=yy;n.castShadow=1;g.add(n);});sc.add(g);solids.push({x,z,r:.6*s,topY:y+1.8*s});};
const rock=(x,z,s=1)=>{const y=groundY(x,z),m=new T.Mesh(new T.DodecahedronGeometry(.95*s,0),M(0x64748b,.9));m.scale.set(1.2,.85,1);m.position.set(x,y+.55*s,z);m.castShadow=1;sc.add(m);solids.push({x,z,r:1*s,topY:y+1.05*s});};
for(let i=0;i<60;i++){const a=i/60*6.28,r=R-18+(i%3)*5;tree(Math.cos(a)*r,Math.sin(a)*r,1.25+(i%3)*.25);}
for(let i=0;i<75;i++){const a=Math.random()*6.28,r=18+Math.random()*(R-38);tree(Math.cos(a)*r,Math.sin(a)*r,.9+Math.random()*.55);}
for(let i=0;i<45;i++){const a=Math.random()*6.28,r=10+Math.random()*(R-30);rock(Math.cos(a)*r,Math.sin(a)*r,.85+Math.random()*.8);}

// Improved Calcium Rig
const root=new T.Group(),hips=new T.Group(),spine=new T.Group(),skull=new T.Group();
hips.position.y=.86;root.add(hips);spine.position.y=.12;hips.add(spine);skull.position.y=.9;spine.add(skull);sc.add(root);
hips.add(new T.Mesh(new T.BoxGeometry(.48,.16,.28),shade));
const spCol=new T.Mesh(new T.CylinderGeometry(.05,.065,.7,5),shade);spCol.position.y=.35;spine.add(spCol);
const clav=new T.Mesh(new T.BoxGeometry(.64,.06,.12),bone);clav.position.y=.62;clav.castShadow=1;spine.add(clav);
for(let i=0;i<4;i++){const rib=new T.Mesh(new T.BoxGeometry(.52-i*.05,.052,.32-i*.03),bone);rib.position.y=.52-i*.105;rib.castShadow=1;spine.add(rib);}
const cr=new T.Mesh(new T.DodecahedronGeometry(.27,0),bone);cr.scale.set(.95,1.02,1.1);cr.position.y=.08;cr.castShadow=1;skull.add(cr);
const br=new T.Mesh(new T.BoxGeometry(.36,.065,.14),shade);br.position.set(0,.12,.21);skull.add(br);
const ck=new T.Mesh(new T.BoxGeometry(.38,.1,.16),bone);ck.position.set(0,-.02,.19);skull.add(ck);
const jaw=new T.Mesh(new T.BoxGeometry(.25,.1,.2),shade);jaw.position.set(0,-.2,.11);jaw.castShadow=1;skull.add(jaw);
const mth=new T.Mesh(new T.BoxGeometry(.22,.055,.04),dark);mth.position.set(0,-.115,.24);skull.add(mth);
const ns=new T.Mesh(new T.ConeGeometry(.045,.09,3),dark);ns.rotation.x=Math.PI;ns.position.set(0,-.01,.265);skull.add(ns);
[-1,1].forEach(s=>{const sk=new T.Mesh(new T.BoxGeometry(.115,.115,.07),dark);sk.position.set(s*.105,.045,.235);sk.rotation.z=-s*.14;skull.add(sk);const pp=new T.Mesh(new T.BoxGeometry(.035,.035,.03),eyeC);pp.position.set(s*.105,.045,.272);skull.add(pp);});
for(let i=-2;i<=2;i++){const t=new T.Mesh(new T.BoxGeometry(.032,.048,.025),bone);t.position.set(i*.042,-.115,.262);skull.add(t);}
const limb=(len,leg)=>{const p=new T.Group(),jt=new T.Mesh(new T.SphereGeometry(.055,6,6),shade),u=new T.Mesh(new T.CylinderGeometry(.048,.036,len*.48,5),bone);u.position.y=-len*.24;u.castShadow=1;
const b=new T.Group();b.position.y=-len*.5;const kj=new T.Mesh(new T.SphereGeometry(.046,6,6),shade),l=new T.Mesh(new T.CylinderGeometry(.038,.03,len*.48,5),bone);l.position.y=-len*.24;l.castShadow=1;b.add(kj,l);
if(leg){const f=new T.Mesh(new T.BoxGeometry(.12,.065,.26),bone);f.position.set(0,-len*.5,.07);f.castShadow=1;b.add(f);}p.add(jt,u,b);return{p,b};};
const legL=limb(.78,1),legR=limb(.78,1);legL.p.position.set(-.16,-.05,0);legR.p.position.set(.16,-.05,0);hips.add(legL.p,legR.p);
const armL=limb(.6,0),armR=limb(.6,0);armL.p.position.set(-.36,.58,0);armR.p.position.set(.36,.58,0);spine.add(armL.p,armR.p);

const pl={x:0,y:groundY(0,0),z:0,vy:0,spd:14,yaw:0,at:0,sa:0,gnd:1,lt:0,tk:0,hp:100,maxHp:100,xp:0,xpReq:25,lv:1,mom:0,inv:0,kills:0,atkCd:0,spawnCd:0,time:0,tome:{agi:0,cd:0,qty:0,dmg:0}};
const enemies=[],bones=[],orbs=[];let cYaw=0,cPitch=.4,paused=0;const keys=new Set();
const spdMult=()=>1.18+pl.mom*.65+pl.tome.agi*.16,dmgMult=()=>1+(pl.lv-1)*.0075+Math.max(0,spdMult()-1)*.5+pl.tome.dmg*.18;
const fmtTime=s=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(Math.floor(s%60)).padStart(2,"0")}`;

ren.domElement.onclick=()=>{if(!paused)ren.domElement.requestPointerLock?.()};
addEventListener("mousemove",e=>{if(paused||document.pointerLockElement!==ren.domElement)return;cYaw-=e.movementX*.0034;cPitch=Math.max(.08,Math.min(1.25,cPitch+e.movementY*.0034));});
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();if(k===" "&&pl.gnd&&!paused){pl.vy=14.5;pl.gnd=0;}keys.add(k);});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("resize",()=>{cam.aspect=w()/h();cam.updateProjectionMatrix();ren.setSize(w(),h());});

const hitX=()=>{const lim=R-4,d=Math.hypot(pl.x,pl.z);if(d>lim){pl.x=pl.x/d*lim;pl.z=pl.z/d*lim;}
for(const s of solids){if(pl.y>=s.topY-.14)continue;const dx=pl.x-s.x,dz=pl.z-s.z,dist=Math.hypot(dx,dz)||.001,m=s.r+.42;if(dist<m){pl.x=s.x+dx/dist*m;pl.z=s.z+dz/dist*m;}}};
const supY=()=>{let y=groundY(pl.x,pl.z);for(const s of solids)if(Math.hypot(pl.x-s.x,pl.z-s.z)<=s.r+.3&&pl.y>=s.topY-.28&&s.topY>y)y=s.topY;return y;};
const pose=(mv,air,t)=>{const wv=Math.sin(pl.tk*.65);
if(air){const up=pl.vy>0,fl=Math.sin(t*9)*.12;spine.rotation.x=up?.18:-.1;spine.rotation.z=wv*.08;legL.p.rotation.x=up?-.65:-.18;legR.p.rotation.x=up?-.42:.1;legL.b.rotation.x=up?1:.25;legR.b.rotation.x=up?.72:.18;armL.p.rotation.x=(up?-1.95:-.9)+fl;armR.p.rotation.x=(up?-1.7:-.75)-fl;hips.position.y=.86;return;}
if(pl.lt>0){hips.position.y=.76;spine.rotation.x=.18;legL.p.rotation.x=legR.p.rotation.x=-.28;legL.b.rotation.x=legR.b.rotation.x=.62;armL.p.rotation.x=armR.p.rotation.x=-.35;return;}
if(mv){const ph=t*6,s=Math.sin(ph),c=Math.cos(ph);hips.position.y=.86+Math.abs(s)*.05;spine.rotation.x=.1+Math.abs(c)*.035;spine.rotation.z=s*.06+wv*.02;legL.p.rotation.x=s*.62;legR.p.rotation.x=-s*.62;legL.b.rotation.x=Math.max(0,-c*.72);legR.b.rotation.x=Math.max(0,c*.72);armL.p.rotation.x=-s*.65;armR.p.rotation.x=s*.65;}
else{hips.position.y=.86+Math.abs(wv)*.02;spine.rotation.x=.02*Math.cos(pl.tk*.4);spine.rotation.z=wv*.045;legL.p.rotation.x=legR.p.rotation.x=legL.b.rotation.x=legR.b.rotation.x=0;armL.p.rotation.x=wv*.08;armR.p.rotation.x=-wv*.08;}};

const tomes=[{k:"agi",n:"Agility Tome",d:"+16% Speed & +8% Speed DMG"},{k:"cd",n:"Cooldown Tome",d:"-16% Bone Cooldown"},{k:"qty",n:"Quantity Tome",d:"+1 Bone Projectile"},{k:"dmg",n:"Damage Tome",d:"+18% Base Damage"}];
const openLevelUp=()=>{paused=1;if(document.pointerLockElement)document.exitPointerLock?.();lvBox.style.display="flex";const picks=[...tomes].sort(()=>Math.random()-.5).slice(0,3);
lvBox.innerHTML=`<div style="background:#0f172a;border:1px solid #ffffff2b;border-radius:16px;padding:18px;max-width:440px;width:92%;color:#f8fafc;font:600 13px system-ui"><div style="font-size:16px;font-weight:800;margin-bottom:10px">Level ${pl.lv} · Pick a Tome</div><div style="display:grid;gap:8px">${picks.map(x=>`<button data-k="${x.k}" style="text-align:left;padding:10px 12px;border-radius:10px;border:1px solid #ffffff22;background:#1e293b;color:#f8fafc;cursor:pointer"><div style="font-weight:700">${x.n} (Lv ${pl.tome[x.k]+1})</div><div style="color:#94a3b8;font-size:12px">${x.d}</div></button>`).join("")}</div></div>`;
lvBox.querySelectorAll("button").forEach(b=>b.onclick=()=>{pl.tome[b.dataset.k]++;lvBox.style.display="none";paused=0;});};

const addGoogly=(g,x,y,z)=>{const e=new T.Mesh(new T.SphereGeometry(.12,6,6),whiteM);e.position.set(x,y,z);const p=new T.Mesh(new T.SphereGeometry(.055,6,6),pupilM);p.position.set(x*.98,y,z+.09);g.add(e,p);};
const makeHpBar=yOff=>{const g=new T.Group();g.position.y=yOff;const bg=new T.Mesh(new T.PlaneGeometry(1.15,.14),hpBgM),fg=new T.Mesh(new T.PlaneGeometry(1.08,.09),hpFgM);fg.position.z=.01;g.add(bg,fg);return{g,fg};};

// Improved Loggy & Blobby models
const makeLoggy=b=>{
  const cyl=new T.Mesh(new T.CylinderGeometry(.43,.43,1.3,8),[barkM,barkEndM,barkEndM]);cyl.rotation.z=Math.PI/2;cyl.castShadow=1;b.add(cyl);
  const moss=new T.Mesh(new T.BoxGeometry(.85,.12,.45),mossM);moss.position.set(0,.4,.05);b.add(moss);
  [-1,1].forEach(s=>{const tw=new T.Mesh(new T.CylinderGeometry(.04,.06,.38,5),twigM);tw.position.set(s*.72,.08,0);tw.rotation.z=-s*1.2;b.add(tw);});
  addGoogly(b,-.26,.12,.39);addGoogly(b,.26,.12,.39);
};
const makeBlobby=b=>{
  const outer=new T.Mesh(new T.DodecahedronGeometry(.6,1),blobM);outer.scale.set(1,1.22,1);outer.castShadow=1;b.add(outer);
  const core=new T.Mesh(new T.DodecahedronGeometry(.28,0),blobCoreM);core.position.y=.08;b.add(core);
  [-1,1].forEach(s=>{const ft=new T.Mesh(new T.BoxGeometry(.22,.1,.32),blobM);ft.position.set(s*.22,-.58,.12);b.add(ft);});
  addGoogly(b,-.2,.18,.5);addGoogly(b,.2,.18,.5);
};

const spawnEnemy=()=>{
  const cap=Math.min(75,26+Math.floor(pl.time/12)*6);if(enemies.length>=cap)return;
  const a=Math.random()*6.28,dist=22+Math.random()*26,lim=R-10,x=Math.max(-lim,Math.min(lim,pl.x+Math.cos(a)*dist)),z=Math.max(-lim,Math.min(lim,pl.z+Math.sin(a)*dist));
  if(Math.hypot(x,z)>lim)return;
  const isLoggy=Math.random()<.52,rootE=new T.Group(),body=new T.Group();rootE.add(body);
  isLoggy?makeLoggy(body):makeBlobby(body);
  const hpBar=makeHpBar(isLoggy?1.15:1.45);rootE.add(hpBar.g);
  const maxHp=(isLoggy?26:34)+pl.lv*6+Math.floor(pl.time/25)*8;
  rootE.position.set(x,groundY(x,z)+(isLoggy?.45:.62),z);sc.add(rootE);
  enemies.push({type:isLoggy?"loggy":"blobby",m:rootE,body,hpBar,hp:maxHp,maxHp,spd:(isLoggy?7.2:5.2)+Math.min(5,pl.time/45),ph:Math.random()*6.28});
};

const hurtPl=dmg=>{if(pl.inv>0||paused)return;pl.hp=Math.max(0,pl.hp-dmg);pl.inv=.65;const loss=Math.max(.066,.25-pl.lv*.0017);pl.mom=Math.max(0,pl.mom*(1-loss));if(pl.hp<=0){pl.hp=pl.maxHp;pl.x=0;pl.z=0;pl.y=groundY(0,0);pl.vy=0;pl.mom=0;pl.time=0;}};
const throwBones=()=>{const count=1+pl.tome.qty,sorted=[...enemies].map(e=>({e,d:Math.hypot(e.m.position.x-pl.x,e.m.position.z-pl.z)})).sort((a,b)=>a.d-b.d);
for(let i=0;i<count;i++){const target=sorted[i%Math.max(1,sorted.length)]?.e,ang=target?Math.atan2(target.m.position.x-pl.x,target.m.position.z-pl.z):pl.yaw+(i-(count-1)/2)*.22,bm=new T.Mesh(new T.BoxGeometry(.14,.14,.55),bone);bm.position.set(pl.x,pl.y+1.1,pl.z);sc.add(bm);bones.push({m:bm,vx:Math.sin(ang)*26,vz:Math.cos(ang)*26,life:1.4,bounces:1+Math.floor(pl.tome.qty/2),hit:new Set()});}};

let last=performance.now();
(function loop(now){const dt=Math.min(.033,(now-last)/1e3);last=now;
  if(!paused){
    pl.time+=dt;let f=0,r=0;if(keys.has("w")||keys.has("arrowup"))f++;if(keys.has("s")||keys.has("arrowdown"))f--;if(keys.has("d")||keys.has("arrowright"))r++;if(keys.has("a")||keys.has("arrowleft"))r--;
    const len=Math.hypot(f,r),mv=len>0,s=Math.sin(cYaw),c=Math.cos(cYaw);
    if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.mom=Math.min(2.2,pl.mom+dt*.42);pl.x+=mx*pl.spd*spdMult()*dt;pl.z+=mz*pl.spd*spdMult()*dt;pl.yaw=Math.atan2(mx,mz);}
    else pl.mom=Math.max(0,pl.mom-dt*.55);
    hitX();
    const wg=pl.gnd,sy=supY();pl.vy-=34*dt;pl.y+=pl.vy*dt;
    if(pl.y<=sy){pl.y=sy;if(!wg)pl.lt=.12;pl.vy=0;pl.gnd=1;}else pl.gnd=0;
    hitX();pl.lt=Math.max(0,pl.lt-dt);pl.inv=Math.max(0,pl.inv-dt);
    root.position.set(pl.x,pl.y,pl.z);root.rotation.y=pl.yaw;
    pl.sa+=dt;while(pl.sa>=1/5){pl.sa-=1/5;pl.at+=1/5;pl.tk++;pose(mv,!pl.gnd,pl.at);}

    pl.spawnCd-=dt;if(pl.spawnCd<=0){pl.spawnCd=Math.max(.26,1.15-pl.time*.006);const batch=1+(pl.time>45?1:0)+(pl.time>110?1:0);for(let b=0;b<batch;b++)spawnEnemy();}
    pl.atkCd-=dt;if(pl.atkCd<=0){pl.atkCd=Math.max(.22,.85*Math.pow(.84,pl.tome.cd));throwBones();}
    for(let i=bones.length-1;i>=0;i--){const b=bones[i];b.life-=dt;b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.m.position.y=Math.max(b.m.position.y,groundY(b.m.position.x,b.m.position.z)+.9);b.m.rotation.y+=16*dt;
      for(let j=enemies.length-1;j>=0;j--){const e=enemies[j];if(b.hit.has(e))continue;
        if(Math.hypot(e.m.position.x-b.m.position.x,e.m.position.z-b.m.position.z)<1.25){b.hit.add(e);e.hp-=14*dmgMult();
          if(e.hp<=0){const om=new T.Mesh(new T.OctahedronGeometry(.26,0),xpM);om.position.set(e.m.position.x,groundY(e.m.position.x,e.m.position.z)+.5,e.m.position.z);sc.add(om);orbs.push({m:om,v:8+pl.lv*2});sc.remove(e.m);enemies.splice(j,1);pl.kills++;}
          else{const pct=Math.max(0,e.hp/e.maxHp);e.hpBar.fg.scale.x=Math.max(.001,pct);e.hpBar.fg.position.x=-(1-pct)*.54;if(b.bounces>0){b.bounces--;const a=Math.random()*6.28;b.vx=Math.cos(a)*26;b.vz=Math.sin(a)*26;}}
        }
      }
      if(b.life<=0){sc.remove(b.m);bones.splice(i,1);}
    }
    for(let i=enemies.length-1;i>=0;i--){const e=enemies[i],dx=pl.x-e.m.position.x,dz=pl.z-e.m.position.z,dist=Math.hypot(dx,dz)||.001;
      e.m.position.x+=dx/dist*e.spd*dt;e.m.position.z+=dz/dist*e.spd*dt;e.body.rotation.y=Math.atan2(dx,dz);
      if(e.type==="loggy"){e.m.position.y=groundY(e.m.position.x,e.m.position.z)+.45;e.body.rotation.x+=e.spd*dt*1.5;}
      else{e.ph+=dt*7;const sq=1+Math.sin(e.ph)*.22;e.body.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));e.m.position.y=groundY(e.m.position.x,e.m.position.z)+.62+Math.max(0,Math.sin(e.ph))*.35;}
      e.hpBar.g.lookAt(cam.position);if(dist<1.1&&Math.abs(pl.y-e.m.position.y)<1.4)hurtPl(e.type==="blobby"?15:11);
    }
    for(let i=orbs.length-1;i>=0;i--){const o=orbs[i],dx=pl.x-o.m.position.x,dz=pl.z-o.m.position.z,dist=Math.hypot(dx,dz)||.001;
      if(dist<8.5){o.m.position.x+=dx/dist*18*dt;o.m.position.z+=dz/dist*18*dt;o.m.position.y=groundY(o.m.position.x,o.m.position.z)+.5;}
      if(dist<1.1){pl.xp+=o.v;sc.remove(o.m);orbs.splice(i,1);if(pl.xp>=pl.xpReq){pl.xp-=pl.xpReq;pl.lv++;pl.xpReq=Math.round(pl.xpReq*1.3);openLevelUp();}}
    }
    const hpPct=Math.max(0,Math.min(100,pl.hp/pl.maxHp*100)),xpPct=Math.max(0,Math.min(100,pl.xp/pl.xpReq*100));
    timerHud.innerHTML=`<span>${fmtTime(pl.time)}</span><span style="font-size:11px;font-weight:700;color:#94a3b8;padding:2px 8px;border-radius:999px;background:#ffffff14">${enemies.length} enemies</span>`;
    hud.innerHTML=`<div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:3px"><span>HP ${Math.ceil(pl.hp)}/${pl.maxHp}</span><span style="color:#7dd3fc">LV ${pl.lv}</span></div><div style="height:6px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:6px"><div style="height:100%;width:${hpPct}%;background:linear-gradient(90deg,#ef4444,#f87171)"></div></div><div style="height:5px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:8px"><div style="height:100%;width:${xpPct}%;background:linear-gradient(90deg,#22c55e,#4ade80)"></div></div><div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1"><span>Spd ${spdMult().toFixed(2)}x</span><span>DMG ${dmgMult().toFixed(2)}x</span><span>Kills ${pl.kills}</span></div><div style="display:flex;gap:6px;margin-top:7px;font-size:10px;color:#94a3b8"><span style="padding:2px 6px;border-radius:6px;background:#ffffff10">AGI ${pl.tome.agi}</span><span style="padding:2px 6px;border-radius:6px;background:#ffffff10">CD ${pl.tome.cd}</span><span style="padding:2px 6px;border-radius:6px;background:#ffffff10">QTY ${pl.tome.qty}</span><span style="padding:2px 6px;border-radius:6px;background:#ffffff10">DMG ${pl.tome.dmg}</span></div>`;
  }
  const hCam=Math.cos(cPitch)*9.2;cam.position.set(pl.x+Math.sin(cYaw)*hCam,Math.max(pl.y+1.35+Math.sin(cPitch)*9.2,groundY(pl.x+Math.sin(cYaw)*hCam,pl.z+Math.cos(cYaw)*hCam)+1.2),pl.z+Math.cos(cYaw)*hCam);cam.lookAt(pl.x,pl.y+1.25,pl.z);
  ren.render(sc,cam);requestAnimationFrame(loop);
})(last);
}