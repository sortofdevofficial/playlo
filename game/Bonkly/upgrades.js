export const RARITIES=[
  {n:"Common",c:"#cbd5e1",w:52,m:1},
  {n:"Uncommon",c:"#4ade80",w:26,m:1.3},
  {n:"Rare",c:"#60a5fa",w:15,m:1.7},
  {n:"Mythic",c:"#f472b6",w:7,m:2.2}
];

export const rollRarity=()=>{
  let r=Math.random()*100;
  for(const x of RARITIES){r-=x.w;if(r<=0)return x;}
  return RARITIES[0];
};

const UPGRADES=[
  {
    id:"bone",
    name:"Bone",
    bone:1,
    describe:(lv,m)=>lv<=1
      ?`Lv 1 · 1 Bone · ${Math.round(14*m)} DMG`
      :`Lv ${lv} · +1 Bone · +${Math.round(4*m)} Spd · +${Math.round(6*m)} DMG`,
    apply:(pl,lv,m)=>{
      if(lv===1){pl.bones=Math.max(1,pl.bones);pl.boneDmg=Math.max(14,Math.round(14*m));pl.projSpd=Math.max(26,Math.round(26*m));}
      else{pl.bones+=1;pl.projSpd+=Math.round(4*m);pl.boneDmg+=Math.round(6*m);}
    }
  },
  {
    id:"proj_speed",
    name:"Projectile Speed",
    bone:1,
    describe:(lv,m)=>`Lv ${lv} · +${Math.round(7*m)} All Projectile Speed`,
    apply:(pl,_,m)=>{pl.projSpd+=Math.round(7*m);}
  },
  {
    id:"quick_feet",
    name:"Quick Feet",
    bone:0,
    describe:(lv,m)=>`Lv ${lv} · +${(2*m).toFixed(1)} Move Speed`,
    apply:(pl,_,m)=>{pl.spd+=2*m;}
  },
  {
    id:"heart_mend",
    name:"Heart Mend",
    bone:0,
    describe:(lv,m)=>`Lv ${lv} · +${Math.round(20*m)} Max HP · +${(2*m).toFixed(1)} Heal/s`,
    apply:(pl,_,m)=>{pl.maxHp+=Math.round(20*m);pl.hp=Math.min(pl.maxHp,pl.hp+Math.round(20*m));pl.regen+=2*m;}
  }
];

export function buildUpgradeCards(pl){
  return[0,1,2].map(()=>{
    const def=UPGRADES[(Math.random()*UPGRADES.length)|0];
    const rar=rollRarity();
    const key=`${rar.n} ${def.name}`;
    const nextLv=(pl.counts[key]||0)+1;
    const synergy=(def.bone&&pl.isCalcium)?1.2:1;
    const effM=rar.m*synergy;
    return{def,rar,key,nextLv,effM,label:def.describe(nextLv,effM)};
  });
}

export function applyUpgradeCard(pl,card){
  card.def.apply(pl,card.nextLv,card.effM);
  pl.counts[card.key]=(pl.counts[card.key]||0)+1;
}