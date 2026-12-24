import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import{createCalcium}from"./models/calcium.js";
import{createLoggy}from"./models/loggy.js";
import{createBlobby}from"./models/blobby.js";
import{createGolem}from"./models/stonegolem.js";
import{createTree}from"./models/tree.js";
import{createRock}from"./models/rock.js";
import{RARITIES,RARITY_CAP,rollRarity,buildUpgradeCards,applyUpgradeCard}from"./upgrades.js";

export function mountBonkly(container=document.body){
const R=210,S=64,w=()=>container.clientWidth||innerWidth,h=()=>container.clientHeight||innerHeight;
const pxScale=()=>{const minDim=Math.min(w(),h());return minDim<520?.72:minDim<820?.82:.88;};
const sc=new T.Scene();sc.background=new T.Color(0x7dd3fc);sc.fog=new T.FogExp2(0xbae6fd,.0028);
const cam=new T.PerspectiveCamera(62,w()/h(),.1,340),ren=new T.WebGLRenderer({antialias:0,powerPreference:"high-performance"});
const setSize=()=>{const p=pxScale();ren.setPixelRatio(1);ren.setSize(Math.max(1,(w()*p)|0),Math.max(1,(h()*p)|0),false);ren.domElement.style.cssText="width:100%;height:100%;display:block;image-rendering:pixelated";};
setSize();ren.shadowMap.enabled=1;ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.08;
container.innerHTML="";container.appendChild(ren.domElement);

const css=(el,s)=>el.style.cssText=s;
const pxFont="'Courier New',ui-monospace,monospace";
const timerHud=document.createElement("div"),bossHud=document.createElement("div"),hud=document.createElement("div"),upgBtn=document.createElement("button"),upgModal=document.createElement("div"),lootBanner=document.createElement("div"),lvBox=document.createElement("div"),promptHud=document.createElement("div"),menuBox=document.createElement("div"),deathBox=document.createElement("div");

css(timerHud,`position:fixed;top:clamp(14px,5vh,60px);left:50%;transform:translateX(-50%);z-index:27;background:#090d16e0;color:#f8fafc;border:1px solid #ffffff2e;border-radius:999px;padding:6px 16px;font:800 clamp(13px,2.2vw,16px)/1.1 ${pxFont};letter-spacing:.05em;font-variant-numeric:tabular-nums;pointer-events:none;display:none;align-items:center;gap:10px;box-shadow:0 8px 24px #0006`);
css(bossHud,`position:fixed;top:clamp(54px,11vh,98px);left:50%;transform:translateX(-50%);z-index:27;display:none;width:min(420px,88vw);background:#090d16eb;color:#f8fafc;border:1px solid #f59e0b66;border-radius:12px;padding:8px 12px;font:700 12px/1.2 ${pxFont};pointer-events:none;box-shadow:0 10px 26px #0008`);
css(hud,`position:fixed;left:clamp(10px,2vw,16px);bottom:clamp(10px,2vw,16px);z-index:27;display:none;background:#090d16ea;color:#f8fafc;border:1px solid #ffffff26;border-radius:14px;padding:10px 12px;font:600 clamp(11px,1.8vw,12px)/1.35 ${pxFont};pointer-events:none;width:min(256px,calc(100vw - 120px));backdrop-filter:blur(8px);box-shadow:0 10px 28px #0006`);
css(upgBtn,`position:fixed;right:clamp(10px,2vw,16px);bottom:clamp(10px,2vw,16px);z-index:27;display:none;background:linear-gradient(135deg,#0284c7,#2563eb);color:#f8fafc;border:1px solid #7dd3fc88;border-radius:12px;padding:9px 13px;font:900 clamp(11px,1.8vw,12px)/1 ${pxFont};cursor:pointer;box-shadow:0 8px 22px #0007`);
css(upgModal,`position:fixed;right:clamp(10px,2vw,16px);bottom:56px;z-index:28;display:none;width:min(320px,90vw);max-height:60vh;overflow:auto;background:#090d16f5;color:#f8fafc;border:1px solid #38bdf855;border-radius:14px;padding:12px;font:600 12px/1.35 ${pxFont};box-shadow:0 14px 32px #0009`);
css(lootBanner,`position:fixed;top:clamp(98px,17vh,142px);left:50%;transform:translateX(-50%);z-index:27;display:none;max-width:90vw;text-align:center;background:#090d16f0;color:#fde047;border:1px solid #fde04777;border-radius:12px;padding:8px 16px;font:800 12px/1.25 ${pxFont};pointer-events:none;box-shadow:0 10px 24px #0008`);
css(promptHud,`position:fixed;bottom:clamp(74px,13vh,96px);left:50%;transform:translateX(-50%);z-index:27;display:none;max-width:90vw;text-align:center;background:#090d16eb;color:#fde047;border:1px solid #fde04766;border-radius:999px;padding:7px 16px;font:700 12px/1 ${pxFont};pointer-events:none;box-shadow:0 8px 20px #0008`);
css(lvBox,`position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;padding:12px;background:#050811c8;backdrop-filter:blur(6px);font-family:${pxFont}`);
css(menuBox,`position:fixed;inset:0;z-index:31;display:flex;align-items:center;justify-content:center;padding:14px;background:radial-gradient(circle at top,#38bdf855 0%,#0f172ad9 55%,#050811f0 100%);backdrop-filter:blur(6px);font-family:${pxFont}`);
css(deathBox,`position:fixed;inset:0;z-index:32;display:none;align-items:center;justify-content:center;padding:14px;background:#090408cc;backdrop-filter:blur(6px);font-family:${pxFont}`);
container.append(timerHud,bossHud,hud,upgBtn,upgModal,lootBanner,promptHud,lvBox,menuBox,deathBox);

sc.add(new T.HemisphereLight(0xe0f2fe,0x3f6212,1.35));
const sun=new T.DirectionalLight(0xfffbeb,1.8);sun.position.set(80,65,50);sun.castShadow=1;
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;
const scCam=sun.shadow.camera;scCam.near=10;scCam.far=240;scCam.left=scCam.bottom=-85;scCam.right=scCam.top=85;sc.add(sun);

const xpM=new T.MeshBasicMaterial({color:0x4ade80}),hpBgM=new T.MeshBasicMaterial({color:0x0f172a,side:T.DoubleSide}),hpFgM=new T.MeshBasicMaterial({color:0xef4444,side:T.DoubleSide}),bossFgM=new T.MeshBasicMaterial({color:0xf59e0b,side:T.DoubleSide});
const outM=new T.MeshBasicMaterial({color:0x090d16,side:T.BackSide});
const addOutline=(rootObj,scale=1.06)=>{rootObj.traverse(o=>{if(o.isMesh&&!o.userData.noOut&&!o.material.transparent){const hl=new T.Mesh(o.geometry,outM);hl.scale.setScalar(scale);hl.userData.noOut=1;o.add(hl);}});};
const M=(c,r=.65,m=.05)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:1});

const makePxTex=(pal,sz=32,rep=1)=>{const cv=document.createElement("canvas");cv.width=cv.height=sz;const ctx=cv.getContext("2d");
  for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){const n=((x*374761393+y*668265263)^((x+y)*1442695041))>>>0;ctx.fillStyle=pal[n%pal.length];ctx.fillRect(x,y,1,1);}
  const tx=new T.CanvasTexture(cv);tx.magFilter=tx.minFilter=T.NearestFilter;if(rep>1){tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(rep,rep);}return tx;
};
const grassTex=makePxTex(["#3f8f3b","#4ca645","#2f732d","#5ec254"],32,32);
const barkTex=makePxTex(["#5c3a21","#714628","#4a2e19"],16,2);
const leafTex=makePxTex(["#166534","#15803d","#22c55e"],16,2);
const stoneTex=makePxTex(["#475569","#64748b","#334155"],16,2);
const pixelizeProp=(obj,isRock)=>{obj.traverse(o=>{if(!o.isMesh)return;o.castShadow=1;o.receiveShadow=1;
  if(o.material){const m=o.material.clone();m.flatShading=1;
    if(isRock)m.map=stoneTex;
    else if(m.color&&m.color.g>m.color.r&&m.color.g>m.color.b)m.map=leafTex;
    else m.map=barkTex;
    o.material=m;}
});addOutline(obj,1.05);};

const hRaw=(x,z)=>{const d=Math.hypot(x,z),f=Math.min(1,Math.max(0,(d-12)/28));return f*(Math.sin(x*.045)*Math.cos(z*.04)*7.5+Math.sin((x+z)*.025)*5.5+Math.cos(x*.09-z*.08)*2.2);};
const gGeo=new T.PlaneGeometry(R*2,R*2,S,S);gGeo.rotateX(-Math.PI/2);
const pos=gGeo.attributes.position,cols=new Float32Array(pos.count*3),H=new Float32Array((S+1)*(S+1));
for(let iz=0;iz<=S;iz++)for(let ix=0;ix<=S;ix++){const i=iz*(S+1)+ix,x=pos.getX(i),z=pos.getZ(i),y=hRaw(x,z);H[i]=y;pos.setY(i,y);const k=Math.max(0,Math.min(1,(y+8)/22));cols[i*3]=.86+k*.14;cols[i*3+1]=.92+k*.08;cols[i*3+2]=.84+k*.12;}
gGeo.setAttribute("color",new T.BufferAttribute(cols,3));gGeo.computeVertexNormals();
const gnd=new T.Mesh(gGeo,new T.MeshStandardMaterial({map:grassTex,vertexColors:1,roughness:.9,metalness:.03,flatShading:1}));gnd.receiveShadow=1;sc.add(gnd);
const groundY=(x,z)=>{const gx=Math.max(0,Math.min(S-1e-4,(x+R)/(R*2)*S)),gz=Math.max(0,Math.min(S-1e-4,(z+R)/(R*2)*S)),ix=gx|0,iz=gz|0,fx=gx-ix,fz=gz-iz,i=iz*(S+1)+ix;return H[i]*(1-fx)*(1-fz)+H[i+1]*fx*(1-fz)+H[i+S+1]*(1-fx)*fz+H[i+S+2]*fx*fz;};

const solids=[];
const addTree=(x,z,s=1)=>{const y=groundY(x,z),o=createTree(s);pixelizeProp(o.mesh,0);o.mesh.position.set(x,y,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
const addRock=(x,z,s=1)=>{const y=groundY(x,z),o=createRock(s);pixelizeProp(o.mesh,1);o.mesh.position.set(x,y+o.yOff,z);sc.add(o.mesh);solids.push({x,z,r:o.r,topY:y+o.h});};
for(let i=0;i<44;i++){const a=i/44*6.28,r=R-18+(i%3)*5;addTree(Math.cos(a)*r,Math.sin(a)*r,1.25+(i%3)*.25);}
for(let i=0;i<52;i++){const a=Math.random()*6.28,r=18+Math.random()*(R-38);addTree(Math.cos(a)*r,Math.sin(a)*r,.9+Math.random()*.55);}
for(let i=0;i<32;i++){const a=Math.random()*6.28,r=10+Math.random()*(R-30);addRock(Math.cos(a)*r,Math.sin(a)*r,.85+Math.random()*.8);}

const sx=14,sz=-14,sy=groundY(sx,sz),shrine=new T.Group();shrine.position.set(sx,sy,sz);
const base=new T.Mesh(new T.CylinderGeometry(2.2,2.6,.4,8),M(0x334155,.7,.2));base.position.y=.2;base.receiveShadow=1;shrine.add(base);
[[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3],[1.3,1.3]].forEach(([px,pz])=>{const pil=new T.Mesh(new T.BoxGeometry(.35,2.2,.35),M(0x475569,.75,.15));pil.position.set(px,1.1,pz);pil.castShadow=1;shrine.add(pil);});
const crystal=new T.Mesh(new T.OctahedronGeometry(.55,0),new T.MeshStandardMaterial({color:0xf59e0b,emissive:0xd97706,emissiveIntensity:.65,roughness:.2,flatShading:1}));
crystal.position.y=1.4;crystal.castShadow=1;shrine.add(crystal);addOutline(shrine,1.06);sc.add(shrine);
solids.push({x:sx,z:sz,r:2.1,topY:sy+2.3});

const chests=[],chestWood=M(0x92400e,.7,.1),chestTrim=M(0xfacc15,.35,.6);
const chestItems=[
  {id:"rattle",name:"Rattle Charm",bone:1,desc:"Bone +1 & +4 Bone Speed",apply:(p,m)=>{p.bones+=1;p.boneSpd+=Math.round(4*m);}},
  {id:"marrow",name:"Marrow Spikes",bone:1,desc:"+6 Bone DMG & +1 Bounce",apply:(p,m)=>{p.boneDmg+=Math.round(6*m);p.bounces+=1;}},
  {id:"lantern",name:"Soul Lantern",bone:0,desc:"+20 Max HP & +2 Heal/s",apply:(p,m)=>{p.maxHp+=Math.round(20*m);p.hp=Math.min(p.maxHp,p.hp+Math.round(20*m));p.regen+=2*m;}},
  {id:"greaves",name:"Spiked Greaves",bone:0,desc:"+2 Move Speed",apply:(p,m)=>{p.spd+=2*m;}}
];
const spawnChest=(x,z)=>{const y=groundY(x,z),g=new T.Group();g.position.set(x,y,z);
  const box=new T.Mesh(new T.BoxGeometry(1.1,.75,.85),chestWood);box.position.y=.38;box.castShadow=1;box.receiveShadow=1;
  const lid=new T.Mesh(new T.BoxGeometry(1.14,.24,.88),chestWood);lid.position.set(0,.82,0);lid.castShadow=1;
  const lock=new T.Mesh(new T.BoxGeometry(.24,.24,.12),chestTrim);lock.position.set(0,.72,.44);
  g.add(box,lid,lock);addOutline(g,1.06);sc.add(g);chests.push({x,z,y,g,lid,cost:25,opened:0});
};
for(let i=0;i<14;i++){const a=Math.random()*6.28,r=16+Math.random()*(R-45);spawnChest(Math.cos(a)*r,Math.sin(a)*r);}

const rig=createCalcium();addOutline(rig.root,1.07);sc.add(rig.root);
const {root,hips,spine,legL,legR,armL,armR,boneMat}=rig;

const makePl=()=>({x:0,y:groundY(0,0),z:0,vy:0,spd:14.5,yaw:0,at:0,sa:0,gnd:1,lt:0,tk:0,dead:0,deathDone:0,hp:100,maxHp:100,regen:0,xp:0,xpReq:22,lv:1,cash:0,inv:0,kills:0,atkCd:0,atkBase:.75,spawnCd:0,time:0,bones:1,boneDmg:14,boneSpd:26,bounces:1,isCalcium:1,counts:{},items:{}});
let pl=makePl();
const enemies=[],dying=[],bones=[],orbs=[];let cYaw=0,cPitch=.4,mode="menu",paused=0,bossRef=null,respawnTimer=null,lootTimer=null;const keys=new Set();

const showLoot=txt=>{lootBanner.textContent=txt;lootBanner.style.display="block";clearTimeout(lootTimer);lootTimer=setTimeout(()=>lootBanner.style.display="none",2400);};
const fmtTime=s=>{const t=Math.max(0,Math.floor(s)),d=Math.floor(t/86400),h=Math.floor((t%86400)/3600),m=Math.floor((t%3600)/60),sec=t%60;
  const mm=String(m).padStart(2,"0"),ss=String(sec).padStart(2,"0");
  return d>0?`${d}d ${String(h).padStart(2,"0")}:${mm}:${ss}`:h>0?`${String(h).padStart(2,"0")}:${mm}:${ss}`:`${mm}:${ss}`;
};

const clearEntities=()=>{
  for(const e of enemies)sc.remove(e.m);enemies.length=0;
  for(const d of dying)sc.remove(d.m);dying.length=0;
  for(const b of bones)sc.remove(b.m);bones.length=0;
  for(const o of orbs)sc.remove(o.m);orbs.length=0;
  bossRef=null;
};

const startGame=()=>{
  clearTimeout(respawnTimer);clearEntities();pl=makePl();cYaw=0;cPitch=.4;paused=0;mode="play";
  root.rotation.set(0,0,0);root.scale.set(1,1,1);armL.p.rotation.z=armR.p.rotation.z=0;
  menuBox.style.display="none";deathBox.style.display="none";lvBox.style.display="none";upgModal.style.display="none";
  timerHud.style.display="flex";hud.style.display="block";upgBtn.style.display="block";
  ren.domElement.requestPointerLock?.();
};

const renderMenu=(tab="play")=>{
  mode="menu";paused=0;timerHud.style.display="none";bossHud.style.display="none";hud.style.display="none";upgBtn.style.display="none";upgModal.style.display="none";promptHud.style.display="none";deathBox.style.display="none";
  menuBox.style.display="flex";
  menuBox.innerHTML=`<div style="background:linear-gradient(160deg,#0f172af5,#1e1b4bf2);border:2px solid #38bdf888;border-radius:20px;padding:clamp(16px,3.5vw,24px);max-width:520px;width:100%;max-height:92vh;overflow:auto;color:#f8fafc;box-shadow:0 20px 50px #000b">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
      <div>
        <div style="font-size:clamp(22px,4.5vw,28px);font-weight:900;letter-spacing:.08em;background:linear-gradient(90deg,#fde047,#4ade80,#38bdf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent">BONKLY</div>
        <div style="font-size:11px;color:#86efac">Sunlit Meadow · Bone Action</div>
      </div>
      <div style="display:flex;gap:8px">
        <button id="tabPlay" style="padding:8px 13px;border-radius:11px;border:1px solid ${tab==="play"?"#4ade80":"#ffffff28"};background:${tab==="play"?"linear-gradient(135deg,#16a34a,#15803d)":"#090d16cc"};color:${tab==="play"?"#052e16":"#e2e8f0"};font:900 12px ${pxFont};cursor:pointer">Play</button>
        <button id="tabChar" style="padding:8px 13px;border-radius:11px;border:1px solid ${tab==="char"?"#facc15":"#ffffff28"};background:${tab==="char"?"linear-gradient(135deg,#f59e0b,#d97706)":"#090d16cc"};color:${tab==="char"?"#1c1917":"#e2e8f0"};font:900 12px ${pxFont};cursor:pointer">Characters</button>
      </div>
    </div>
    ${tab==="play"?`
      <div style="background:linear-gradient(135deg,#14532d66,#0f172acc);border:1px solid #4ade8055;border-radius:14px;padding:14px;margin-bottom:16px;font-size:12px;color:#e2e8f0">
        <div style="color:#fde047;font-weight:800;margin-bottom:6px">CONTROLS</div>
        <div><b>WASD</b> Move · <b>Space</b> Jump · <b>E</b> Summon Golem / Open Chests</div>
        <div style="margin-top:6px;color:#86efac">Earn Cash from kills & Stone Golem · Spend Cash on ground chests</div>
      </div>
      <button id="btnStart" style="width:100%;padding:13px;border-radius:13px;border:none;background:linear-gradient(90deg,#4ade80,#22c55e,#38bdf8);color:#052e16;font:900 14px ${pxFont};letter-spacing:.05em;cursor:pointer;box-shadow:0 8px 24px #22c55e44">PLAY BONKLY</button>
    `:`
      <div style="background:linear-gradient(135deg,#1e293be6,#312e81b8);border:1px solid #facc1577;border-radius:14px;padding:14px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span style="font-size:17px;font-weight:900;color:#fde047">CALCIUM</span>
          <span style="font-size:10px;font-weight:900;padding:3px 9px;border-radius:99px;background:#4ade8028;border:1px solid #4ade8077;color:#4ade80">SKELETON</span>
        </div>
        <p style="margin:0 0 8px;font-size:12px;color:#f1f5f9;line-height:1.45">A lively low-poly bone warrior tossing bouncing bones across the sunlit grass hills.</p>
        <div style="font-size:11px;color:#fde047;line-height:1.45;border-top:1px solid #ffffff1c;padding-top:8px">
          <b>Bone Synergy:</b> Bone upgrade cards (<i>Bone, Swift Bones, Tough Marrow</i>) and chest bone items give <b>+20% extra effect</b> to Calcium.
        </div>
      </div>
      <button id="btnStart2" style="width:100%;padding:13px;border-radius:13px;border:none;background:linear-gradient(90deg,#fde047,#4ade80);color:#052e16;font:900 14px ${pxFont};letter-spacing:.05em;cursor:pointer">PLAY AS CALCIUM</button>
    `}
  </div>`;
  menuBox.querySelector("#tabPlay").onclick=()=>renderMenu("play");
  menuBox.querySelector("#tabChar").onclick=()=>renderMenu("char");
  menuBox.querySelector("#btnStart")?.addEventListener("click",startGame);
  menuBox.querySelector("#btnStart2")?.addEventListener("click",startGame);
};

const showDeathScreen=()=>{
  if(document.pointerLockElement)document.exitPointerLock?.();
  timerHud.style.display="none";bossHud.style.display="none";hud.style.display="none";upgBtn.style.display="none";upgModal.style.display="none";promptHud.style.display="none";
  deathBox.style.display="flex";
  deathBox.innerHTML=`<div style="background:#090d16f5;border:2px solid #ef444477;border-radius:18px;padding:20px;max-width:440px;width:100%;color:#f8fafc;box-shadow:0 18px 44px #000a">
    <div style="font-size:20px;font-weight:900;color:#f87171;margin-bottom:4px">YOU DIED</div>
    <div style="font-size:12px;color:#94a3b8;margin-bottom:14px">Calcium collapsed on the meadow.</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;font-size:12px">
      <div style="background:#0f172a;padding:10px;border-radius:10px">Time: <b>${fmtTime(pl.time)}</b></div>
      <div style="background:#0f172a;padding:10px;border-radius:10px">Level: <b>${pl.lv}</b></div>
      <div style="background:#0f172a;padding:10px;border-radius:10px">Kills: <b>${pl.kills}</b></div>
      <div style="background:#0f172a;padding:10px;border-radius:10px;color:#fde047">Cash: <b>$${pl.cash}</b></div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <button id="retryBtn" style="flex:1;min-width:120px;padding:11px;border-radius:11px;border:none;background:#22c55e;color:#052e16;font:900 13px ${pxFont};cursor:pointer">PLAY AGAIN</button>
      <button id="homeBtn" style="flex:1;min-width:120px;padding:11px;border-radius:11px;border:1px solid #ffffff28;background:#1e293b;color:#f8fafc;font:800 13px ${pxFont};cursor:pointer">MAIN MENU</button>
    </div>
  </div>`;
  deathBox.querySelector("#retryBtn").onclick=startGame;
  deathBox.querySelector("#homeBtn").onclick=()=>renderMenu("play");
};

const renderUpgradesModal=()=>{
  const uEntries=Object.entries(pl.counts),iEntries=Object.entries(pl.items);
  upgModal.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-weight:900;color:#38bdf8">UPGRADES & ITEMS</span><button id="closeUpg" style="background:none;border:none;color:#94a3b8;font:900 14px ${pxFont};cursor:pointer">X</button></div>
    <div style="font-size:10px;color:#94a3b8;text-transform:uppercase;margin-bottom:4px">Upgrades</div>
    ${uEntries.length?uEntries.map(([k,n])=>{const col=RARITIES.find(r=>k.startsWith(r.n+" "))?.c||"#e2e8f0";return`<div style="display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid #ffffff12;color:${col}"><span>${k}</span><b>Lv ${n}</b></div>`;}).join(""):`<div style="color:#64748b;margin-bottom:8px">No upgrades yet</div>`}
    <div style="font-size:10px;color:#fde047;text-transform:uppercase;margin:8px 0 4px">Chest Items</div>
    ${iEntries.length?iEntries.map(([k,n])=>`<div style="display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid #ffffff12;color:#fef08a"><span>${k}</span><b>x${n}</b></div>`).join(""):`<div style="color:#64748b">No chest items yet</div>`}`;
  upgModal.querySelector("#closeUpg").onclick=()=>upgModal.style.display="none";
};
upgBtn.onclick=()=>{const vis=upgModal.style.display==="block";if(!vis)renderUpgradesModal();upgModal.style.display=vis?"none":"block";};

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
  const rar=rollRarity(),cap=RARITY_CAP[rar.n]||3;
  const avail=chestItems.filter(it=>(pl.items[`${rar.n} ${it.name}`]||0)<cap);
  if(avail.length){
    const it=avail[(Math.random()*avail.length)|0],key=`${rar.n} ${it.name}`;
    pl.items[key]=(pl.items[key]||0)+1;
    it.apply(pl,rar.m*(it.bone&&pl.isCalcium?1.2:1));
    showLoot(`${rar.n} ${it.name} (${pl.items[key]}/${cap}) · ${it.desc}`);
  }else{
    pl.cash+=c.cost+25;
    showLoot(`Chest Cap Reached · +$${c.cost+25} Cash`);
  }
  setTimeout(()=>{sc.remove(c.g);const idx=chests.indexOf(c);if(idx>-1)chests.splice(idx,1);const a=Math.random()*6.28,rad=18+Math.random()*(R-45);spawnChest(Math.cos(a)*rad,Math.sin(a)*rad);},1200);
};

ren.domElement.onclick=()=>{if(mode==="play"&&!paused&&!pl.dead)ren.domElement.requestPointerLock?.()};
addEventListener("mousemove",e=>{if(mode!=="play"||paused||pl.dead||document.pointerLockElement!==ren.domElement)return;
  const dx=Math.max(-80,Math.min(80,e.movementX||0)),dy=Math.max(-80,Math.min(80,e.movementY||0));
  cYaw-=dx*.0032;cPitch=Math.max(.1,Math.min(1.2,cPitch+dy*.0032));
});
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(k))e.preventDefault();
  if(mode!=="play")return;
  if(k===" "&&pl.gnd&&!paused&&!pl.dead){pl.vy=14.5;pl.gnd=0;}
  if(k==="e"&&!paused&&!pl.dead){
    if(!bossRef&&Math.hypot(pl.x-sx,pl.z-sz)<4.2)spawnBoss();
    for(const c of chests)if(!c.opened&&Math.hypot(pl.x-c.x,pl.z-c.z)<3.2)openChest(c);
  }
  keys.add(k);
});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("resize",()=>{cam.aspect=w()/h();cam.updateProjectionMatrix();setSize();});

const resolveSolids=(posObj,rad=.42,topCheck=1)=>{
  const lim=R-4,d=Math.hypot(posObj.x,posObj.z);
  if(d>lim){posObj.x=posObj.x/d*lim;posObj.z=posObj.z/d*lim;}
  for(let i=0;i<solids.length;i++){
    const s=solids[i];
    if(topCheck&&posObj.y>=s.topY-.15)continue;
    const dx=posObj.x-s.x,dz=posObj.z-s.z,dist=Math.hypot(dx,dz)||.001,minD=s.r+rad;
    if(dist<minD){posObj.x=s.x+dx/dist*minD;posObj.z=s.z+dz/dist*minD;}
  }
};
const supY=()=>{let y=groundY(pl.x,pl.z);for(let i=0;i<solids.length;i++){const s=solids[i];if(Math.hypot(pl.x-s.x,pl.z-s.z)<=s.r+.35&&pl.y>=s.topY-.3&&s.topY>y)y=s.topY;}return y;};

const pose=(mv,air,t)=>{const wv=Math.sin(pl.tk*.65);
if(air){const up=pl.vy>0,fl=Math.sin(t*9)*.12;spine.rotation.x=up?.18:-.1;spine.rotation.z=wv*.08;legL.p.rotation.x=up?-.65:-.18;legR.p.rotation.x=up?-.42:.1;legL.b.rotation.x=up?1:.25;legR.b.rotation.x=up?.72:.18;armL.p.rotation.x=(up?-1.95:-.9)+fl;armR.p.rotation.x=(up?-1.7:-.75)-fl;hips.position.y=.86;return;}
if(pl.lt>0){hips.position.y=.76;spine.rotation.x=.18;legL.p.rotation.x=legR.p.rotation.x=-.28;legL.b.rotation.x=legR.b.rotation.x=.62;armL.p.rotation.x=armR.p.rotation.x=-.35;return;}
if(mv){const ph=t*6,s=Math.sin(ph),c=Math.cos(ph);hips.position.y=.86+Math.abs(s)*.05;spine.rotation.x=.1+Math.abs(c)*.035;spine.rotation.z=s*.06+wv*.02;legL.p.rotation.x=s*.62;legR.p.rotation.x=-s*.62;legL.b.rotation.x=Math.max(0,-c*.72);legR.b.rotation.x=Math.max(0,c*.72);armL.p.rotation.x=-s*.65;armR.p.rotation.x=s*.65;}
else{hips.position.y=.86+Math.abs(wv)*.02;spine.rotation.x=.02*Math.cos(pl.tk*.4);spine.rotation.z=wv*.045;legL.p.rotation.x=legR.p.rotation.x=legL.b.rotation.x=legR.b.rotation.x=0;armL.p.rotation.x=wv*.08;armR.p.rotation.x=-wv*.08;}};

// 3 upgrade cards stacked vertically like Megabonk
const openLevelUp=()=>{paused=1;if(document.pointerLockElement)document.exitPointerLock?.();lvBox.style.display="flex";
  const cards=buildUpgradeCards(pl);
  lvBox.innerHTML=`<div style="background:#0f172af8;border:2px solid #38bdf866;border-radius:16px;padding:16px;max-width:440px;width:100%;max-height:90vh;overflow:auto;color:#f8fafc">
    <div style="font-size:15px;font-weight:900;color:#fde047;margin-bottom:10px">Level ${pl.lv} · Choose Upgrade</div>
    <div style="display:flex;flex-direction:column;gap:9px">${cards.map((x,i)=>`<button data-i="${i}" style="width:100%;text-align:left;padding:11px 13px;border-radius:12px;border:1px solid ${x.rar.c}77;background:#1e293b;color:#f8fafc;cursor:pointer">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span style="font-weight:800;font-size:13px">${x.def.name} (${x.cur}/${x.cap}${x.def.bone?" · Bone":""})</span>
        <span style="font-size:10px;font-weight:900;color:${x.rar.c};padding:2px 8px;border-radius:99px;background:#090d16aa">${x.rar.n}</span>
      </div>
      <div style="color:${x.cur>=x.cap?"#fde047":"#cbd5e1"};font-size:12px;margin-top:4px">${x.label}</div>
    </button>`).join("")}</div>
  </div>`;
  lvBox.querySelectorAll("button").forEach(b=>b.onclick=()=>{applyUpgradeCard(pl,cards[+b.dataset.i]);lvBox.style.display="none";paused=0;ren.domElement.requestPointerLock?.();});
};

const spawnEnemy=()=>{
  const cap=Math.min(50,20+Math.floor(pl.time/14)*4);if(enemies.length>=cap)return;
  const a=Math.random()*6.28,dist=22+Math.random()*24,lim=R-10,x=Math.max(-lim,Math.min(lim,pl.x+Math.cos(a)*dist)),z=Math.max(-lim,Math.min(lim,pl.z+Math.sin(a)*dist));
  if(Math.hypot(x,z)>lim)return;
  const isLoggy=Math.random()<.5,rootE=new T.Group();
  let body=null,blobRig=null;
  if(isLoggy){body=createLoggy();rootE.add(body);}
  else{blobRig=createBlobby();body=blobRig.mesh;rootE.add(body);}
  addOutline(rootE,1.07);
  const hpBar=makeHpBar(isLoggy?1.15:1.45);rootE.add(hpBar.g);
  const maxHp=(isLoggy?24:32)+pl.lv*5+Math.floor(pl.time/25)*7;
  rootE.position.set(x,groundY(x,z)+(isLoggy?.45:.62),z);sc.add(rootE);
  enemies.push({type:isLoggy?"loggy":"blobby",m:rootE,body,blobRig,hpBar,hp:maxHp,maxHp,spd:(isLoggy?7.4:5.4)+Math.min(4.5,pl.time/45),ph:Math.random()*6.28,px:x,pz:z,reward:isLoggy?9:12});
};

const hurtPl=dmg=>{if(mode!=="play"||pl.inv>0||pl.dead||paused)return;pl.hp=Math.max(0,pl.hp-dmg);pl.inv=.65;
  if(pl.hp<=0){pl.dead=1;pl.deathDone=0;pl.vy=9.5;
    armL.p.rotation.z=1.35;armR.p.rotation.z=-1.35;legL.p.rotation.x=-.9;legR.p.rotation.x=-.7;
    clearTimeout(respawnTimer);
    respawnTimer=setTimeout(()=>{if(mode==="play"&&pl.dead&&!pl.deathDone){pl.deathDone=1;showDeathScreen();}},780);
  }
};

const throwBones=()=>{if(bones.length>40)return;
  for(let i=0;i<pl.bones;i++){
    let best=null,bestD=1e9;
    for(let j=0;j<enemies.length;j++){const e=enemies[j],d=Math.hypot(e.m.position.x-pl.x,e.m.position.z-pl.z);if(d<bestD){bestD=d;best=e;}}
    const ang=best?Math.atan2(best.m.position.x-pl.x,best.m.position.z-pl.z):pl.yaw+(i-(pl.bones-1)/2)*.22;
    const bm=new T.Mesh(new T.BoxGeometry(.14,.14,.55),boneMat);bm.position.set(pl.x,pl.y+1.1,pl.z);sc.add(bm);
    bones.push({m:bm,vx:Math.sin(ang)*pl.boneSpd,vz:Math.cos(ang)*pl.boneSpd,spd:pl.boneSpd,dmg:pl.boneDmg,life:1.35,bounces:pl.bounces,hit:new Set()});
  }
};

let last=performance.now(),camX=0,camY=6,camZ=9;
(function loop(now){const dt=Math.min(.033,Math.max(.001,(now-last)/1e3));last=now;
  crystal.rotation.y+=dt*1.6;crystal.position.y=1.4+Math.sin(now*.004)*.15;
  if(mode==="play"&&!paused){
    pl.time+=dt;
    if(pl.dead){
      pl.vy-=24*dt;pl.y=Math.max(groundY(pl.x,pl.z),pl.y+pl.vy*dt);
      root.position.set(pl.x,pl.y,pl.z);root.rotation.z=Math.min(Math.PI*.48,root.rotation.z+dt*6);
      const sK=Math.max(.35,root.scale.x-dt*.85);root.scale.set(sK,sK,sK);
    }else{
      if(pl.regen>0&&pl.hp<pl.maxHp)pl.hp=Math.min(pl.maxHp,pl.hp+pl.regen*dt);
      let f=0,r=0;if(keys.has("w")||keys.has("arrowup"))f++;if(keys.has("s")||keys.has("arrowdown"))f--;if(keys.has("d")||keys.has("arrowright"))r++;if(keys.has("a")||keys.has("arrowleft"))r--;
      const len=Math.hypot(f,r),mv=len>0,s=Math.sin(cYaw),c=Math.cos(cYaw);
      if(mv){const mx=(-s*f+c*r)/len,mz=(-c*f-s*r)/len;pl.x+=mx*pl.spd*dt;pl.z+=mz*pl.spd*dt;pl.yaw=Math.atan2(mx,mz);}
      resolveSolids(pl,.42,1);
      const wg=pl.gnd,sy=supY();pl.vy-=34*dt;pl.y+=pl.vy*dt;
      if(pl.y<=sy){pl.y=sy;if(!wg)pl.lt=.12;pl.vy=0;pl.gnd=1;}else pl.gnd=0;
      resolveSolids(pl,.42,1);pl.lt=Math.max(0,pl.lt-dt);pl.inv=Math.max(0,pl.inv-dt);
      root.position.set(pl.x,pl.y,pl.z);root.rotation.y=pl.yaw;
      pl.sa+=dt;while(pl.sa>=1/5){pl.sa-=1/5;pl.at+=1/5;pl.tk++;pose(mv,!pl.gnd,pl.at);}

      let pr="";
      if(!bossRef&&Math.hypot(pl.x-sx,pl.z-sz)<4.4)pr="Press E · Summon Stone Golem";
      for(const c of chests)if(!c.opened&&Math.hypot(pl.x-c.x,pl.z-c.z)<3.2)pr=`Press E · Open Chest ($${c.cost} Cash)`;
      promptHud.style.display=pr?"block":"none";promptHud.textContent=pr;

      pl.spawnCd-=dt;if(pl.spawnCd<=0){pl.spawnCd=Math.max(.28,1.1-pl.time*.006);const batch=1+(pl.time>40?1:0)+(pl.time>100?1:0);for(let b=0;b<batch;b++)spawnEnemy();}
      pl.atkCd-=dt;if(pl.atkCd<=0){pl.atkCd=Math.max(.18,pl.atkBase);throwBones();}
    }

    for(let i=bones.length-1;i>=0;i--){const b=bones[i];b.life-=dt;b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.m.position.y=Math.max(b.m.position.y,groundY(b.m.position.x,b.m.position.z)+.9);b.m.rotation.y+=16*dt;
      for(let j=enemies.length-1;j>=0;j--){const e=enemies[j];if(b.hit.has(e))continue;
        const radHit=e.type==="boss"?2.4:1.25;
        if(Math.hypot(e.m.position.x-b.m.position.x,e.m.position.z-b.m.position.z)<radHit){b.hit.add(e);e.hp-=b.dmg;
          if(e.hp<=0){
            if(e.type==="boss")bossRef=null;
            startDeath(e,Math.atan2(b.vx,b.vz));enemies.splice(j,1);
          }else{
            setHp(e,e.hp/e.maxHp);
            if(e.blobRig)e.blobRig.hv.y+=4.5;
            if(b.bounces>0){b.bounces--;const a=Math.random()*6.28;b.vx=Math.cos(a)*b.spd;b.vz=Math.sin(a)*b.spd;}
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
      let nx=e.m.position.x+dx/dist*e.spd*dt,nz=e.m.position.z+dz/dist*e.spd*dt;
      const ep={x:nx,z:nz,y:e.m.position.y};resolveSolids(ep,e.type==="boss"?1.6:.55,0);nx=ep.x;nz=ep.z;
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
    hud.innerHTML=`<div style="display:flex;justify-content:space-between;font-weight:900;margin-bottom:4px"><span style="color:#4ade80">LV ${pl.lv}</span><span style="color:#fde047">$${pl.cash} Cash</span></div>
      <div style="font-size:10px;color:#94a3b8;display:flex;justify-content:space-between;margin-bottom:2px"><span>XP</span><span>${Math.floor(pl.xp)}/${pl.xpReq}</span></div>
      <div style="height:5px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:7px"><div style="height:100%;width:${xpPct}%;background:linear-gradient(90deg,#22c55e,#4ade80)"></div></div>
      <div style="font-size:11px;font-weight:800;display:flex;justify-content:space-between;margin-bottom:3px"><span>HP ${Math.ceil(pl.hp)}/${pl.maxHp}</span><span>+${pl.regen.toFixed(1)}/s</span></div>
      <div style="height:6px;background:#ffffff1c;border-radius:99px;overflow:hidden;margin-bottom:6px"><div style="height:100%;width:${hpPct}%;background:linear-gradient(90deg,#ef4444,#f87171)"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1"><span>Kills ${pl.kills}</span><span>${pl.dead?"FALLING":bossRef?"BOSS ACTIVE":"Morning"}</span></div>`;
  }
  const asp=w()/h(),camDist=asp<.8?11.5:9.2,hCam=Math.cos(cPitch)*camDist;
  const tx=pl.x+Math.sin(cYaw)*hCam,tz=pl.z+Math.cos(cYaw)*hCam,ty=Math.max(pl.y+1.35+Math.sin(cPitch)*camDist,groundY(tx,tz)+1.2);
  const lerpK=Math.min(1,dt*18);camX+=(tx-camX)*lerpK;camY+=(ty-camY)*lerpK;camZ+=(tz-camZ)*lerpK;
  cam.position.set(camX,camY,camZ);cam.lookAt(pl.x,pl.y+1.25,pl.z);
  ren.render(sc,cam);requestAnimationFrame(loop);
})(last);
renderMenu("play");
}