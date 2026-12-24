export const RARITIES=[{n:"Common",c:"#cbd5e1",w:48,m:1},{n:"Uncommon",c:"#4ade80",w:26,m:1.3},{n:"Rare",c:"#60a5fa",w:15,m:1.65},{n:"Epic",c:"#c084fc",w:8,m:2.1},{n:"Mythic",c:"#f472b6",w:3,m:2.6}];
export const rollRarity=()=>{let r=Math.random()*100;for(const x of RARITIES)if((r-=x.w)<=0)return x;return RARITIES[0]};
const rd=Math.round,fx=n=>n.toFixed(1);
export const UPGRADES=[
  {id:"bone",name:"Bone",b:1,d:m=>`+${m>2?2:1} Bone · +${rd(5*m)} DMG`,a:(p,m)=>{p.bones+=m>2?2:1;p.dmg+=rd(5*m)}},
  {id:"pspd",name:"Projectile Speed",b:1,d:m=>`+${rd(7*m)} Proj Speed`,a:(p,m)=>p.pSpd+=rd(7*m)},
  {id:"dmg",name:"Damage",b:1,d:m=>`+${rd(7*m)} Damage`,a:(p,m)=>p.dmg+=rd(7*m)},
  {id:"spd",name:"Speed",d:m=>`+${fx(1.8*m)} Move Speed`,a:(p,m)=>p.spd+=1.8*m},
  {id:"aspd",name:"Attack Speed",b:1,d:m=>`+${rd(14*m)}% Attack Speed`,a:(p,m)=>p.atk/=1+.14*m},
  {id:"size",name:"Size",b:1,d:m=>`+${rd(18*m)}% Bone Size`,a:(p,m)=>p.pSz=+(p.pSz+.18*m).toFixed(2)},
  {id:"crit",name:"Crit",b:1,d:m=>`+${rd(7*m)}% Crit · +${rd(15*m)}% Mult`,a:(p,m)=>{p.crit=Math.min(.95,p.crit+.07*m);p.critM+=.15*m}},
  {id:"bounce",name:"Bounce",b:1,d:m=>`+${m>1.8?2:1} Bounce`,a:(p,m)=>p.bounces+=m>1.8?2:1},
  {id:"kb",name:"Knockback",b:1,d:m=>`+${rd(3*m)} Knockback`,a:(p,m)=>p.kb+=rd(3*m)},
  {id:"hp",name:"Max HP",d:m=>`+${rd(22*m)} Max HP`,a:(p,m)=>{const v=rd(22*m);p.maxHp+=v;p.hp=Math.min(p.maxHp,p.hp+v)}},
  {id:"regen",name:"Regen",d:m=>`+${fx(1.8*m)} HP/s`,a:(p,m)=>p.regen+=1.8*m},
  {id:"armor",name:"Armor",d:m=>`+${rd(4*m)} Armor`,a:(p,m)=>p.armor+=rd(4*m)},
  {id:"mag",name:"Magnet",d:m=>`+${fx(3*m)} Pickup Range`,a:(p,m)=>p.mag+=3*m},
  {id:"xp",name:"XP Gain",d:m=>`+${rd(15*m)}% XP`,a:(p,m)=>p.xpM+=.15*m},
  {id:"gold",name:"Gold",d:m=>`+${rd(20*m)}% Gold`,a:(p,m)=>p.goldM+=.2*m}
];
export const buildUpgradeCards=p=>{const pool=[...UPGRADES];return[0,1,2].map(()=>{const def=pool.splice((Math.random()*pool.length)|0,1)[0],rar=rollRarity(),m=rar.m*(def.b&&p.isCalcium?1.2:1);return{def,rar,m,lv:(p.counts[def.id]||0)+1,label:def.d(m)}})};
export const applyUpgradeCard=(p,c)=>{c.def.a(p,c.m);p.counts[c.def.id]=(p.counts[c.def.id]||0)+1};