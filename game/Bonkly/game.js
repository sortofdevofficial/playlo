import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import{createCalcium}from"./models/calcium.js";
import{createLoggy}from"./models/loggy.js";
import{createBlobby}from"./models/blobby.js";
import{createGolem}from"./models/stonegolem.js";
import{createTree}from"./models/tree.js";
import{createRock}from"./models/rock.js";

export function mountBonkly(container=document.body){
const R=210,S=68,PX=.78,w=()=>container.clientWidth||innerWidth,h=()=>container.clientHeight||innerHeight;
// Dark morning sky & dawn fog
const sc=new T.Scene();sc.background=new T.Color(0x273549);sc.fog=new T.FogExp2(0x475569,.0032);
const cam=new T.PerspectiveCamera(62,w()/h(),.1,340),ren=new T.WebGLRenderer({antialias:0,powerPreference:"high-performance"});
const setSize=()=>{ren.setPixelRatio(1);ren.setSize(Math.max(1,(w()*PX)|0),Math.max(1,(h()*PX)|0),false);ren.domElement.style.cssText="width:100%;height:100%;display:block;image-rendering:pixelated";};
setSize();ren.shadowMap.enabled=1;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
container.innerHTML="";container.appendChild(ren.domElement);

const css=(el,s)=>el.style.cssText=s;
const timerHud=document.createElement("div"),bossHud=document.createElement("div"),hud=document.createElement("div"),sideHud=document.createElement("div"),lvBox=document.createElement("div"),promptHud=document.createElement("div");
css(timerHud,"position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:27;background:#090d16d9;color:#f8fafc;border:1px solid #ffffff28;border-radius:999px;padding:6px 18px;font:800 17px/1.1 system-ui;letter-spacing:.05em;font-variant-numeric:tabular-nums;pointer-events:none;box-shadow:0 8px 24px #0006;display:flex;align-items:center;gap:10px");
css(bossHud,"position:fixed;top:98px;left:50%;transform:translateX(-50%);z-index:27;display:none;width:min(420px,86vw);background:#090d16e6;color:#f8fafc;border:1px solid #f59e0b66;border-radius:12px;padding:8px 12px;font:700 12px/1.2 system-ui;pointer-events:none;box-shadow:0 10px 26px #0008");
css(hud,"position:fixed;left:14px;bottom:14px;z-index:27;background:#090d16df;color:#f8fafc;border:1px solid #ffffff24;border-radius:14px;padding:11px 13px;font:600 12px/1.4 system-ui;pointer-events:none;min-width:236px;backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006");
css(sideHud,"position:fixed;right:14px;top:50%;transform:translateY(-50%);z-index:27;background:#090d16d9;color:#f8fafc;border:1px solid #ffffff22;border-radius:14px;padding:10px 12px;font:600 11px/1.35 system-ui;pointer-events:none;min-width:162px;max-height:70vh;overflow:hidden;backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006");
css(promptHud,"position:fixed;bottom:92px;left:50%;transform:translateX(-50%);z-index:27;display:none;background:#090d16e6;color:#fde047;border:1px solid #fde04766;border-radius:999px;padding:7px 16px;font:700 12px/1 system-ui;pointer-events:none;box-shadow:0 8px 20px #0008");
css(lvBox,"position:fixed;inset:0;z-index:28;display:none;align-items:center;justify-content:center;background:#050811b8;backdrop-filter:blur(6px)");
container.append(timerHud,bossHud,hud,sideHud,promptHud,lvBox);

// Dark morning lighting: cool dawn sky + warm low sun + soft rim
sc.add(new T.HemisphereLight(0x93c5fd,0x14532d,1.15));
const sun=new T.DirectionalLight(0xfdba74,1.65);sun.position.set(85,55,45);sun.castShadow=1;
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;
const scCam=sun.shadow.camera;scCam.near=10;scCam.far=250;scCam.left=scCam.bottom=-85;scCam.right=scCam.top=85;sc.add(sun);
sc.add(new T.DirectionalLight(0x60a5fa,.45).translateX(-60).translateY(35).translateZ(-55));

const xpM=new T.MeshBasicMaterial({color:0x4ade80}),hpBgM=new T.MeshBasicMaterial({color:0x0f172a,side:T.DoubleSide}),hpFgM=new T.MeshBasicMaterial({color:0xef4444,side:T.DoubleSide}),bossFgM=new T.MeshBasicMaterial({color:0xf59e0b,side:T.DoubleSide});
const outM=new T.MeshBasicMaterial({color:0x090d16,side:T.BackSide});
const addOutline=(rootObj,scale=1.07)=>{rootObj.traverse(o=>{if(o.isMesh&&!o.userData.noOut&&!o.material.transparent){const hl=new T.Mesh(o.geometry,outM);hl.scale.setScalar(scale);hl.userData.noOut=1;o.add(hl);}});};
const M=(c,r=.65,m=.05)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:1});

// Soft, eye-friendly pixel textures for grass, trees, and rocks
const makePxTex=(pal,sz=32,rep=1)=>{const cv=document.createElement("canvas");cv.width=cv.height=sz;const ctx=cv.getContext("2d");
  for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){const n=((x*374761393+y*668265263)^((x+y)*1442695041))>>>0;ctx.fillStyle=pal[n%pal.length];ctx.fillRect(x,y,1,1);}
  const tx=new T.CanvasTexture(cv);tx.magFilter=tx.minFilter=T.NearestFilter;if(rep>1){tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(rep,rep);}return tx;
};
const grassTex=makePxTex(["#166534","#15803d","#15803d","#16a34a"],32,26);
const barkTex=makePxTex(["#5c3a21","#714628","#4a2e19"],16,2);
const leafTex=makePxTex(["#166534","#15803d","#22c55e"],16,2);
const stoneTex=makePxTex(["#475569","#64748b","#334155"],16,2);
const stylizeProp=(obj,isRock)=>{obj.traverse(o=>{if(!o.isMesh)return;o.castShadow=1;o.receiveShadow=1;
  if(o.material){const m=o.material.clone();m.flatShading=1;
    if(isRock)m.map=stoneTex;
    else if(m.color&&m.color.g>m.color.r&&m.color.g>m.color.b)m.map=leafTex;
    else m.map=barkTex;
    o.material=m;}
});addOutline(obj,1.05);};

const hRaw=(x,z)=>{const d=Math.hypot(x,z),f=Math.min(1,Math.max(0,(d-12)/28));return f*(Math.sin(x*.045)*Math.cos(z*.04)*7.5+Math.sin((x+z)*.025)*5.5+Math.cos(x*.09-z*.08)*2.2);};
const gGeo=new T.PlaneGeometry(R*2,R*2,S,S);gGeo.rotateX(-Math.PI/2);
const pos=gGeo.attributes.position,cols=new Float32Array(pos.count*3),H=new Float32Array((S+1)*(S+1));
for(let iz=0;iz<=S;iz++)for(let ix=0;ix<=S;ix++){const i=iz*(S+1)+ix,x=pos.getX(i),z=pos.getZ(i),y=hRaw(x,z);H[i]=y;pos.setY(i,y);const k=Math.max(0,Math.min(1,(y+8)/22));cols[i*3]=.72+k*.22;cols[i*3+1]=.8+k*.18;cols[i*3+2]=.72+k*.16;}
gGeo.setAttribute("color",new T.BufferAttribute(cols,3));gGeo.computeVertexNormals();
const gnd=new T.Mesh(gGeo,new T.MeshStandardMaterial({map:grassTex,vertexColors:1,roughness:.92,metalness:.03,flatShading:1}));gnd.receiveShadow=1;sc.add(gnd);
const groundY=(x,z)=>{const gx=Math.max(0,Math.min(S-1e-4,(x+R)/(R*2)*S)),gz=Math.max(0,Math.min(S-1e-4,(z+R)/(R*2)*S)),ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*(S+1)+ix;return H[i]*(1-fx)*(1-fz)+H[i+1]*fx*(1-fz)+H[i+S+1]*(1-fx)*fz+H[i+S+2]*fx*fz;};

const solids=[];
const addTree=(x,z,s=1)=>{const y=groundY(x,z),o=createTree(s);stylizeProp(o.mesh,0);o.mesh.position.set(x,y,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
const addRock=(x,z,s=1)=>{const y=groundY(x,z),o=createRock(s);stylizeProp(o.mesh,1);o.mesh.position.set(x,y+o.yOff,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
for(let i=0;i<50;i++){const a=i/50*6.28,r=R-18+(i%3)*5;addTree(Math.cos(a)*r,Math.sin(a)*r,1.25+(i%3)*.25);}
for(let i=0;i<60;i++){const a=Math.random()*6.28,r=18+Math.random()*(R-38);addTree(Math.cos(a)*r,Math.sin(a)*r,.9+Math.random()*.55);}
for(let i=0;i<36;i++){const a=Math.random()*6.28,r=10+Math.random()*(R-30);addRock(Math.cos(a)*r,Math.sin(a)*r,.85+Math.random()*.8);}

// Boss Shrine
const sx=14,sz=-14,sy=groundY(sx,sz),shrine=new T.Group();shrine.position.set(sx,sy,sz);
const base=new T.Mesh(new T.CylinderGeometry(2.2,2.6,.4,8),M(0x334155,.7,.2));base.position.y=.2;base.receiveShadow=1;shrine.add(base);
[[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]].forEach(([px,pz])=>{const pil=new T.Mesh(new T.BoxGeometry(.35,2.2,.35),M(0x475569,.75,.15));pil.position.set(px,1.1,pz);pil.castShadow=1;shrine.add(pil);});
const crystal=new T.Mesh(new T.OctahedronGeometry(.55,0),new T.MeshStandardMaterial({color:0xf59e0b,emissive:0xd97706,emissiveIntensity:.65,roughness:.2,flatShading:1}));
crystal.position.y=1.4;crystal.castShadow=1;shrine.add(crystal);addOutline(shrine,1.06);sc.add(shrine);

// Ground Chests
const chests=[],chestWood=M(0x92400e,.7,.1),chestTrim=M(0xfacc15,.35,.6);
const spawnChest=(x,z)=>{const y=groundY(x,z),g=new T.Group();g.position.set(x,y,z);
  const box=new T.Mesh(new T.BoxGeometry(1.1,.75,.85),chestWood);box.position.y=.38;box.castShadow=1;box.receiveShadow=1;
  const lid=new T.Mesh(new T.BoxGeometry(1.14,.24,.88),chestWood);lid.position.set(0,.82,0);lid.castShadow=1;
  const lock=new T.Mesh(new T.BoxGeometry(.24,.24,.12),chestTrim);lock.position.set(0,.72,.44);
  g.add(box,lid,lock);addOutline(g,1.06);sc.add(g);chests.push({x,z,y,g,lid,cost:25,opened:0});
};
for(let i=0;i<16;i++){const a=Math.random()*6.28,r=16+Math.random()*(R-45);spawnChest(Math.cos(a)*r,Math.sin(a)*r);}

const rig=createCalcium();addOutline(rig.root,1.07);sc.add(rig.root);
const {root,hips,spine,legL,legR,armL,armR,boneMat}=rig;
const MAX_STACK=5;
const pl={x:0,y:groundY(0,0),z:0,vy:0,vx:0,vz:0,spd:14.5,yaw:0,at:0,sa:0,gnd:1,lt:0,tk:0,slide:0,dead:0,hp:100,maxHp:100,xp:0,xpReq:22,lv:1,cash:0,inv:0,kills:0,atkCd:0,spawnCd:0,time:0,taken:{},stacks:{agi:0,cd:0,qty:0,dmg:0,regen:0},tome:{agi:0,cd:0,qty:0,dmg:0,regen:0}};
const enemies=[],dying=[],bones=[],orbs=[];let cYaw=0,cPitch=.4,paused=0,bossRef=null,respawnTimer=null;const keys=new Set();
const fmtTime=s=>{const t=Math.max(0,Math.floor(s)),d=Math.floor(t/86400),h=Math.floor((t%86400)/3600),m=Math.floor((t%3600)/60),sec=t%60;
  const mm=String(m).padStart(2,"0"),ss=String(sec).padStart(2,"0");
  return d>0?`${d}d ${String(h).padStart(2,"0")}:${mm}:${ss}`:h>0?`${String(h).padStart(2,"0")}:${mm}:${ss}`:`${mm}:${ss}`;
};

const makeHpBar=(yOff,wBar=1.15,mat=hpFgM)=>{const g=new T.Group();g.position.y=yOff;const bg=new T.Mesh(new T.PlaneGeometry(wBar,.16),hpBgM),fg=new T.Mesh(new T.PlaneGeometry(wBar-.06,.1),mat);bg.userData.noOut=fg.userData.noOut=1;fg.position.z=.01;g.add(bg,fg);return{g,fg,wBar};};
const setHp=(e,pct)=>{const p=Math.max(0,pct);e.hpBar.fg.scale.x=Math.max(.001,p);e.hpBar.fg.position.x=-(1-p)*((e.hpBar.wBar-.06)/2);};

const startDeath=(e,hitAngle=0)=>{
  e.m.remove(e.hpBar.g);
  dying.push({m:e.m,type:e.type,reward:e.reward,lv:pl.lv,t:0,dur:e.type==="boss"?.85:.38,vx:Math.sin(hitAngle)*9,vy:e.type==="boss"?11:8.5,vz:Math.cos(hitAngle)*9,rx:(Math.random()-.5)*14,rz:(Math.random()-.5)*14});
};

const spawnBoss=()=>{if(bossRef)return;
  const bx=sx,bz=sz-6,gr=createGolem(),rootE=new T.Group();rootE.add(gr.g);addOutline(rootE,1.06);
  const hpBar=makeHpBar(4.8,2.4,bossFgM);rootE.add(hpBar.g);
  const maxHp=420+pl.lv*45;rootE.position.set(bx,groundY(bx,bz),bz);sc.add(rootE);
  bossRef={type:"boss",m:rootE,body:gr.g,golem:gr,hpBar,hp:maxHp,maxHp,spd:6.4,ph:0,reward:160};
  enemies.push(bossRef);
};

const openChest=(c)=>{if(c.opened||pl.cash<c.cost)return;pl.cash-=c.cost;c.opened=1;c.lid.rotation.x=-1.15;
  const r=Math.random();if(r<.4)pl.hp=Math.min(pl.maxHp,pl.hp+35);else if(r<.72)pl.cash+=c.cost+20;else{const ks=["agi","cd","qty","dmg","regen"].filter(k=>pl.stacks[k]<MAX_STACK);if(ks.length){const k=ks[(Math.random()*ks.length)|0];pl.stacks[k]++;pl.tome[k]+=.2;pl.taken["Chest Tome"]=(pl.taken["Chest Tome"]||0)+1;}}
  setTimeout(()=>{sc.remove(c.g);const idx=chests.indexOf(c);if(idx>-1)chests.splice(idx,1);const a=Math.random()*6.28,rad=18+Math.random()*(R-45);spawnChest(Math.cos(a)*rad,Math.sin(a)*rad);},1200);
};

ren.domElement.onclick=()=>{if(!paused)ren.domElement.requestPointerLock?.()};
addEventListener("mousemove",e=>{if(paused||document.pointerLockElement!==ren.domElement)return;
  const dx=Math.max(-90,Math.min(90,e.movementX||0)),dy=Math.max(-90,Math.min(90,e.movementY||0));
  cYaw-=dx*.0032;cPitch=Math.max(.1,Math.min(1.2,cPitch+dy*.0032));
});
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();
  if(e.ctrlKey||k==="control")pl.slide=1;
  if(k===" "&&pl.gnd&&!paused&&!pl.dead){pl.vy=14.5;pl.gnd=0;}
  if(k==="e"&&!paused&&!pl.dead){
    if(!bossRef&&Math.hypot(pl.x-sx,pl.z-sz)<4.2)spawnBoss();
    for(const c of chests)if(!c.opened&&Math.hypot(pl.x-c.x,pl.z-c.z)<3.2)openChest(c);
  }
  keys.add(k);
});
addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(!e.ctrlKey||k==="control")pl.slide=0;keys.delete(k);});
addEventListener("resize",()=>{cam.aspect=w()/h();cam.updateProjectionMatrix();setSize();});

const hitX=()=>{const lim=R-4,d=Math.hypot(pl.x,pl.z);if(d>lim){pl.x=pl.x/d*lim;pl.z=pl.z/d*lim;}
for(const s of solids){if(pl.y>=s.topY-.14)continue;const dx=pl.x-s.x,dz=pl.z-s.z,dist=Math.hypot(dx,dz)||.001,m=s.r+.42;if(dist<m){pl.x=s.x+dx/dist*m;pl.z=s.z+dz/dist*m;}}};
const supY=()=>{let y=groundY(pl.x,pl.z);for(const s of solids)if(Math.hypot(pl.x-s.x,pl.z-s.z)<=s.r+.3&&pl.y>=s.topY-.28&&s.topY>y)y=s.topY;return y;};
const pose=(mv,air,t)=>{const wv=Math.sin(pl.tk*.65);
if(pl.slide&&!air){hips.position.y=.52;spine.rotation.x=.55;legL.p.rotation.x=-1.05;legR.p.rotation.x=.35;legL.b.rotation.x=1.2;legR.b.rotation.x=.4;armL.p.rotation.x=.45;armR.p.rotation.x=-.45;return;}
if(air){const up=pl.vy>0,fl=Math.sin(t*9)*.12;spine.rotation.x=up?.18:-.1;spine.rotation.z=wv*.08;legL.p.rotation.x=up?-.65:-.18;legR.p.rotation.x=up?-.42:.1;legL.b.rotation.x=up?1:.25;legR.b.rotation.x=up?.72:.18;armL.p.rotation.x=(up?-1.95:-.9)+fl;armR.p.rotation.x=(up?-1.7:-.75)-fl;hips.position.y=.86;return;}
if(pl.lt>0){hips.position.y=.76;spine.rotation.x=.18;legL.p.rotation.x=legR.p.rotation.x=-.28;legL.b.rotation.x=legR.b.rotation.x=.62;armL.p.rotation.x=armR.p.rotation.x=-.35;return;}
if(mv){const ph=t*6,s=Math.sin(ph),c=Math.cos(ph);hips.position.y=.86+Math.abs(s)*.05;spine.rotation.x=.1+Math.abs(c)*.035;spine.rotation.z=s*.06+wv*.02;legL.p.rotation.x=s*.62;legR.p.rotation.x=-s*.62;legL.b.rotation.x=Math.max(0,-c*.72);legR.b.rotation.x=Math.max(0,c*.72);armL.p.rotation.x=-s*.65;armR.p.rotation.x=s*.65;}
else{hips.position.y=.86+Math.abs(wv)*.02;spine.rotation.x=.02*Math.cos(pl.tk*.4);spine.rotation.z=wv*.045;legL.p.rotation.x=legR.p.rotation.x=legL.b.rotation.x=legR.b.rotation.x=0;armL.p.rotation.x=wv*.08;armR.p.rotation.x=-wv*.08;}};

const rarities=[{n:"Common",c:"#cbd5e1",w:50,m:1},{n:"Uncommon",c:"#4ade80",w:26,m:1.35},{n:"Rare",c:"#60a5fa",w:14,m:1.8},{n:"Legendary",c:"#facc15",w:7,m:2.4},{n:"Mythic",c:"#f472b6",w:3,m:3.2}];
const rollRarity=()=>{let r=Math.random()*100;for(const x of rarities){r-=x.w;if(r<=0)return x;}return rarities[0];};
const pool=[{k:"agi",n:"Agility Tome",u:m=>`+${(16*m).toFixed(0)}% Move Speed`,v:m=>.16*m},{k:"cd",n:"Cooldown Tome",u:m=>`-${(15*m).toFixed(0)}% Cooldown`,v:m=>.15*m},{k:"qty",n:"Quantity Tome",u:m=>m>=2.4?"+2 Bones":"+1 Bone",v:m=>m>=2.4?2:1},{k:"dmg",n:"Damage Tome",u:m=>`+${(18*m).toFixed(0)}% Bone DMG`,v:m=>.18*m},{k:"regen",n:"HP Regen Tome",u:m=>`+${(2.5*m).toFixed(1)} HP/s`,v:m=>2.5*m}];
const openLevelUp=()=>{const avail=pool.filter(p=>pl.stacks[p.k]<MAX_STACK);if(!avail.length){pl.hp=pl.maxHp;return;}
  paused=1;if(document.pointerLockElement)document.exitPointerLock?.();lvBox.style.display="flex";
  const cards=[0,1,2].map(()=>{const base=avail[(Math.random()*avail.length)|0],rar=rollRarity();return{...base,rar,val:base.v(rar.m),label:base.u(rar.m),st:pl.stacks[base.k]+1};});
  lvBox.innerHTML=`<div style="background:#0f172a;border:1px solid #ffffff2b;border-radius:16px;padding:18px;max-width:450px;width:92%;color:#f8fafc;font:600 13px system-ui"><div style="font-size:16px;font-weight:800;margin-bottom:10px">Level ${pl.lv} · Choose Upgrade (Max ${MAX_STACK}/cat)</div><div style="display:grid;gap:8px">${cards.map((x,i)=>`<button data-i="${i}" style="text-align:left;padding:10px 12px;border-radius:10px;border:1px solid ${x.rar.c}66;background:#1e293b;color:#f8fafc;cursor:pointer"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:700">${x.n} (${x.st}/${MAX_STACK})</span><span style="font-size:10px;font-weight:800;color:${x.rar.c};padding:2px 7px;border-radius:99px;background:#090d1688">${x.rar.n}</span></div><div style="color:#cbd5e1;font-size:12px;margin-top:2px">${x.label}</div></button>`).join("")}</div></div>`;
  lvBox.querySelectorAll("button").forEach(b=>b.onclick=()=>{const x=cards[+b.dataset.i];if(pl.stacks[x.k]<MAX_STACK){pl.stacks[x.k]++;pl.tome[x.k]+=x.val;const key=`${x.rar.n} ${x.n}`;pl.taken[key]=(pl.taken[key]||0)+1;}lvBox.style.display="none";paused=0;});
};

const spawnEnemy=()=>{
  const cap=Math.min(55,22+Math.floor(pl.time/12)*5);if(enemies.length>=cap)return;
  const a=Math.random()*6.28,dist=22+Math.random()*24,lim=R-10,x=Math.max(-lim,Math.min(lim,pl.x+Math.cos(a)*dist)),z=Math.max(-lim,Math.min(lim,pl.z+Math.sin(a)*dist));
  if(Math.hypot(x,z)>lim)return;
  const isLoggy=Math.random()<.5,rootE=new T.Group();
  let body=null,blobRig=null;
  if(isLoggy){body=createLoggy();stylizeProp(body,0);rootE.add(body);}
  else{blobRig=createBlobby();body=blobRig.mesh;rootE.add(body);}
  addOutline(rootE,1.07);
  const hpBar=makeHpBar(isLoggy?1.15:1.45);rootE.add(hpBar.g);
  const maxHp=(isLoggy?24:32)+pl.lv*5+Math.floor(pl.time/25)*7;
  rootE.position.set(x,groundY(x,z)+(isLoggy?.45:.62),z);sc.add(rootE);
  enemies.push({type:isLoggy?"loggy":"blobby",m:rootE,body,blobRig,hpBar,hp:maxHp,maxHp,spd:(isLoggy?7.4:5.4)+Math.min(4.5,pl.time/45),ph:Math.random()*6.28,px:x,pz:z,reward:isLoggy?9:12});
};

// Smooth recovery without unexpected position teleports
const hurtPl=dmg=>{if(pl.inv>0||pl.dead||paused)return;pl.hp=Math.max(0,pl.hp-dmg);pl.inv=.65;
  if(pl.hp<=0){pl.dead=1;pl.slide=0;pl.vx=0;pl.vz=0;pl.vy=8;
    armL.p.rotation.z=1.35;armR.p.rotation.z=-1.35;legL.p.rotation.x=-.9;legR.p.rotation.x=-.7;
    clearTimeout(respawnTimer);
    respawnTimer=setTimeout(()=>{root.rotation.set(0,0,0);root.scale.set(1,1,1);armL.p.rotation.z=armR.p.rotation.z=0;pl.hp=pl.maxHp;pl.y=supY();pl.vy=0;pl.dead=0;},650);
  }
};
const throwBones=()=>{if(bones.length>45)return;
  const count=1+Math.floor(pl.tome.qty),sorted=[...enemies].map(e=>({e,d:Math.hypot(e.m.position.x-pl.x,e.m.position.z-pl.z)})).sort((a,b)=>a.d-b.d);
  for(let i=0;i<count;i++){const target=sorted[i%Math.max(1,sorted.length)]?.e,ang=target?Math.atan2(target.m.position.x-pl.x,target.m.position.z-pl.z):pl.yaw+(i-(count-1)/2)*.22,bm=new T.Mesh(new T.BoxGeometry(.14,.14,.55),boneMat);bm.position.set(pl.x,pl.y+1.1,pl.z);sc.add(bm);bones.push({m:bm,vx:Math.sin(ang)*28,vz:Math.cos(ang)*28,life:1.35,bounces:1+Math.floor(pl.tome.qty/2),hit:new Set()});}
};

let last=performance.now(),camX=0,camY=6,camZ=9;
(function loop(now){const dt=Math.min(.033,Math.max(.001,(now-last)/1e3));last=now;
  crystal.rotation.y+=dt*1.6;crystal.position.y=1.4+Math.sin(now*.004)*.15;
  if(!paused){
    pl.time+=dt;
    if(pl.dead){
      pl.vy-=24*dt;pl.y=Math.max(groundY(pl.x,pl.z),pl.y+pl.vy*dt);
      root.position.set(pl.x,pl.y,pl.z);root.rotation.z=Math.min(Math.PI*.48,root.rotation.z+dt*6);
      const sK=Math.max(.35,root.scale.x-dt*.9);root.scale.set(sK,sK,sK);
    }else{
      if(pl.tome.regen>0&&pl.hp<pl.maxHp)pl.hp=Math.min(pl.maxHp,pl.hp+pl.tome.regen*dt);
      let f=0,r=0;if(keys.has("w")||keys.has("arrowup"))f++;if(keys.has("s")||keys.has("arrowdown"))f--;if(keys.has("d")||keys.has("arrowright"))r++;if(keys.has("a")||keys.has("arrowleft"))r--;
      const len=Math.hypot(f,r),mv=len>0,s=Math.sin(cYaw),c=Math.cos(cYaw),moveSpd=pl.spd*(1+pl.tome.agi);
      const eps=.6,gx=(groundY(pl.x+eps,pl.z)-groundY(pl.x-eps,pl.z))/(eps*2),gz=(groundY(pl.x,pl.z+eps)-groundY(pl.x,pl.z-eps))/(eps*2);
      if(pl.slide){
        if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.vx+=(mx*moveSpd*1.35-pl.vx)*Math.min(1,dt*4);pl.vz+=(mz*moveSpd*1.35-pl.vz)*Math.min(1,dt*4);pl.yaw=Math.atan2(pl.vx,pl.vz);}
        pl.vx-=gx*24*dt;pl.vz-=gz*24*dt;const damp=Math.pow(.55,dt);pl.vx*=damp;pl.vz*=damp;
        pl.x+=pl.vx*dt;pl.z+=pl.vz*dt;if(Math.hypot(pl.vx,pl.vz)>.5)pl.yaw=Math.atan2(pl.vx,pl.vz);
      }else{pl.vx=0;pl.vz=0;if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.x+=mx*moveSpd*dt;pl.z+=mz*moveSpd*dt;pl.yaw=Math.atan2(mx,mz);}}
      hitX();
      const wg=pl.gnd,sy=supY();pl.vy-=34*dt;pl.y+=pl.vy*dt;
      if(pl.y<=sy){pl.y=sy;if(!wg)pl.lt=.12;pl.vy=0;pl.gnd=1;}else pl.gnd=0;
      hitX();pl.lt=Math.max(0,pl.lt-dt);pl.inv=Math.max(0,pl.inv-dt);
      root.position.set(pl.x,pl.y,pl.z);root.rotation.y=pl.yaw;
      pl.sa+=dt;while(pl.sa>=1/5){pl.sa-=1/5;pl.at+=1/5;pl.tk++;pose(mv||pl.slide,!pl.gnd,pl.at);}

      let pr="";
      if(!bossRef&&Math.hypot(pl.x-sx,pl.z-sz)<4.2)pr="Press E · Summon Stone Golem";
      for(const c of chests)if(!c.opened&&Math.hypot(pl.x-c.x,pl.z-c.z)<3.2)pr=`Press E · Open Chest ($${c.cost} Cash)`;
      promptHud.style.display=pr?"block":"none";promptHud.textContent=pr;

      pl.spawnCd-=dt;if(pl.spawnCd<=0){pl.spawnCd=Math.max(.26,1.05-pl.time*.006);const batch=1+(pl.time>40?1:0)+(pl.time>100?1:0);for(let b=0;b<batch;b++)spawnEnemy();}
      pl.atkCd-=dt;if(pl.atkCd<=0){pl.atkCd=Math.max(.15,.72*Math.pow(.84,pl.tome.cd));throwBones();}
    }

    const boneDmg=15*(1+pl.tome.dmg);
    for(let i=bones.length-1;i>=0;i--){const b=bones[i];b.life-=dt;b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.m.position.y=Math.max(b.m.position.y,groundY(b.m.position.x,b.m.position.z)+.9);b.m.rotation.y+=16*dt;
      for(let j=enemies.length-1;j>=0;j--){const e=enemies[j];if(b.hit.has(e))continue;
        const radHit=e.type==="boss"?2.4:1.25;
        if(Math.hypot(e.m.position.x-b.m.position.x,e.m.position.z-b.m.position.z)<radHit){b.hit.add(e);e.hp-=boneDmg;
          if(e.hp<=0){
            if(e.type==="boss")bossRef=null;
            startDeath(e,Math.atan2(b.vx,b.vz));enemies.splice(j,1);
          }else{
            setHp(e,e.hp/e.maxHp);
            if(e.blobRig)e.blobRig.hv.y+=4.5;
            if(b.bounces>0){b.bounces--;const a=Math.random()*6.28;b.vx=Math.cos(a)*28;b.vz=Math.sin(a)*28;}
          }
        }
      }
      if(b.life<=0){sc.remove(b.m);bones.splice(i,1);}
    }

    for(let i=dying.length-1;i>=0;i--){const d=dying[i];d.t+=dt;const p=Math.min(1,d.t/d.dur);
      d.vy-=28*dt;d.m.position.x+=d.vx*dt;d.m.position.z+=d.vz*dt;d.m.position.y=Math.max(groundY(d.m.position.x,d.m.position.z),d.m.position.y+d.vy*dt);
      d.m.rotation.x+=d.rx*dt;d.m.rotation.z+=d.rz*dt;
      const scK=Math.max(.001,1-p*p);d.m.scale.set(scK*(1+Math.sin(p*Math.PI)*.25),scK*(1-p*.45),scK*(1+Math.sin(p*Math.PI)*.25));
      if(d.t>=d.dur){
        pl.cash+=d.reward;pl.kills++;
        const n=d.type==="boss"?8:1;
        for(let k=0;k<n;k++){const om=new T.Mesh(new T.OctahedronGeometry(d.type==="boss"?.3:.26,0),xpM);om.position.set(d.m.position.x+(n>1?(Math.random()-.5)*3:0),groundY(d.m.position.x,d.m.position.z)+.5,d.m.position.z+(n>1?(Math.random()-.5)*3:0));sc.add(om);orbs.push({m:om,v:(d.type==="boss"?15:8)+d.lv*2});}
        sc.remove(d.m);dying.splice(i,1);
      }
    }

    for(let i=enemies.length-1;i>=0;i--){const e=enemies[i],dx=pl.x-e.m.position.x,dz=pl.z-e.m.position.z,dist=Math.hypot(dx,dz)||.001;
      const nx=e.m.position.x+dx/dist*e.spd*dt,nz=e.m.position.z+dz/dist*e.spd*dt;
      const vx=(nx-e.px)/Math.max(1e-4,dt),vz=(nz-e.pz)/Math.max(1e-4,dt);e.px=nx;e.pz=nz;
      e.m.position.x=nx;e.m.position.z=nz;e.body.rotation.y=Math.atan2(dx,dz);
      if(e.type==="boss"){e.ph+=dt;e.m.position.y=groundY(nx,nz);e.golem.update?.(e.ph,true);}
      else if(e.type==="loggy"){e.m.position.y=groundY(nx,nz)+.45;e.body.rotation.x+=e.spd*dt*1.5;}
      else{
        e.ph+=dt*8.5;const hop=Math.max(0,Math.sin(e.ph)),sq=1+Math.cos(e.ph)*.25;
        e.m.position.y=groundY(nx,nz)+.58+hop*.38;
        const br=e.blobRig;br.torso.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
        br.hv.x+=(-vx*.12-br.head.position.x*45)*dt;br.hv.y+=(hop*1.8-br.head.position.y*45)*dt;br.hv.z+=(-vz*.12-br.head.position.z*45)*dt;
        br.hv.x*=Math.pow(.08,dt);br.hv.y*=Math.pow(.08,dt);br.hv.z*=Math.pow(.08,dt);
        br.head.position.x+=br.hv.x*dt;br.head.position.y=.48+br.hv.y*dt;br.head.position.z+=br.hv.z*dt;
        br.head.rotation.z=-br.hv.x*.06;br.head.rotation.x=br.hv.z*.06;
        br.tent.forEach((tn,idx)=>{const fl=Math.sin(e.ph*1.4+idx*1.6)*.35;tn.piv.rotation.x=-vz*.04+fl;tn.piv.rotation.z=vx*.04+Math.cos(e.ph+idx)*.25;});
      }
      e.hpBar.g.lookAt(cam.position);
      const hitD=e.type==="boss"?2.3:1.1;
      if(dist<hitD&&Math.abs(pl.y-e.m.position.y)<(e.type==="boss"?3.2:1.4))hurtPl(e.type==="boss"?24:e.type==="blobby"?15:11);
    }

    for(let i=orbs.length-1;i>=0;i--){const o=orbs[i],dx=pl.x-o.m.position.x,dz=pl.z-o.m.position.z,dist=Math.hypot(dx,dz)||.001;
      if(dist<9.5){o.m.position.x+=dx/dist*20*dt;o.m.position.z+=dz/dist*20*dt;o.m.position.y=groundY(o.m.position.x,o.m.position.z)+.5;}
      if(dist<1.15){pl.xp+=o.v;sc.remove(o.m);orbs.splice(i,1);if(pl.xp>=pl.xpReq){pl.xp-=pl.xpReq;pl.lv++;pl.xpReq=Math.round(pl.xpReq*1.28);openLevelUp();}}
    }

    if(bossRef){
      bossHud.style.display="block";
      const bp=Math.max(0,Math.min(100,bossRef.hp/bossRef.maxHp*100));
      bossHud.innerHTML=`<div style="display:flex;justify-content:space-between;margin-bottom:5px;color:#fcd34d"><span>STONE GOLEM</span><span>${Math.ceil(bossRef.hp)}/${bossRef.maxHp}</span></div><div style="height:8px;background:#ffffff1c;border-radius:99px;overflow:hidden"><div style="height:100%;width:${bp}%;background:linear-gradient(90deg,#ea580c,#facc15)"></div></div>`;
    }else bossHud.style.display="none";

    const hpPct=Math.max(0,Math.min(100,pl.hp/pl.maxHp*100)),xpPct=Math.max(0,Math.min(100,pl.xp/pl.xpReq*100));
    timerHud.innerHTML=`<span>${fmtTime(pl.time)}</span><span style="font-size:11px;font-weight:700;color:#94a3b8;padding:2px 8px;border-radius:999px;background:#ffffff14">${enemies.length} enemies</span>`;
    hud.innerHTML=`<div style="display:flex;justify-content:space-between;font-weight:800;margin-bottom:3px"><span>HP ${Math.ceil(pl.hp)}/${pl.maxHp} (+${pl.tome.regen.toFixed(1)}/s)</span><span style="color:#fde047">$${pl.cash} Cash</span></div><div style="height:6px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:6px"><div style="height:100%;width:${hpPct}%;background:linear-gradient(90deg,#ef4444,#f87171)"></div></div><div style="height:5px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:8px"><div style="height:100%;width:${xpPct}%;background:linear-gradient(90deg,#22c55e,#4ade80)"></div></div><div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1"><span>LV ${pl.lv}</span><span>Kills ${pl.kills}</span><span>${pl.dead?"DOWN":pl.slide?"SLIDING":bossRef?"BOSS ACTIVE":"Dawn"}</span></div>`;
    const entries=Object.entries(pl.taken);
    sideHud.innerHTML=`<div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">Upgrades (${entries.reduce((a,[,n])=>a+n,0)})</div>`+(entries.length?entries.map(([k,n])=>{const col=rarities.find(r=>k.startsWith(r.n+" "))?.c||"#e2e8f0";return`<div style="display:flex;justify-content:space-between;gap:6px;padding:3px 0;border-top:1px solid #ffffff12;color:${col}"><span>${k.replace(/^\w+\s/,"")}</span><b>x${n}</b></div>`;}).join(""):`<div style="color:#64748b">None yet</div>`);
  }
  const hCam=Math.cos(cPitch)*9.2,tx=pl.x+Math.sin(cYaw)*hCam,tz=pl.z+Math.cos(cYaw)*hCam,ty=Math.max(pl.y+1.35+Math.sin(cPitch)*9.2,groundY(tx,tz)+1.2);
  const lerpK=Math.min(1,dt*18);camX+=(tx-camX)*lerpK;camY+=(ty-camY)*lerpK;camZ+=(tz-camZ)*lerpK;
  cam.position.set(camX,camY,camZ);cam.lookAt(pl.x,pl.y+1.25,pl.z);
  ren.render(sc,cam);requestAnimationFrame(loop);
})(last);
}