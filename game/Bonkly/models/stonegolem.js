import*as T from"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const M=(c,r=.9,m=.15)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,flatShading:1}),B=(w,h,d,m,x=0,y=0,z=0,rx=0,rz=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);o.castShadow=o.receiveShadow=1;return o},D=(r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(new T.DodecahedronGeometry(r,0),m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.castShadow=o.receiveShadow=1;return o};
const st=M(0x475569,.92),dk=M(0x1e293b,.95),ms=M(0x365314,.9,.05),cr=new T.MeshStandardMaterial({color:0xff3b00,emissive:0xdc2626,emissiveIntensity:2.2,roughness:.2,flatShading:1});
export function createGolem(){
  const g=new T.Group(),body=new T.Group(),head=new T.Group();
  body.add(D(1.55,st,0,2.55,0,1.2,1.35,1.1),B(1.6,.5,1.4,dk,0,1.55,0),D(.65,cr,0,2.5,.95,.7,.9,.35),B(1.3,.16,.18,cr,0,2.85,1.05,.1,.25),B(1.1,.14,.18,cr,0,2.15,1.02,-.1,-.2),B(.55,.9,.55,ms,-1,3.55,-.25,.2,.35),B(.55,.9,.55,ms,1,3.55,-.25,.2,-.35),B(.32,.95,.32,dk,-.55,4.15,-.35,-.3,.25),B(.32,.95,.32,dk,.55,4.15,-.35,-.3,-.25));
  head.position.set(0,3.85,.6);head.add(B(1.25,.55,1.2,st,0,.25),B(1.35,.22,.4,dk,0,.1,.52,.15),B(.95,.55,.9,dk,0,-.28,.2,-.2),B(.78,.16,.2,cr,0,-.1,.6),B(.26,.12,.14,cr,-.34,.08,.62,0,.18),B(.26,.12,.14,cr,.34,.08,.62,0,-.18));
  [-.32,0,.32].forEach(x=>head.add(B(.14,.28,.12,st,x,-.02,.58)));
  body.add(head);g.add(body);
  const arm=s=>{const p=new T.Group();p.position.set(s*1.55,3.2,.1);p.add(D(.85,st,0,.25,0,1.1,.9,1.1),D(.42,cr,s*.35,.35,.45,.6,.6,.5),B(1.05,1.95,1.15,st,s*.15,-.9,.1,-.14),B(1.25,.9,1.25,dk,s*.2,-2.1,.25),B(.28,.65,.28,st,s*.45,-2.55,.55),B(.28,.65,.28,st,s*-.05,-2.55,.55));return p};
  const leg=(s,z)=>{const p=new T.Group();p.position.set(s*.72,1.35,z);p.add(B(.95,.85,1.05,dk,0,-.32),B(1.08,.52,1.4,st,0,-1.08,.18),B(.9,.1,.14,cr,0,-.72,.52));return p};
  const armL=arm(-1),armR=arm(1),legL=leg(-1,.1),legR=leg(1,-.1);body.add(armL,armR,legL,legR);
  return{g,armL,armR,update:(t,mv=1)=>{const w=mv?Math.sin(t*6.2):0,c=mv?Math.cos(t*6.2):0,br=Math.sin(t*3)*.05;body.position.y=mv?Math.abs(c)*.2:br;body.rotation.z=w*.08;head.rotation.x=-w*.12+br;armL.rotation.x=w*.78;armR.rotation.x=-w*.78;legL.rotation.x=-w*.62;legR.rotation.x=w*.62;cr.emissiveIntensity=1.8+Math.sin(t*7)*.7}}
}