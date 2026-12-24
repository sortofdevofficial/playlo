export const RARITY_CAP={Common:5,Uncommon:4,Rare:3,Legendary:2,Mythic:1};
export const RARITIES=[
  {n:"Common",c:"#cbd5e1",w:50,m:1},
  {n:"Uncommon",c:"#4ade80",w:26,m:1.35},
  {n:"Rare",c:"#60a5fa",w:14,m:1.8},
  {n:"Legendary",c:"#facc15",w:7,m:2.4},
  {n:"Mythic",c:"#f472b6",w:3,m:3.2}
];

export const rollRarity=()=>{
  let r=Math.random()*100;
  for(const x of RARITIES){r-=x.w;if(r<=0)return x;}
  return RARITIES[0];
};

// Flat level-based upgrades (no percentage multipliers)
const UPGRADE_DEFS=[
  {
    id:"bone",
    name:"Bone",
    bone:1,
    describe:(lv,m)=>lv<=1
      ?`Lv 1: Throw 1 bone (${Math.round(14*m)} DMG)`
      :`Lv ${lv}: +1 Bone, +${Math.round(4*m)} Speed, +${Math.round(6*m)} DMG`,
    apply:(pl,lv,m)=>{
      if(lv===1){pl.bones=Math.max(1,pl.bones);pl.boneDmg=Math.max(14,Math.round(14*m));pl.boneSpd=Math.max(26,Math.round(26*m));}
      else{pl.bones+=1;pl.boneSpd+=Math.round(4*m);pl.boneDmg+=Math.round(6*m);}
    }
  },
  {
    id:"swift_bones",
    name:"Swift Bones",
    bone:1,
    describe:(lv,m)=>`Lv ${lv}: +${Math.round(6*m)} Speed & -${Math.max(1,Math.round(6*m))}ms Cooldown`,
    apply:(pl,_,m)=>{pl.boneSpd+=Math.round(6*m);pl.atkBase=Math.max(.2,pl.atkBase-.06*m);}
  },
  {
    id:"tough_marrow",
    name:"Tough Marrow",
    bone:1,
    describe:(lv,m)=>`Lv ${lv}: +${Math.round(8*m)} DMG & +1 Bounce`,
    apply:(pl,_,m)=>{pl.boneDmg+=Math.round(8*m);pl.bounces+=1;}
  },
  {
    id:"quick_feet",
    name:"Quick Feet",
    bone:0,
    describe:(lv,m)=>`Lv ${lv}: +${(2.2*m).toFixed(1)} Move Speed & +1 Slide Power`,
    apply:(pl,_,m)=>{pl.spd+=2.2*m;pl.slideForce+=1*m;}
  },
  {
    id:"heart_mend",
    name:"Heart Mend",
    bone:0,
    describe:(lv,m)=>`Lv ${lv}: +${Math.round(20*m)} Max HP & +${(2*m).toFixed(1)} Heal/s`,
    apply:(pl,_,m)=>{pl.maxHp+=Math.round(20*m);pl.hp=Math.min(pl.maxHp,pl.hp+Math.round(20*m));pl.regen+=2*m;}
  }
];

export function buildUpgradeCards(pl){
  return[0,1,2].map(()=>{
    const def=UPGRADE_DEFS[(Math.random()*UPGRADE_DEFS.length)|0];
    const rar=rollRarity();
    const cap=RARITY_CAP[rar.n]||3;
    const key=`${rar.n} ${def.name}`;
    const cur=pl.counts[key]||0;
    const nextLv=Math.min(cap,cur+1);
    const synergy=(def.bone&&pl.isCalcium)?1.2:1;
    const effM=rar.m*synergy;
    return{def,rar,key,cur,cap,nextLv,effM,label:def.describe(nextLv,effM)};
  });
}

export function applyUpgradeCard(pl,card){
  const cap=card.cap;
  if(card.cur>=cap){
    pl.boneSpd+=Math.round(5*card.effM);
    pl.boneDmg+=Math.round(4*card.effM);
    return;
  }
  card.def.apply(pl,card.nextLv,card.effM);
  pl.counts[card.key]=card.cur+1;
}