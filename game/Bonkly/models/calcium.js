import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.5)=>new T.MeshStandardMaterial({color:c,roughness:r,flatShading:1});
const bone=M(0xf5f1e6,.45),shade=M(0xc9c0ab,.6),dark=M(0x070a12,.9),eyeC=new T.MeshBasicMaterial({color:0x38bdf8});
export function createCalcium(){
  const root=new T.Group(),hips=new T.Group(),spine=new T.Group(),skull=new T.Group();
  hips.position.y=.86;root.add(hips);spine.position.y=.12;hips.add(spine);skull.position.y=.9;spine.add(skull);
  hips.add(new T.Mesh(new T.BoxGeometry(.48,.16,.28),shade));
  const spCol=new T.Mesh(new T.CylinderGeometry(.05,.065,.7,5),shade);spCol.position.y=.35;spine.add(spCol);
  const clav=new T.Mesh(new T.BoxGeometry(.64,.06,.12),bone);clav.position.y=.62;clav.castShadow=1;spine.add(clav);
  for(let i=0;i<4;i++){const rib=new T.Mesh(new T.BoxGeometry(.52-i*.05,.052,.32-i*.03),bone);rib.position.y=.52-i*.105;rib.castShadow=1;spine.add(rib);}
  const cr=new T.Mesh(new T.DodecahedronGeometry(.27,0),bone);cr.scale.set(.95,1.02,1.1);cr.position.y=.08;cr.castShadow=1;skull.add(cr);
  const br=new T.Mesh(new T.BoxGeometry(.36,.065,.14),shade);br.position.set(0,.12,.21);skull.add(br);
  const ck=new T.Mesh(new T.BoxGeometry(.38,.1,.16),bone);ck.position.set(0,-.02,.19);skull.add(ck);
  const jaw=new T.Mesh(new T.BoxGeometry(.25,.1,.2),shade);jaw.position.set(0,-.2,.11);jaw.castShadow=1;skull.add(jaw);
  const mth=new T.Mesh(new T.BoxGeometry(.22,.055,.04),dark);mth.position.set(0,-.115,.24);skull.add(mth);
  const ns=new T.Mesh(new T.ConeGeometry(.045,.09,3),dark);ns.rotation.x=Math.PI;ns.position.set(0,-.01,.265);skull.add(ns);
  [-1,1].forEach(s=>{const sk=new T.Mesh(new T.BoxGeometry(.115,.115,.07),dark);sk.position.set(s*.105,.045,.235);sk.rotation.z=-s*.14;skull.add(sk);const pp=new T.Mesh(new T.BoxGeometry(.035,.035,.03),eyeC);pp.position.set(s*.105,.045,.272);skull.add(pp);});
  for(let i=-2;i<=2;i++){const t=new T.Mesh(new T.BoxGeometry(.032,.048,.025),bone);t.position.set(i*.042,-.115,.262);skull.add(t);}
  const limb=(len,leg)=>{const p=new T.Group(),jt=new T.Mesh(new T.SphereGeometry(.055,6,6),shade),u=new T.Mesh(new T.CylinderGeometry(.048,.036,len*.48,5),bone);u.position.y=-len*.24;u.castShadow=1;
    const b=new T.Group();b.position.y=-len*.5;const kj=new T.Mesh(new T.SphereGeometry(.046,6,6),shade),l=new T.Mesh(new T.CylinderGeometry(.038,.03,len*.48,5),bone);l.position.y=-len*.24;l.castShadow=1;b.add(kj,l);
    if(leg){const f=new T.Mesh(new T.BoxGeometry(.12,.065,.26),bone);f.position.set(0,-len*.5,.07);f.castShadow=1;b.add(f);}p.add(jt,u,b);return{p,b};};
  const legL=limb(.78,1),legR=limb(.78,1);legL.p.position.set(-.16,-.05,0);legR.p.position.set(.16,-.05,0);hips.add(legL.p,legR.p);
  const armL=limb(.6,0),armR=limb(.6,0);armL.p.position.set(-.36,.58,0);armR.p.position.set(.36,.58,0);spine.add(armL.p,armR.p);
  return{root,hips,spine,legL,legR,armL,armR,boneMat:bone};
}