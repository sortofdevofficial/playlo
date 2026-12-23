import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.86,m=.12)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:1});
const st=M(0x64748b),dk=M(0x475569,.9),moss=M(0x65a30d,.85,.05);
const glow=new T.MeshStandardMaterial({color:0xfbbf24,emissive:0xf97316,emissiveIntensity:1.2,roughness:.25,flatShading:1});
export function createGolem(){
  const g=new T.Group(),body=new T.Group();g.add(body);
  const torso=new T.Mesh(new T.DodecahedronGeometry(1.45,1),st);torso.scale.set(1.05,1.28,1.15);torso.position.set(0,2.35,.05);torso.castShadow=1;torso.receiveShadow=1;body.add(torso);
  const cap=new T.Mesh(new T.BoxGeometry(1.1,.45,1.15),moss);cap.position.set(0,3.22,.15);cap.rotation.x=.22;cap.castShadow=1;body.add(cap);
  const head=new T.Group();head.position.set(0,3.55,.45);
  const brow=new T.Mesh(new T.BoxGeometry(.95,.42,1.05),st);brow.position.set(0,.22,0);brow.castShadow=1;
  const jaw=new T.Mesh(new T.BoxGeometry(.78,.58,.82),dk);jaw.position.set(0,-.26,.22);jaw.rotation.x=-.25;jaw.castShadow=1;
  [-.26,.26].forEach(ex=>{const eye=new T.Mesh(new T.BoxGeometry(.14,.1,.1),glow);eye.position.set(ex,.12,.52);head.add(eye);});
  head.add(brow,jaw);body.add(head);
  const arm=(sx)=>{const p=new T.Group();p.position.set(sx,2.85,.12);
    const sh=new T.Mesh(new T.BoxGeometry(.95,.55,1.05),moss);sh.position.set(0,.15,0);sh.castShadow=1;
    const f=new T.Mesh(new T.BoxGeometry(.92,1.75,1.05),st);f.position.set(0,-.75,.08);f.rotation.x=-.12;f.castShadow=1;f.receiveShadow=1;
    const fist=new T.Mesh(new T.BoxGeometry(.85,.65,.95),dk);fist.position.set(0,-1.68,.18);fist.castShadow=1;
    p.add(sh,f,fist);return p;};
  const armL=arm(-1.05),armR=arm(1.05);body.add(armL,armR);
  const leg=(sx,z0)=>{const p=new T.Group();p.position.set(sx,1.25,z0);
    const u=new T.Mesh(new T.BoxGeometry(.78,.68,.86),dk);u.position.set(0,-.28,0);u.castShadow=1;
    const ft=new T.Mesh(new T.BoxGeometry(.84,.42,1.18),st);ft.position.set(0,-1.04,.14);ft.castShadow=1;ft.receiveShadow=1;
    p.add(u,ft);return p;};
  const legL=leg(-.52,.12),legR=leg(.52,-.12);body.add(legL,legR);
  const update=(t,mv=1)=>{const w=mv?Math.sin(t*5.5):0,c=mv?Math.cos(t*5.5):0,br=Math.sin(t*2.4)*.04;
    body.position.y=mv?Math.abs(c)*.14:br;body.rotation.z=w*.06;head.rotation.x=-w*.08+br;
    armL.rotation.x=w*.62;armR.rotation.x=-w*.62;legL.rotation.x=-w*.55;legR.rotation.x=w*.55;};
  return{g,armL,armR,update};
}