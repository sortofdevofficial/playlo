import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const rockM=new T.MeshStandardMaterial({color:0x64748b,roughness:.9,flatShading:1});
export function createRock(s=1){
  const m=new T.Mesh(new T.DodecahedronGeometry(.95*s,0),rockM);
  m.scale.set(1.2,.85,1);m.castShadow=1;
  return{mesh:m,r:1*s,h:1.05*s,yOff:.55*s};
}