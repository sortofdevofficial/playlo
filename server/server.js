// Playlu account server for Wispbyte. Node 22.5+, express only.
// Data file: d.json  ->  { u: { <uid>: { e, h, u, i, j, l, n } }, t: { <token>: { i, x } }, v: { <email>: { h, c, x, s, n } } }
// u=users, e=email, h=password hash, u=username, i=picture, j=joined, l=last login, n=logins; t=tokens; v=pending email codes.
const express = require("express");
const { randomBytes, randomInt, scryptSync, timingSafeEqual } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// Also read keys from .env next to this file (KEY=value per line), for hosts with no env panel.
try {
  for (const line of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) {
    const i = line.indexOf("=");
    const k = line.slice(0, i).trim();
    if (i > 0 && !/^#/.test(k) && process.env[k] === undefined) process.env[k] = line.slice(i + 1).trim();
  }
} catch {}

const FILE = path.join(__dirname, "d.json");
let D = { u: {}, t: {}, v: {} };
try {
  const d = JSON.parse(fs.readFileSync(FILE, "utf8"));
  D = { u: d.u || {}, t: d.t || {}, v: d.v || {} };
} catch {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(D));

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "sortofdevofficial@gmail.com").toLowerCase();
const ADMIN_KEY = process.env.ADMIN_KEY || "";
// Email codes go through Brevo (HTTP API, no SMTP). Set BREVO_KEY on Wispbyte; BREVO_FROM = verified sender email.
const BREVO_KEY = process.env.BREVO_KEY || "";
const BREVO_FROM = process.env.BREVO_FROM || ADMIN_EMAIL;
const BREVO_API = process.env.BREVO_API || "https://api.brevo.com/v3/smtp/email";
const app = express();
app.use(express.json({ limit: "300kb" }));
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-admin-key");
  res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const now = () => Math.floor(Date.now() / 1000);
const hash = (pw, salt) => scryptSync(String(pw), salt, 32).toString("hex");
const same = (a, b) => {
  const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};
const newId = () => { let id; do { id = String(Math.floor(1e8 + Math.random() * 9e8)); } while (D.u[id]); return id; };
const byEmail = (e) => Object.keys(D.u).find((id) => D.u[id].e === e) || null;
const pack = (id) => { const r = D.u[id]; return { i: id, u: r.u || "", p: r.i || "", e: r.e, j: r.j, l: r.l, n: r.n || 1, a: r.e === ADMIN_EMAIL ? 1 : 0 }; };
const newToken = (id) => {
  const t = now();
  for (const k of Object.keys(D.t)) if (D.t[k].x <= t) delete D.t[k];
  const k = randomBytes(24).toString("hex");
  D.t[k] = { i: id, x: t + 60 * 86400 };
  return k;
};
const okName = (s) => /^[a-zA-Z0-9_]{3,24}$/.test(s);
const okEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 120;
const okPhoto = (s) => s === "" || s.startsWith("data:image/");

function need(req, res, next) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return res.status(401).json({ error: "sign in first" });
  const s = D.t[t];
  if (!s || s.x <= now() || !D.u[s.i]) {
    if (s) { delete D.t[t]; save(); }
    return res.status(401).json({ error: "session expired" });
  }
  req.id = s.i;
  req.tok = t;
  next();
}

// Send the 6-digit code to the email through Brevo.
async function sendCode(e, code) {
  const r = await fetch(BREVO_API, {
    method: "POST",
    headers: { "api-key": BREVO_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Playlu", email: BREVO_FROM },
      to: [{ email: e }],
      subject: "Playlu code: " + code,
      textContent: `Your Playlu signup code is ${code}. It works for 10 minutes. If you did not sign up, ignore this email.`,
      htmlContent: `<p>Your Playlu signup code is <b style="font-size:20px">${code}</b>.</p><p>It works for 10 minutes. If you did not sign up, ignore this email.</p>`,
    }),
  });
  if (!r.ok) throw new Error("brevo " + r.status + " " + (await r.text()).slice(0, 200));
}

// Sign up step 1: email + password. We send a 6-digit code to that email. No account is made yet.
app.post("/api/signup", async (req, res) => {
  const e = String(req.body?.email || "").trim().toLowerCase(), p = String(req.body?.pass || "");
  console.log("signup try:", e);
  if (!okEmail(e)) return res.status(400).json({ error: "enter a valid email" });
  if (p.length < 6 || p.length > 100) return res.status(400).json({ error: "password must be 6+ characters" });
  if (byEmail(e)) return res.status(409).json({ error: "email already used. sign in instead." });
  if (!BREVO_KEY) return res.status(503).json({ error: "email check is not set up yet (BREVO_KEY)" });
  const t = now();
  for (const k of Object.keys(D.v)) if (D.v[k].x + 3600 < t) delete D.v[k];
  const old = D.v[e];
  if (old && t - old.s < 30) return res.status(429).json({ error: "code sent. wait " + (30 - (t - old.s)) + "s to send again." });
  const code = String(randomInt(100000, 1000000));
  try {
    await sendCode(e, code);
  } catch (err) {
    console.log("mail fail:", err.message);
    return res.status(502).json({ error: "could not send the email. try again later." });
  }
  const salt = randomBytes(16).toString("hex");
  D.v[e] = { h: salt + ":" + hash(p, salt), c: code, x: t + 600, s: t, n: 0 };
  save();
  console.log("signup: code sent to", e);
  res.json({ verify: 1, email: e });
});

// Sign up step 2: correct code makes the account. Username and picture come next.
app.post("/api/verify", (req, res) => {
  const e = String(req.body?.email || "").trim().toLowerCase(), c = String(req.body?.code || "").trim();
  console.log("verify try:", e);
  const v = D.v[e];
  if (!v || v.x < now()) return res.status(400).json({ error: "code expired. sign up again." });
  if (byEmail(e)) { delete D.v[e]; save(); return res.status(409).json({ error: "email already used. sign in instead." }); }
  if (v.c !== c) {
    v.n = (v.n || 0) + 1;
    if (v.n >= 5) { delete D.v[e]; save(); return res.status(400).json({ error: "too many wrong codes. sign up again." }); }
    save();
    return res.status(400).json({ error: "wrong code." });
  }
  const id = newId(), t = now();
  console.log("verify ok:", e, "id", id);
  D.u[id] = { e, h: v.h, u: "", i: "", j: t, l: t, n: 1 };
  delete D.v[e];
  const tk = newToken(id);
  save();
  res.json({ ...pack(id), t: tk });
});

app.post("/api/login", (req, res) => {
  const e = String(req.body?.email || "").trim().toLowerCase(), p = String(req.body?.pass || "");
  const id = byEmail(e), r = id && D.u[id];
  if (!r) return res.status(401).json({ error: "wrong email or password" });
  const [salt, hex] = String(r.h || "").split(":");
  if (!salt || !hex || !same(hash(p, salt), hex)) return res.status(401).json({ error: "wrong email or password" });
  r.l = now();
  r.n = (r.n || 1) + 1;
  const tk = newToken(id);
  save();
  res.json({ ...pack(id), t: tk });
});

app.post("/api/logout", need, (req, res) => {
  delete D.t[req.tok];
  save();
  res.json({ ok: 1 });
});

app.get("/api/me", need, (req, res) => res.json(pack(req.id)));

// Setup check: is the mail key loaded?
app.get("/api/health", (req, res) => res.json({ mail: !!BREVO_KEY, from: BREVO_FROM }));

app.get("/api/users/:id", (req, res) => {
  const r = D.u[String(req.params.id)];
  if (!r) return res.status(404).json({ error: "not found" });
  res.json({ u: r.u || "", p: r.i || "", ll: r.l || 0, j: r.j || 0, n: r.n || 1, s: { p: 0, j: r.j || 0, s: 0 }, c: { "1": { p: 0, k: 0, s: 0 } } });
});

// Save profile settings only: username (required) and picture (optional).
app.put("/api/users/:id", need, (req, res) => {
  const id = String(req.params.id), r = D.u[id];
  if (!r) return res.status(404).json({ error: "not found" });
  if (id !== req.id) return res.status(403).json({ error: "forbidden" });
  let name = r.u || "", photo = r.i || "";
  if (req.body?.name !== undefined) {
    name = String(req.body.name || "").trim();
    if (!okName(name)) return res.status(400).json({ error: "username: 3-24 chars a-z 0-9 _" });
    if (Object.keys(D.u).some((k) => k !== id && (D.u[k].u || "").toLowerCase() === name.toLowerCase()))
      return res.status(409).json({ error: "username taken" });
  }
  if (!name) return res.status(400).json({ error: "username required" });
  if (req.body?.photo !== undefined) {
    photo = String(req.body.photo || "");
    if (photo.length > 80000 || !okPhoto(photo)) return res.status(400).json({ error: "picture must be an image" });
  }
  r.u = name;
  r.i = photo;
  save();
  res.json({ ok: 1, u: name, p: photo });
});

// ---- Admin: the ADMIN_EMAIL account (signed in with its Playlu password) can open /admin and edit data. ----
const adminTok = (req) => {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  const s = t && D.t[t];
  return s && s.x > now() && D.u[s.i] && D.u[s.i].e === ADMIN_EMAIL ? t : "";
};
const isAdmin = (req) => !!(adminTok(req) || (ADMIN_KEY && String(req.headers["x-admin-key"] || "") === ADMIN_KEY));

app.get("/api/admin/users", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "wrong admin key" });
  res.json({ users: Object.keys(D.u).map(pack) });
});

app.put("/api/admin/users/:id", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "wrong admin key" });
  const id = String(req.params.id), r = D.u[id];
  if (!r) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  if (b.del) {
    delete D.u[id];
    for (const k of Object.keys(D.t)) if (D.t[k].i === id) delete D.t[k];
    save();
    return res.json({ ok: 1, deleted: id });
  }
  if (b.u !== undefined) {
    const v = String(b.u || "").trim();
    if (!okName(v)) return res.status(400).json({ error: "username: 3-24 chars a-z 0-9 _" });
    if (Object.keys(D.u).some((k) => k !== id && (D.u[k].u || "").toLowerCase() === v.toLowerCase()))
      return res.status(409).json({ error: "username taken" });
    r.u = v;
  }
  if (b.e !== undefined) {
    const v = String(b.e || "").trim().toLowerCase();
    if (!okEmail(v)) return res.status(400).json({ error: "bad email" });
    const o = byEmail(v);
    if (o && o !== id) return res.status(409).json({ error: "email taken" });
    r.e = v;
  }
  if (b.i !== undefined) {
    const v = String(b.i || "");
    if (v.length > 80000 || !okPhoto(v)) return res.status(400).json({ error: "picture must be an image data URL or empty" });
    r.i = v;
  }
  if (b.pw) {
    if (String(b.pw).length < 6) return res.status(400).json({ error: "password must be 6+ characters" });
    const salt = randomBytes(16).toString("hex");
    r.h = salt + ":" + hash(b.pw, salt);
  }
  save();
  res.json({ ok: 1, ...pack(id) });
});

const ADMIN_PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Playlu Admin</title>
<style>body{font:14px system-ui;background:#111;color:#eee;margin:0;padding:20px}input,button{padding:6px 8px;border-radius:6px;border:1px solid #444;background:#1b1b1b;color:#eee;font:inherit}button{cursor:pointer}table{border-collapse:collapse;width:100%;margin-top:14px}td,th{border-bottom:1px solid #333;padding:6px;text-align:left;vertical-align:middle}img{width:36px;height:36px;border-radius:8px;object-fit:cover}.nu,.ne{width:130px}.np{width:110px}#login input[type=email]{width:230px}#login input[type=password]{width:150px}</style></head><body>
<h2>Playlu Admin</h2>
<div id="login"><input id="em" type="email" placeholder="Admin email"> <input id="pw" type="password" placeholder="Password"> <button onclick="login()">Sign in</button> <span id="st0"></span></div>
<div id="bar" hidden><button onclick="load()">Refresh</button> <button onclick="logout()">Sign out</button> <span id="st"></span></div>
<table id="t"></table>
<script>
var $=function(s){return document.querySelector(s)};
var T=function(){return localStorage.getItem("playlu_adm")||""};
var st=function(m){$("#st").textContent=m};
var api=async function(p,o){o=o||{};o.headers={"Content-Type":"application/json",Authorization:"Bearer "+T()};var r=await fetch(p,o),j=await r.json().catch(function(){return{}});if(!r.ok)throw new Error(j.error||r.status);return j};
var a=function(s){return String(s||"").replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var dt=function(t){return t?new Date(t*1000).toLocaleString():"-"};
var img=function(p){if(!p)return "";var u=p.indexOf("data:")===0||p.indexOf("http")===0?p:"/"+p;return '<img src="'+a(u)+'">'};
async function login(){try{var r=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("#em").value.trim(),pass:$("#pw").value})}).then(function(x){return x.json().then(function(j){if(!x.ok)throw new Error(j.error||x.status);return j})});if(!r.a)throw new Error("this account is not the admin");localStorage.setItem("playlu_adm",r.t);$("#pw").value="";$("#login").hidden=true;$("#bar").hidden=false;load()}catch(e){$("#st0").textContent=e.message}}
function logout(){localStorage.removeItem("playlu_adm");location.reload()}
async function edit(id){var tr=$("#u"+id),b={u:tr.querySelector(".nu").value.trim(),e:tr.querySelector(".ne").value.trim(),i:tr.querySelector(".ni").value.trim()},np=tr.querySelector(".np").value;if(np)b.pw=np;try{await api("/api/admin/users/"+id,{method:"PUT",body:JSON.stringify(b)});st("Saved #"+id);load()}catch(e){st(e.message)}}
async function del(id){if(!confirm("Delete user #"+id+"?"))return;try{await api("/api/admin/users/"+id,{method:"PUT",body:JSON.stringify({del:1})});st("Deleted #"+id);load()}catch(e){st(e.message)}}
async function load(){st("Loading...");try{var d=await api("/api/admin/users"),h='<tr><th>ID</th><th>Picture</th><th>Username</th><th>Email</th><th>Picture URL / data</th><th>New password</th><th>Joined</th><th>Last login</th><th>Logins</th><th></th></tr>';$("#t").innerHTML=h+d.users.map(function(x){return '<tr id="u'+x.i+'"><td>'+x.i+'</td><td>'+img(x.p)+'</td><td><input class="nu" value="'+a(x.u)+'"></td><td><input class="ne" value="'+a(x.e)+'"></td><td><input class="ni" value="'+a(x.p)+'"></td><td><input class="np" type="password" placeholder="keep"></td><td>'+dt(x.j)+'</td><td>'+dt(x.l)+'</td><td>'+(x.n||1)+'</td><td><button onclick="edit(\\''+x.i+'\\')">Save</button> <button onclick="del(\\''+x.i+'\\')">Delete</button></td></tr>'}).join("");st(d.users.length+" users")}catch(e){st(e.message);localStorage.removeItem("playlu_adm")}}
if(T()){$("#login").hidden=true;$("#bar").hidden=false;load()}
</script></body></html>`;
app.get("/admin", (req, res) => res.type("html").send(ADMIN_PAGE));

const port = Number(process.env.PORT) || 9407;
app.listen(port, "0.0.0.0", () => {
  console.log(`Playlu account server on 0.0.0.0:${port}`);
  console.log(`Admin page: /admin  admin email: ${ADMIN_EMAIL}`);
  if (!BREVO_KEY) console.log("BREVO_KEY is not set: signup email codes will not send.");
});
