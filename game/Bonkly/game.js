import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import{createCalcium}from"./models/calcium.js";
import{createLoggy}from"./models/loggy.js";
import{createBlobby}from"./models/blobby.js";
import{createTree}from"./models/tree.js";
import{createRock}from"./models/rock.js";

export function mountBonkly(container=document.body){
const R=210,S=72,w=()=>container.clientWidth||innerWidth,h=()=>container.clientHeight||innerHeight;
const sc=new T.Scene();sc.background=new T.Color(0x7dd3fc);sc.fog=new T.FogExp2(0x93c5fd,.0045);
const cam=new T.PerspectiveCamera(62,w()/h(),.1,340),ren=new T.WebGLRenderer({antialias:1});
ren.setSize(w(),h());ren.shadowMap.enabled=1;container.innerHTML="";container.appendChild(ren.domElement);

const css=(el,s)=>el.style.cssText=s;
const timerHud=document.createElement("div"),hud=document.createElement("div"),sideHud=document.createElement("div"),lvBox=document.createElement("div");
css(timerHud,"position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:27;background:#090d16d9;color:#f8fafc;border:1px solid #ffffff28;border-radius:999px;padding:6px 18px;font:800 17px/1.1 system-ui;letter-spacing:.05em;font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 8px 24px #0006;display:flex;align-items:center;gap:10px");
css(hud,"position:fixed;left:14px;bottom:14px;z-index:27;background:#090d16df;color:#f8fafc;border:1px solid #ffffff24;border-radius:14px;padding:11px 13px;font:600 12px/1.4 system-ui;pointer-events:none;min-width:232px;backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006");
css(sideHud,"position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:27;background:#090d16d9;color:#f8fafc;border:1px solid #ffffff22;border-radius:14px;padding:10px 12px;font:600 11px/1.35 system-ui;pointer-events:none;min-width:155px;max-height:70vh;overflow:hidden;backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006");
css(lvBox,"position:fixed;inset:0;z-index:28;display:none;align-items:center;justify-content:center;background:#050811b8;backdrop-filter:blur(6px)");
container.append(timerHud,hud,sideHud,lvBox);

sc.add(new T.HemisphereLight(0xe0f2fe,0x365314,1.35));
const sun=new T.DirectionalLight(0xfffbeb,1.5);sun.position.set(60,95,50);sun.castShadow=1;sc.add(sun);
const xpM=new T.MeshBasicMaterial({color:0x4ade80}),hpBgM=new T.MeshBasicMaterial({color:0x0f172a,side:T.DoubleSide}),hpFgM=new T.MeshBasicMaterial({color:0xef4444,side:T.DoubleSide});

const hRaw=(x,z)=>{const d=Math.hypot(x,z),f=Math.min(1,Math.max(0,(d-12)/28));return f*(Math.sin(x*.045)*Math.cos(z*.04)*7.5+Math.sin((x+z)*.025)*5.5+Math.cos(x*.09-z*.08)*2.2);};
const gGeo=new T.PlaneGeometry(R*2,R*2,S,S);gGeo.rotateX(-Math.PI/2);
const pos=gGeo.attributes.position,cols=new Float32Array(pos.count*3),H=new Float32Array((S+1)*(S+1));
for(let iz=0;iz<=S;iz++)for(let ix=0;ix<=S;ix++){const i=iz*(S+1)+ix,x=pos.getX(i),z=pos.getZ(i),y=hRaw(x,z);H[i]=y;pos.setY(i,y);const k=Math.max(0,Math.min(1,(y+8)/22));cols[i*3]=.22+k*.18;cols[i*3+1]=.48+k*.2;cols[i*3+2]=.1+k*.08;}
gGeo.setAttribute("color",new T.BufferAttribute(cols,3));gGeo.computeVertexNormals();
const gnd=new T.Mesh(gGeo,new T.MeshStandardMaterial({vertexColors:1,roughness:.92,flatShading:1}));gnd.receiveShadow=1;sc.add(gnd);
const groundY=(x,z)=>{const gx=Math.max(0,Math.min(S-1e-4,(x+R)/(R*2)*S)),gz=Math.max(0,Math.min(S-1e-4,(z+R)/(R*2)*S)),ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*(S+1)+ix;return H[i]*(1-fx)*(1-fz)+H[i+1]*fx*(1-fz)+H[i+S+1]*(1-fx)*fz+H[i+S+2]*fx*fz;};

const solids=[];
const addTree=(x,z,s=1)=>{const y=groundY(x,z),o=createTree(s);o.mesh.position.set(x,y,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
const addRock=(x,z,s=1)=>{const y=groundY(x,z),o=createRock(s);o.mesh.position.set(x,y+o.yOff,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
for(let i=0;i<60;i++){const a=i/60*6.28,r=R-18+(i%3)*5;addTree(Math.cos(a)*r,Math.sin(a)*r,1.25+(i%3)*.25);}
for(let i=0;i<75;i++){const a=Math.random()*6.28,r=18+Math.random()*(R-38);addTree(Math.cos(a)*r,Math.sin(a)*r,.9+Math.random()*.55);}
for(let i=0;i<45;i++){const a=Math.random()*6.28,r=10+Math.random()*(R-30);addRock(Math.cos(a)*r,Math.sin(a)*r,.85+Math.random()*.8);}

const rig=createCalcium();sc.add(rig.root);
const {root,hips,spine,legL,legR,armL,armR,boneMat}=rig;
const pl={x:0,y:groundY(0,0),z:0,vy:0,spd:14,yaw:0,at:0,sa:0,gnd:1,lt:0,tk:0,hp:100,maxHp:100,xp:0,xpReq:25,lv:1,mom:0,inv:0,kills:0,atkCd:0,spawnCd:0,time:0,taken:{},tome:{agi:0,cd:0,qty:0,dmg:0,regen:0}};
const enemies=[],bones=[],orbs=[];let cYaw=0,cPitch=.4,paused=0;const keys=new Set();
const spdMult=()=>1.18+pl.mom*.65+pl.tome.agi*.16,dmgMult=()=>1+(pl.lv-1)*.0075+Math.max(0,spdMult()-1)*.5+pl.tome.dmg*.18;
const fmtTime=s=>{const t=Math.max(0,Math.floor(s)),d=Math.floor(t/86400),h=Math.floor((t%86400)/3600),m=Math.floor((t%3600)/60),sec=t%60;
  const mm=String(m).padStart(2,"0"),ss=String(sec).padStart(2,"0");
  return d>0?`${d}d ${String(h).padStart(2,"0")}:${mm}:${ss}`:h>0?`${String(h).padStart(2,"0")}:${mm}:${ss}`:`${mm}:${ss}`;
};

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

const rarities=[
  {n:"Common",c:"#cbd5e1",w:50,m:1},
  {n:"Uncommon",c:"#4ade80",w:26,m:1.35},
  {n:"Rare",c:"#60a5fa",w:14,m:1.8},
  {n:"Legendary",c:"#facc15",w:7,m:2.4},
  {n:"Mythic",c:"#f472b6",w:3,m:3.2}
];
const rollRarity=()=>{let r=Math.random()*100;for(const x of rarities){r-=x.w;if(r<=0)return x;}return rarities[0];};
const pool=[
  {k:"agi",n:"Agility Tome",u:(m)=>`+${(16*m).toFixed(0)}% Speed`,v:m=>.16*m},
  {k:"cd",n:"Cooldown Tome",u:(m)=>`-${(15*m).toFixed(0)}% Cooldown`,v:m=>.15*m},
  {k:"qty",n:"Quantity Tome",u:m=>m>=2.4?"+2 Bones":"+1 Bone",v:m=>m>=2.4?2:1},
  {k:"dmg",n:"Damage Tome",u:(m)=>`+${(18*m).toFixed(0)}% Damage`,v:m=>.18*m},
  {k:"regen",n:"HP Regen Tome",u:(m)=>`+${(2.5*m).toFixed(1)} HP/s`,v:m=>2.5*m}
];
const openLevelUp=()=>{paused=1;if(document.pointerLockElement)document.exitPointerLock?.();lvBox.style.display="flex";
  const cards=[0,1,2].map(()=>{const base=pool[(Math.random()*pool.length)|0],rar=rollRarity();return{...base,rar,val:base.v(rar.m),label:base.u(rar.m)};});
  lvBox.innerHTML=`<div style="background:#0f172a;border:1px solid #ffffff2b;border-radius:16px;padding:18px;max-width:450px;width:92%;color:#f8fafc;font:600 13px system-ui"><div style="font-size:16px;font-weight:800;margin-bottom:10px">Level ${pl.lv} · Choose Upgrade</div><div style="display:grid;gap:8px">${cards.map((x,i)=>`<button data-i="${i}" style="text-align:left;padding:10px 12px;border-radius:10px;border:1px solid ${x.rar.c}66;background:#1e293b;color:#f8fafc;cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:700">${x.n}</span><span style="font-size:10px;font-weight:800;color:${x.rar.c};padding:2px 7px;border-radius:99px;background:#090d1688">${x.rar.n}</span></div><div style="color:#cbd5e1;font-size:12px;margin-top:2px">${x.label}</div></button>`).join("")}</div></div>`;
  lvBox.querySelectorAll("button").forEach(b=>b.onclick=()=>{const x=cards[+b.dataset.i];pl.tome[x.k]+=x.val;const key=`${x.rar.n} ${x.n}`;pl.taken[key]=(pl.taken[key]||0)+1;lvBox.style.display="none";paused=0;});
};

const makeHpBar=yOff=>{const g=new T.Group();g.position.y=yOff;const bg=new T.Mesh(new T.PlaneGeometry(1.15,.14),hpBgM),fg=new T.Mesh(new T.PlaneGeometry(1.08,.09),hpFgM);fg.position.z=.01;g.add(bg,fg);return{g,fg};};
const spawnEnemy=()=>{
  const cap=Math.min(80,26+Math.floor(pl.time/12)*6);if(enemies.length>=cap)return;
  const a=Math.random()*6.28,dist=22+Math.random()*26,lim=R-10,x=Math.max(-lim,Math.min(lim,pl.x+Math.cos(a)*dist)),z=Math.max(-lim,Math.min(lim,pl.z+Math.sin(a)*dist));
  if(Math.hypot(x,z)>lim)return;
  const isLoggy=Math.random()<.5,rootE=new T.Group();
  let body=null,blobRig=null;
  if(isLoggy){body=createLoggy();rootE.add(body);}
  else{blobRig=createBlobby();body=blobRig.mesh;rootE.add(body);}
  const hpBar=makeHpBar(isLoggy?1.15:1.45);rootE.add(hpBar.g);
  const maxHp=(isLoggy?26:34)+pl.lv*6+Math.floor(pl.time/25)*8;
  rootE.position.set(x,groundY(x,z)+(isLoggy?.45:.62),z);sc.add(rootE);
  enemies.push({type:isLoggy?"loggy":"blobby",m:rootE,body,blobRig,hpBar,hp:maxHp,maxHp,spd:(isLoggy?7.2:5.2)+Math.min(5,pl.time/45),ph:Math.random()*6.28,px:x,pz:z});
};

const hurtPl=dmg=>{if(pl.inv>0||paused)return;pl.hp=Math.max(0,pl.hp-dmg);pl.inv=.65;const loss=Math.max(.066,.25-pl.lv*.0017);pl.mom=Math.max(0,pl.mom*(1-loss));if(pl.hp<=0){pl.hp=pl.maxHp;pl.x=0;pl.z=0;pl.y=groundY(0,0);pl.vy=0;pl.mom=0;}};
const throwBones=()=>{const count=1+Math.floor(pl.tome.qty),sorted=[...enemies].map(e=>({e,d:Math.hypot(e.m.position.x-pl.x,e.m.position.z-pl.z)})).sort((a,b)=>a.d-b.d);
for(let i=0;i<count;i++){const target=sorted[i%Math.max(1,sorted.length)]?.e,ang=target?Math.atan2(target.m.position.x-pl.x,target.m.position.z-pl.z):pl.yaw+(i-(count-1)/2)*.22,bm=new T.Mesh(new T.BoxGeometry(.14,.14,.55),boneMat);bm.position.set(pl.x,pl.y+1.1,pl.z);sc.add(bm);bones.push({m:bm,vx:Math.sin(ang)*26,vz:Math.cos(ang)*26,life:1.4,bounces:1+Math.floor(pl.tome.qty/2),hit:new Set()});}};

let last=performance.now();
(function loop(now){const dt=Math.min(.033,(now-last)/1e3);last=now;
  if(!paused){
    pl.time+=dt;
    if(pl.tome.regen>0&&pl.hp<pl.maxHp)pl.hp=Math.min(pl.maxHp,pl.hp+pl.tome.regen*dt);
    let f=0,r=0;if(keys.has("w")||keys.has("arrowup"))f++;if(keys.has("s")||keys.has("arrowdown"))f--;if(keys.has("d")||keys.has("arrowright"))r++;if(keys.has("a")||keys.has("arrowleft"))r--;
    const len=Math.hypot(f,r),mv=len>0,s=Math.sin(cYaw),c=Math.cos(cYaw);
    // Keep momentum when standing still so speed & damage multipliers never drop on idle
    if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.mom=Math.min(2.2,pl.mom+dt*.42);pl.x+=mx*pl.spd*spdMult()*dt;pl.z+=mz*pl.spd*spdMult()*dt;pl.yaw=Math.atan2(mx,mz);}
    hitX();
    const wg=pl.gnd,sy=supY();pl.vy-=34*dt;pl.y+=pl.vy*dt;
    if(pl.y<=sy){pl.y=sy;if(!wg)pl.lt=.12;pl.vy=0;pl.gnd=1;}else pl.gnd=0;
    hitX();pl.lt=Math.max(0,pl.lt-dt);pl.inv=Math.max(0,pl.inv-dt);
    root.position.set(pl.x,pl.y,pl.z);root.rotation.y=pl.yaw;
    pl.sa+=dt;while(pl.sa>=1/5){pl.sa-=1/5;pl.at+=1/5;pl.tk++;pose(mv,!pl.gnd,pl.at);}

    pl.spawnCd-=dt;if(pl.spawnCd<=0){pl.spawnCd=Math.max(.24,1.15-pl.time*.006);const batch=1+(pl.time>45?1:0)+(pl.time>110?1:0);for(let b=0;b<batch;b++)spawnEnemy();}
    pl.atkCd-=dt;if(pl.atkCd<=0){pl.atkCd=Math.max(.18,.85*Math.pow(.84,pl.tome.cd));throwBones();}
    for(let i=bones.length-1;i>=0;i--){const b=bones[i];b.life-=dt;b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.m.position.y=Math.max(b.m.position.y,groundY(b.m.position.x,b.m.position.z)+.9);b.m.rotation.y+=16*dt;
      for(let j=enemies.length-1;j>=0;j--){const e=enemies[j];if(b.hit.has(e))continue;
        if(Math.hypot(e.m.position.x-b.m.position.x,e.m.position.z-b.m.position.z)<1.25){b.hit.add(e);e.hp-=14*dmgMult();
          if(e.hp<=0){const om=new T.Mesh(new T.OctahedronGeometry(.26,0),xpM);om.position.set(e.m.position.x,groundY(e.m.position.x,e.m.position.z)+.5,e.m.position.z);sc.add(om);orbs.push({m:om,v:8+pl.lv*2});sc.remove(e.m);enemies.splice(j,1);pl.kills++;}
          else{const pct=Math.max(0,e.hp/e.maxHp);e.hpBar.fg.scale.x=Math.max(.001,pct);e.hpBar.fg.position.x=-(1-pct)*.54;if(e.blobRig)e.blobRig.hv.y+=4.5;if(b.bounces>0){b.bounces--;const a=Math.random()*6.28;b.vx=Math.cos(a)*26;b.vz=Math.sin(a)*26;}}
        }
      }
      if(b.life<=0){sc.remove(b.m);bones.splice(i,1);}
    }
    for(let i=enemies.length-1;i>=0;i--){const e=enemies[i],dx=pl.x-e.m.position.x,dz=pl.z-e.m.position.z,dist=Math.hypot(dx,dz)||.001;
      const nx=e.m.position.x+dx/dist*e.spd*dt,nz=e.m.position.z+dz/dist*e.spd*dt;
      const vx=(nx-e.px)/Math.max(1e-4,dt),vz=(nz-e.pz)/Math.max(1e-4,dt);e.px=nx;e.pz=nz;
      e.m.position.x=nx;e.m.position.z=nz;e.body.rotation.y=Math.atan2(dx,dz);
      if(e.type==="loggy"){e.m.position.y=groundY(nx,nz)+.45;e.body.rotation.x+=e.spd*dt*1.5;}
      else{
        e.ph+=dt*8.5;const hop=Math.max(0,Math.sin(e.ph)),sq=1+Math.cos(e.ph)*.25;
        e.m.position.y=groundY(nx,nz)+.58+hop*.38;
        const br=e.blobRig;
        br.torso.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
        br.hv.x+=(-vx*.12-br.head.position.x*45)*dt;br.hv.y+=(hop*1.8-br.head.position.y*45)*dt;br.hv.z+=(-vz*.12-br.head.position.z*45)*dt;
        br.hv.x*=Math.pow(.08,dt);br.hv.y*=Math.pow(.08,dt);br.hv.z*=Math.pow(.08,dt);
        br.head.position.x+=br.hv.x*dt;br.head.position.y=.48+br.hv.y*dt;br.head.position.z+=br.hv.z*dt;
        br.head.rotation.z=-br.hv.x*.06;br.head.rotation.x=br.hv.z*.06;
        br.tent.forEach((tn,idx)=>{const fl=Math.sin(e.ph*1.4+idx*1.6)*.35;tn.piv.rotation.x=-vz*.04+fl;tn.piv.rotation.z=vx*.04+Math.cos(e.ph+idx)*.25;});
      }
      e.hpBar.g.lookAt(cam.position);if(dist<1.1&&Math.abs(pl.y-e.m.position.y)<1.4)hurtPl(e.type==="blobby"?15:11);
    }
    for(let i=orbs.length-1;i>=0;i--){const o=orbs[i],dx=pl.x-o.m.position.x,dz=pl.z-o.m.position.z,dist=Math.hypot(dx,dz)||.001;
      if(dist<8.5){o.m.position.x+=dx/dist*18*dt;o.m.position.z+=dz/dist*18*dt;o.m.position.y=groundY(o.m.position.x,o.m.position.z)+.5;}
      if(dist<1.1){pl.xp+=o.v;sc.remove(o.m);orbs.splice(i,1);if(pl.xp>=pl.xpReq){pl.xp-=pl.xpReq;pl.lv++;pl.xpReq=Math.round(pl.xpReq*1.3);openLevelUp();}}
    }
    const hpPct=Math.max(0,Math.min(100,pl.hp/pl.maxHp*100)),xpPct=Math.max(0,Math.min(100,pl.xp/pl.xpReq*100));
    timerHud.innerHTML=`<span>${fmtTime(pl.time)}</span><span style="font-size:11px;font-weight:700;color:#94a3b8;padding:2px 8px;border-radius:999px;background:#ffffff14">${enemies.length} enemies</span>`;
    hud.innerHTML=`<div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:3px"><span>HP ${Math.ceil(pl.hp)}/${pl.maxHp} (+${pl.tome.regen.toFixed(1)}/s)</span><span style="color:#7dd3fc">LV ${pl.lv}</span></div><div style="height:6px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:6px"><div style="height:100%;width:${hpPct}%;background:linear-gradient(90deg,#ef4444,#f87171)"></div></div><div style="height:5px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:8px"><div style="height:100%;width:${xpPct}%;background:linear-gradient(90deg,#22c55e,#4ade80)"></div></div><div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1"><span>Spd ${spdMult().toFixed(2)}x</span><span>DMG ${dmgMult().toFixed(2)}x</span><span>Kills ${pl.kills}</span></div>`;
    const entries=Object.entries(pl.taken);
    sideHud.innerHTML=`<div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">Upgrades (${entries.reduce((a,[,n])=>a+n,0)})</div>`+(entries.length?entries.map(([k,n])=>{const col=rarities.find(r=>k.startsWith(r.n+" "))?.c||"#e2e8f0";return`<div style="display:flex;justify-content:space-between;gap:6px;padding:3px 0;border-top:1px solid #ffffff12;color:${col}"><span>${k.replace(/^\w+\s/,"")}</span><b>x${n}</b></div>`;}).join(""):`<div style="color:#64748b">None yet</div>`);
  }
  const hCam=Math.cos(cPitch)*9.2;cam.position.set(pl.x+Math.sin(cYaw)*hCam,Math.max(pl.y+1.35+Math.sin(cPitch)*9.2,groundY(pl.x+Math.sin(cYaw)*hCam,pl.z+Math.cos(cYaw)*hCam)+1.2),pl.z+Math.cos(cYaw)*hCam);cam.lookAt(pl.x,pl.y+1.25,pl.z);
  ren.render(sc,cam);requestAnimationFrame(loop);
})(last);
}