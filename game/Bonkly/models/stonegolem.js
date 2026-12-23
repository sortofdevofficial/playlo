import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.82,m=.15)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:1});
const st=M(0x475569,.84,.16),crk=M(0x1e293b,.92,.1);
const glow=new T.MeshStandardMaterial({color:0xf97316,emissive:0xea580c,emissiveIntensity:.85,roughness:.3,flatShading:1});
export function createGolem(){
  const g=new T.Group();
  const torso=new T.Mesh(new T.DodecahedronGeometry(1.55,1),st);torso.scale.set(1.2,1.15,.95);torso.position.y=2.3;torso.castShadow=1;torso.receiveShadow=1;g.add(torso);
  const core=new T.Mesh(new T.OctahedronGeometry(.52,0),glow);core.position.set(0,2.35,1.25);g.add(core);
  const head=new T.Mesh(new T.BoxGeometry(1.15,.95,1.05),st);head.position.set(0,3.85,.35);head.castShadow=1;g.add(head);
  [-.28,.28].forEach(ex=>{const eye=new T.Mesh(new T.BoxGeometry(.22,.14,.12),glow);eye.position.set(ex,3.88,.88);g.add(eye);});
  const armL=new T.Group();armL.position.set(-2.15,2.9,0);const aL=new T.Mesh(new T.BoxGeometry(.85,2.2,.85),crk);aL.position.y=-.9;aL.castShadow=1;armL.add(aL);
  const armR=new T.Group();armR.position.set(2.15,2.9,0);const aR=new T.Mesh(new T.BoxGeometry(.85,2.2,.85),crk);aR.position.y=-.9;aR.castShadow=1;armR.add(aR);
  const legL=new T.Mesh(new T.BoxGeometry(.75,1.25,.85),crk);legL.position.set(-.65,.62,0);legL.castShadow=1;
  const legR=new T.Mesh(new T.BoxGeometry(.75,1.25,.85),crk);legR.position.set(.65,.62,0);legR.castShadow=1;
  g.add(armL,armR,legL,legR);
  return{g,armL,armR};
}