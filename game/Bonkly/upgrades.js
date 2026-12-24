export const RARITIES=[{n:"Common",c:"#cbd5e1",w:52,m:1},{n:"Uncommon",c:"#4ade80",w:26,m:1.3},{n:"Rare",c:"#60a5fa",w:14,m:1.65},{n:"Epic",c:"#c084fc",w:6,m:2.1},{n:"Mythic",c:"#f472b6",w:2,m:2.6}];
export const rollRarity=()=>{let r=Math.random()*100;for(const x of RARITIES)if((r-=x.w)<=0)return x;return RARITIES[0]};
const rd=Math.round,fx=n=>n.toFixed(1),fx2=n=>n.toFixed(2);
export const UPGRADES=[
  {id:"bone",name:"Bone",b:1,d:(p,m)=>{const n=m>2?2:1,dg=rd(5*m);return`Bones ${p.bones}→${p.bones+n} · Damage ${p.dmg}→${p.dmg+dg}`},a:(p,m)=>{p.bones+=m>2?2:1;p.dmg+=rd(5*m)}},
  {id:"pspd",name:"Projectile Speed",b:1,d:(p,m)=>{const v=rd(6*m);return`Proj Speed ${p.pSpd}→${p.pSpd+v}`},a:(p,m)=>p.pSpd+=rd(6*m)},
  {id:"dmg",name:"Damage",b:1,d:(p,m)=>{const v=rd(6*m);return`Damage ${p.dmg}→${p.dmg+v}`},a:(p,m)=>p.dmg+=rd(6*m)},
  {id:"spd",name:"Speed",d:(p,m)=>{const v=1.6*m;return`Move Speed ${fx(p.spd)}→${fx(p.spd+v)}`},a:(p,m)=>p.spd+=1.6*m},
  {id:"aspd",name:"Attack Speed",b:1,d:(p,m)=>{const n=Math.max(.14,p.atk/(1+.13*m));return`Cooldown ${fx2(p.atk)}s→${fx2(n)}s`},a:(p,m)=>p.atk=Math.max(.14,p.atk/(1+.13*m))},
  {id:"size",name:"Size",b:1,d:(p,m)=>{const n=+(p.pSz+.16*m).toFixed(2);return`Bone Size ${p.pSz}x→${n}x`},a:(p,m)=>p.pSz=+(p.pSz+.16*m).toFixed(2)},
  {id:"crit",name:"Crit",b:1,d:(p,m)=>{const c=Math.min(.95,p.crit+.06*m);return`Crit ${rd(p.crit*100)}%→${rd(c*100)}% · Mult ${fx2(p.critM)}x→${fx2(p.critM+.15*m)}x`},a:(p,m)=>{p.crit=Math.min(.95,p.crit+.06*m);p.critM+=.15*m}},
  {id:"bounce",name:"Bounce",b:1,d:(p,m)=>{const n=m>1.8?2:1;return`Bounces ${p.bounces}→${p.bounces+n}`},a:(p,m)=>p.bounces+=m>1.8?2:1},
  {id:"kb",name:"Knockback",b:1,d:(p,m)=>{const v=rd(2.5*m);return`Knockback ${p.kb}→${p.kb+v}`},a:(p,m)=>p.kb+=rd(2.5*m)},
  {id:"hp",name:"Max HP",d:(p,m)=>{const v=rd(20*m);return`Max HP ${p.maxHp}→${p.maxHp+v} (+${v} heal)`},a:(p,m)=>{const v=rd(20*m);p.maxHp+=v;p.hp=Math.min(p.maxHp,p.hp+v)}},
  {id:"regen",name:"Regen",d:(p,m)=>{const v=1.2*m;return`Heal ${fx(p.regen)}/s→${fx(p.regen+v)}/s`},a:(p,m)=>p.regen+=1.2*m},
  {id:"armor",name:"Armor",d:(p,m)=>{const v=rd(4*m);return`Armor ${p.armor}→${p.armor+v}`},a:(p,m)=>p.armor+=rd(4*m)},
  {id:"mag",name:"Magnet",d:(p,m)=>{const v=2.5*m;return`Pickup Range ${fx(p.mag)}→${fx(p.mag+v)}`},a:(p,m)=>p.mag+=2.5*m},
  {id:"xp",name:"XP Gain",d:(p,m)=>`XP Mult ${rd(p.xpM*100)}%→${rd((p.xpM+.14*m)*100)}%`,a:(p,m)=>p.xpM+=.14*m},
  {id:"dash",name:"Dash",d:(p,m)=>{const n=Math.max(.55,p.dashMax/(1+.15*m));return`Dash CD ${fx2(p.dashMax)}s→${fx2(n)}s`},a:(p,m)=>p.dashMax=Math.max(.55,p.dashMax/(1+.15*m))}
];
export const buildUpgradeCards=p=>{const pool=[...UPGRADES];return[0,1,2].map(()=>{const def=pool.splice((Math.random()*pool.length)|0,1)[0],rar=rollRarity(),m=rar.m*(def.b&&p.isCalcium?1.2:1);return{def,rar,m,lv:(p.counts[def.id]||0)+1,label:def.d(p,m)}})};
export const applyUpgradeCard=(p,c)=>{c.def.a(p,c.m);p.counts[c.def.id]=(p.counts[c.def.id]||0)+1};