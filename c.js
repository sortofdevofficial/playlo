import{initializeApp}from"https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import{getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged}from"https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import{getFirestore,doc,getDoc,setDoc,runTransaction}from"https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import{mountBonkly}from"/game/Bonkly/game.js";

const c={apiKey:"AIzaSyCy2uNFTRwACRUW-qAxTqa8-oNyBRMsR6Y",authDomain:"playlo0.firebaseapp.com",projectId:"playlo0",storageBucket:"playlo0.firebasestorage.app",messagingSenderId:"672132810366",appId:"1:672132810366:web:b302243cf7312af6d07a2f",measurementId:"G-F7NC64LNBN"};
const a=initializeApp(c),h=getAuth(a),d=getFirestore(a),p=new GoogleAuthProvider();
const $=id=>document.getElementById(id);
const clk=$("clk"),ov=$("ov"),sb=$("sb"),ab=$("ab"),cb=$("cb"),pb=$("pb"),gtb=$("gtb"),lobby=$("lobby"),gd=$("gd"),homeBtn=$("homeBtn"),hu=$("hu"),av=$("av"),at=$("at"),as=$("as"),md=$("md"),inb=$("inb"),oub=$("oub"),uf=$("uf"),ui=$("ui"),ub=$("ub"),st=$("st"),thImg=$("thImg");

let u=null,k=null,mounted=0;

const tick=()=>clk.textContent=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"});
tick();
setTimeout(()=>{tick();setInterval(tick,1e3)},1e3-(Date.now()%1e3));

const setSt=(m,e="")=>{st.textContent=m;st.className=e};
sb.onclick=ab.onclick=()=>ov.classList.add("open");
cb.onclick=()=>ov.classList.remove("open");
ov.onclick=e=>{if(e.target===ov)ov.classList.remove("open")};

const syncRoute=()=>{
  const isBonkly=/^\/bonkly\/?$/i.test(location.pathname);
  lobby.style.display=isBonkly?"none":"flex";
  gd.classList.toggle("open",isBonkly);
  if(isBonkly&&!mounted){
    mounted=1;
    try{mountBonkly(gd)}catch(err){console.error(err);gd.textContent="Bonkly failed to load."}
  }
};
const openBonkly=()=>{if(!/^\/bonkly\/?$/i.test(location.pathname))history.pushState({},"","/Bonkly");syncRoute()};
const goHome=()=>{if(document.pointerLockElement)document.exitPointerLock?.();if(location.pathname!=="/")history.pushState({},"","/");syncRoute()};
pb.onclick=gtb.onclick=openBonkly;
homeBtn.onclick=goHome;
addEventListener("popstate",syncRoute);
syncRoute();

addEventListener("dragover",e=>{if(e.dataTransfer?.types?.includes("Files"))e.preventDefault()});
addEventListener("drop",e=>{
  const file=e.dataTransfer?.files?.[0];
  if(!file||!file.type.startsWith("image/"))return;
  e.preventDefault();
  const reader=new FileReader();
  reader.onload=()=>{
    if(typeof reader.result==="string"&&thImg)thImg.src=reader.result;
  };
  reader.readAsDataURL(file);
});

async function loadAcc(z){
  const mr=doc(d,"um",z.uid),ms=await getDoc(mr);
  if(ms.exists()){
    k=ms.data().i;
    const us=await getDoc(doc(d,"u",String(k)));
    if(us.exists())return us.data();
  }
  const cr=doc(d,"m","c");
  const fn=(z.displayName||"Player").replace(/[^a-zA-Z0-9_]/g,"").slice(0,20)||"Player";
  const r=await runTransaction(d,async x=>{
    const cs=await x.get(cr),n=cs.exists()?cs.data().n:1,docU={u:fn};
    x.set(cr,{n:n+1},{merge:!0});
    x.set(doc(d,"u",String(n)),docU);
    x.set(mr,{i:n});
    return{i:n,...docU};
  });
  k=r.i;
  return r;
}

inb.onclick=async()=>{try{setSt("...");await signInWithPopup(h,p);setSt("ok","ok")}catch(e){setSt(e.message||"err","er")}};
oub.onclick=async()=>{await signOut(h);setSt("out","ok")};
uf.onsubmit=async e=>{
  e.preventDefault();
  if(!u||!k)return;
  const v=ui.value.trim();
  if(!/^[a-zA-Z0-9_]{3,24}$/.test(v))return setSt("3-24 [a-zA-Z0-9_]","er");
  ub.disabled=1;
  try{await setDoc(doc(d,"u",String(k)),{u:v});hu.textContent=v;setSt("saved","ok")}
  catch{setSt("err","er")}
  finally{ub.disabled=0}
};

onAuthStateChanged(h,async z=>{
  u=z;
  if(z){
    inb.style.display="none";oub.style.display="inline-block";ui.disabled=ub.disabled=0;
    at.textContent=z.displayName||"User";as.textContent=z.email||"";
    md.style.display="block";
    md.textContent=`UID: ${z.uid} · Created: ${z.metadata.creationTime||"-"} · Last Sign-In: ${z.metadata.lastSignInTime||"-"}`;
    if(z.photoURL)av.innerHTML=`<img src="${z.photoURL}" alt="" referrerpolicy="no-referrer">`;
    try{const r=await loadAcc(z);ui.value=r.u||"";hu.textContent=r.u||"Player"}
    catch{setSt("rules err","er")}
  }else{
    k=null;inb.style.display="inline-flex";oub.style.display="none";ui.value="";ui.disabled=ub.disabled=1;
    hu.textContent="Guest";at.textContent="Not signed in";as.textContent="Sign in with Google";
    md.style.display="none";md.textContent="";
    av.innerHTML=`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/></svg>`;
  }
});