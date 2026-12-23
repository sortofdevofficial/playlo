import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.2,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1,...o});
const jelly=M(0x22c55e,.15,{transparent:1,opacity:.84}),shine=M(0x4ade80,.1,{transparent:1,opacity:.65}),coreM=M(0xecfccb,.25);
const wM=new T.MeshBasicMaterial({color:0xffffff}),pM=new T.MeshBasicMaterial({color:0x090d16});
const eye=(g,x,y,z)=>{const e=new T.Mesh(new T.SphereGeometry(.12,6,6),wM);e.position.set(x,y,z);const p=new T.Mesh(new T.SphereGeometry(.055,6,6),pM);p.position.set(x*.98,y,z+.09);g.add(e,p);};
export function createBlobby(){
  const b=new T.Group(),torso=new T.Group(),head=new T.Group();
  head.position.y=.48;torso.add(head);b.add(torso);
  const base=new T.Mesh(new T.DodecahedronGeometry(.56,1),jelly);base.scale.set(1.15,.85,1.1);base.castShadow=1;torso.add(base);
  const cap=new T.Mesh(new T.DodecahedronGeometry(.44,1),shine);cap.scale.set(1,.95,1);head.add(cap);
  const core=new T.Mesh(new T.OctahedronGeometry(.22,0),coreM);core.position.y=.05;head.add(core);
  eye(head,-.18,.08,.38);eye(head,.18,.08,.38);
  const tent=[];
  [[-.45,-.05,.15],[.45,-.05,.15],[-.25,-.15,-.38],[.25,-.15,-.38]].forEach(([x,y,z])=>{
    const piv=new T.Group();piv.position.set(x,y,z);
    const seg=new T.Mesh(new T.CylinderGeometry(.09,.04,.34,5),jelly);seg.position.y=-.16;seg.castShadow=1;
    piv.add(seg);b.add(piv);tent.push({piv,bx:x,by:y,bz:z,vx:0,vy:0,vz:0});
  });
  return{mesh:b,torso,head,tent,hv:{x:0,y:0,z:0}};
}