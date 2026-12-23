import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.85)=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1});
const trunkM=M(0x5c3a21,.9),leaf1=M(0x166534),leaf2=M(0x15803d);
export function createTree(s=1){
  const g=new T.Group(),tr=new T.Mesh(new T.CylinderGeometry(.25*s,.38*s,1.8*s,5),trunkM);
  tr.position.y=.9*s;tr.castShadow=1;g.add(tr);
  [[2*s,2.3*s,2.5*s,leaf1],[1.55*s,2.1*s,4*s,leaf2],[1.1*s,1.9*s,5.3*s,leaf1]].forEach(([r,h,y,m])=>{
    const n=new T.Mesh(new T.ConeGeometry(r,h,6),m);n.position.y=y;n.castShadow=1;g.add(n);
  });
  return{mesh:g,r:.6*s,h:1.8*s};
}