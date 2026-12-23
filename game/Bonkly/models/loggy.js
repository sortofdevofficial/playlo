import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.85)=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1});
const barkM=M(0x7c4a24,.9),barkEndM=M(0xd6b385,.8),mossM=M(0x3f6212,.9),twigM=M(0x4a2e16,.9);
const whiteM=new T.MeshBasicMaterial({color:0xffffff}),pupilM=new T.MeshBasicMaterial({color:0x0f172a});
const eye=(g,x,y,z)=>{const e=new T.Mesh(new T.SphereGeometry(.12,6,6),whiteM);e.position.set(x,y,z);const p=new T.Mesh(new T.SphereGeometry(.055,6,6),pupilM);p.position.set(x*.98,y,z+.09);g.add(e,p);};
export function createLoggy(){
  const b=new T.Group(),cyl=new T.Mesh(new T.CylinderGeometry(.43,.43,1.3,8),[barkM,barkEndM,barkEndM]);
  cyl.rotation.z=Math.PI/2;cyl.castShadow=1;b.add(cyl);
  const moss=new T.Mesh(new T.BoxGeometry(.85,.12,.45),mossM);moss.position.set(0,.4,.05);b.add(moss);
  [-1,1].forEach(s=>{const tw=new T.Mesh(new T.CylinderGeometry(.04,.06,.38,5),twigM);tw.position.set(s*.72,.08,0);tw.rotation.z=-s*1.2;b.add(tw);});
  eye(b,-.26,.12,.39);eye(b,.26,.12,.39);
  return b;
}