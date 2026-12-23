import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const tex=()=>{const c=document.createElement("canvas");c.width=c.height=16;const x=c.getContext("2d");
  for(let y=0;y<16;y++)for(let i=0;i<16;i++){const v=((i*73+y*137)^((i+y)*29))&15;x.fillStyle=v<4?"#15803d":v<11?"#22c55e":"#4ade80";x.fillRect(i,y,1,1);}
  const t=new T.CanvasTexture(c);t.magFilter=t.minFilter=T.NearestFilter;return t;
};
export function createBlobby(){
  const mesh=new T.Group();
  const slimy=new T.MeshStandardMaterial({color:0x22c55e,map:tex(),transparent:1,opacity:.72,roughness:.22,metalness:.05,flatShading:1,depthWrite:0});
  const eyeM=new T.MeshBasicMaterial({color:0x090d16});
  const torso=new T.Mesh(new T.SphereGeometry(.56,10,8),slimy);torso.scale.set(1.08,.82,1.02);torso.position.y=.12;torso.castShadow=1;mesh.add(torso);
  const head=new T.Group();head.position.set(0,.48,0);
  const dome=new T.Mesh(new T.SphereGeometry(.42,10,8),slimy);dome.scale.set(1,.88,.96);dome.castShadow=1;head.add(dome);
  [-.16,.16].forEach(ex=>{const e=new T.Mesh(new T.BoxGeometry(.09,.12,.08),eyeM);e.position.set(ex,.04,.37);head.add(e);});
  mesh.add(head);
  const tent=[];
  [[-.38,-.1,.18],[.38,-.1,.18],[-.32,-.1,-.24],[.32,-.1,-.24]].forEach(([tx,ty,tz])=>{
    const piv=new T.Group();piv.position.set(tx,ty,tz);
    const seg1=new T.Mesh(new T.BoxGeometry(.16,.34,.16),slimy);seg1.position.y=-.16;seg1.castShadow=1;
    const seg2=new T.Mesh(new T.BoxGeometry(.12,.26,.12),slimy);seg2.position.y=-.42;seg2.castShadow=1;
    piv.add(seg1,seg2);mesh.add(piv);tent.push({piv,seg1,seg2});
  });
  return{mesh,torso,head,tent,hv:{x:0,y:0,z:0}};
}