// Playlu account server for Wispbyte. Node 22.5+ (node:sqlite), express only.
// Data: playlu.db (SQLite) + images/ folder for profile pictures.
// Short names:
//   users(i=id, u=username, e=email, h=password hash, p=picture path, j=first time at Playlu, l=last login at Playlu)
//   games: fixed in code, game 1 = Bonkly (GAMES), character 1 = Calcium (CHARS)
//   game1(u=user id, p=total Bonkly playtime, s=best time, j=first time in Bonkly, l=last time in Bonkly,
//         k1=kills with character 1 (Calcium), p1=playtime with character 1)
//   dev(i=row, id=user id, d=device, ip=ip address, t=time)  -> device history
//   pending(e=email, h=password hash, c=code, x=expires, s=sent, n=tries)
// Gmail addresses are saved without "@gmail.com" and get it back in code when read.
// There are no login tokens and no server secret. A device is known by its IP address:
// if this IP is saved in dev for a user, the page loads that user.
const express = require("express");
const { randomBytes, randomInt, scryptSync, timingSafeEqual } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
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

const DB_FILE = path.join(__dirname, "playlu.db");
const IMG_DIR = path.join(__dirname, "images");
fs.mkdirSync(IMG_DIR, { recursive: true });
const db = new DatabaseSync(DB_FILE);
const GAMES = { 1: "Bonkly" };
const CHARS = { 1: "Calcium" };
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    i INTEGER PRIMARY KEY AUTOINCREMENT,
    u TEXT NOT NULL DEFAULT '',
    e TEXT NOT NULL UNIQUE,
    h TEXT NOT NULL,
    p TEXT NOT NULL DEFAULT '',
    j INTEGER NOT NULL DEFAULT 0,
    l INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS dev (
    i INTEGER PRIMARY KEY AUTOINCREMENT,
    id INTEGER NOT NULL,
    d TEXT NOT NULL DEFAULT '',
    ip TEXT NOT NULL DEFAULT '',
    t INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pending (
    e TEXT PRIMARY KEY,
    h TEXT NOT NULL,
    c TEXT NOT NULL,
    x INTEGER NOT NULL,
    s INTEGER NOT NULL,
    n INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS game1 (
    u INTEGER PRIMARY KEY,
    p INTEGER NOT NULL DEFAULT 0,
    s INTEGER NOT NULL DEFAULT 0,
    j INTEGER NOT NULL DEFAULT 0,
    l INTEGER NOT NULL DEFAULT 0,
    k1 INTEGER NOT NULL DEFAULT 0,
    p1 INTEGER NOT NULL DEFAULT 0
  );
`;
const q1 = (sql, ...p) => db.prepare(sql).get(...p);
const qa = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "sortofdevofficial@gmail.com").toLowerCase();
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const BREVO_KEY = process.env.BREVO_KEY || "";
const BREVO_FROM = process.env.BREVO_FROM || ADMIN_EMAIL;
const BREVO_API = process.env.BREVO_API || "https://api.brevo.com/v3/smtp/email";
const app = express();
app.set("trust proxy", true);
app.use(express.json({ limit: "300kb" }));
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type, x-uid, x-admin-key");
  res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use("/images", express.static(IMG_DIR, { maxAge: "30d" }));

const now = () => Math.floor(Date.now() / 1000);
const hash = (pw, salt) => scryptSync(String(pw), salt, 32).toString("hex");
const same = (a, b) => {
  const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};
// Email is saved short: "name" for gmail, full address for other domains.
const encE = (e) => { e = String(e || "").trim().toLowerCase(); return e.endsWith("@gmail.com") ? e.slice(0, -10) : e; };
const decE = (e) => (String(e || "").includes("@") ? String(e) : String(e) + "@gmail.com");
const okEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 120;
const okName = (s) => /^[a-zA-Z0-9_]{3,24}$/.test(s);
const userById = (id) => { const n = Number(id); return Number.isInteger(n) && n > 0 ? q1("SELECT * FROM users WHERE i = ?", n) : undefined; };
const userByEmail = (e) => q1("SELECT * FROM users WHERE e = ?", encE(e));
const nameTaken = (name, id) => !!q1("SELECT i FROM users WHERE lower(u) = lower(?) AND i != ?", name, id);
const isAdminEmail = (e) => e === encE(ADMIN_EMAIL);

// Picture files live in images/. p in the users row is "/images/<file>".
const rmImg = (p) => { if (p && p.startsWith("/images/")) { try { fs.unlinkSync(path.join(IMG_DIR, path.basename(p))); } catch {} } };
const saveImg = (uid, s, oldP) => {
  s = String(s ?? "");
  if (s === "") { rmImg(oldP); return ""; }
  if (s.startsWith("/images/")) return s;
  // Only real JPG, PNG and WebP images. GIF, video and other files are refused.
  const m = s.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const buf = Buffer.from(m[2], "base64");
  if (!buf.length || buf.length > 200000) return null;
  const ext = m[1] === "jpeg" ? "jpg" : m[1];
  const real = ext === "png"
    ? buf.length > 8 && buf[0] === 0x89 && buf.toString("latin1", 1, 4) === "PNG"
    : ext === "jpg"
      ? buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
      : buf.length > 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP";
  if (!real) return null;
  rmImg(oldP);
  const name = randomBytes(12).toString("hex") + "." + ext;
  fs.writeFileSync(path.join(IMG_DIR, name), buf);
  return "/images/" + name;
};

// Device name from the browser (User-Agent), for the login history.
const devName = (ua = "") => {
  const b = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const o = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "Unknown";
  return b + " on " + o;
};
// First time at Playlu (j) and last login at Playlu (l) are saved on the user row.
// pack returns the previous login time (pl) so the page can say "you logged in after X".
const pack = (r, prev) => ({ i: r.i, u: r.u || "", p: r.p || "", e: decE(r.e), j: r.j || 0, l: r.l || 0, pl: prev || 0, a: isAdminEmail(r.e) ? 1 : 0 });
const touch = (r, t) => {
  const prev = r.l || 0;
  run("UPDATE users SET j = CASE WHEN j = 0 THEN ? ELSE j END, l = ? WHERE i = ?", t, t, r.i);
  return prev;
};
// Device IP from the request (works behind the Wispbyte proxy).
const clientIp = (req) => {
  const raw = String(req.ip || req.socket?.remoteAddress || "");
  return raw.replace(/^::ffff:/, "").split(",")[0].trim();
};
// Find the user saved for this IP. With uid, only that user is checked (two users can share one IP).
const devUser = (req, uid) => {
  const ip = clientIp(req);
  if (!ip) return undefined;
  if (uid !== undefined && uid !== null && uid !== "") {
    const id = Number(uid);
    if (!Number.isInteger(id) || id < 1) return undefined;
    const d = q1("SELECT i FROM dev WHERE id = ? AND ip = ? ORDER BY t DESC, i DESC LIMIT 1", id, ip);
    return d ? userById(id) : undefined;
  }
  const d = q1("SELECT id FROM dev WHERE ip = ? ORDER BY t DESC, i DESC LIMIT 1", ip);
  return d ? userById(d.id) : undefined;
};
// A login adds one history row with the device name and the IP.
const newDev = (uid, req, extra = {}) => {
  run("INSERT INTO dev(id, d, ip, t) VALUES(?,?,?,?)", uid, extra.d || devName(req.headers["user-agent"] || ""), clientIp(req), extra.t || now());
};

db.exec(SCHEMA);

function need(req, res, next) {
  const r = devUser(req, req.headers["x-uid"]);
  if (!r) return res.status(401).json({ error: "sign in first" });
  req.id = r.i;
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
  const e = encE(req.body?.email || ""), p = String(req.body?.pass || "");
  console.log("signup try:", decE(e));
  if (!okEmail(decE(e))) return res.status(400).json({ error: "enter a valid email" });
  if (p.length < 6 || p.length > 100) return res.status(400).json({ error: "password must be 6+ characters" });
  if (userByEmail(e)) return res.status(409).json({ error: "email already used. sign in instead." });
  if (!BREVO_KEY) return res.status(503).json({ error: "email check is not set up yet (BREVO_KEY)" });
  const t = now();
  run("DELETE FROM pending WHERE x + 3600 < ?", t);
  const old = q1("SELECT * FROM pending WHERE e = ?", e);
  if (old && t - old.s < 30) return res.status(429).json({ error: "code sent. wait " + (30 - (t - old.s)) + "s to send again." });
  const code = String(randomInt(100000, 1000000));
  try {
    await sendCode(decE(e), code);
  } catch (err) {
    console.log("mail fail:", err.message);
    return res.status(502).json({ error: "could not send the email. try again later." });
  }
  const salt = randomBytes(16).toString("hex");
  run(`INSERT INTO pending(e, h, c, x, s, n) VALUES(?,?,?,?,?,0)
       ON CONFLICT(e) DO UPDATE SET h = excluded.h, c = excluded.c, x = excluded.x, s = excluded.s, n = 0`,
    e, salt + ":" + hash(p, salt), code, t + 600, t);
  console.log("signup: code sent to", decE(e));
  res.json({ verify: 1, email: decE(e) });
});

// Sign up step 2: correct code makes the account. Username and picture come next.
app.post("/api/verify", (req, res) => {
  const e = encE(req.body?.email || ""), c = String(req.body?.code || "").trim();
  console.log("verify try:", decE(e));
  const v = q1("SELECT * FROM pending WHERE e = ?", e), t = now();
  if (!v || v.x < t) return res.status(400).json({ error: "code expired. sign up again." });
  if (userByEmail(e)) { run("DELETE FROM pending WHERE e = ?", e); return res.status(409).json({ error: "email already used. sign in instead." }); }
  if (v.c !== c) {
    if ((v.n || 0) + 1 >= 5) {
      run("DELETE FROM pending WHERE e = ?", e);
      return res.status(400).json({ error: "too many wrong codes. sign up again." });
    }
    run("UPDATE pending SET n = n + 1 WHERE e = ?", e);
    return res.status(400).json({ error: "wrong code." });
  }
  const info = run("INSERT INTO users(u, e, h, p, j, l) VALUES(?,?,?,?,?,?)", "", e, v.h, "", t, t);
  const id = Number(info.lastInsertRowid);
  run("DELETE FROM pending WHERE e = ?", e);
  newDev(id, req, { t });
  console.log("verify ok:", decE(e), "id", id);
  res.json(pack(userById(id), 0));
});

app.post("/api/login", (req, res) => {
  const e = encE(req.body?.email || ""), p = String(req.body?.pass || "");
  const r = userByEmail(e);
  if (!r) return res.status(401).json({ error: "wrong email or password" });
  const [salt, hex] = String(r.h || "").split(":");
  if (!salt || !hex || !same(hash(p, salt), hex)) return res.status(401).json({ error: "wrong email or password" });
  const t = now(), prev = touch(r, t);
  newDev(r.i, req, { t });
  res.json(pack(userById(r.i), prev));
});

// Sign out: remove this IP from this user's device rows so the next load does not sign in again.
app.post("/api/logout", (req, res) => {
  const ip = clientIp(req), id = Number(req.headers["x-uid"] || req.body?.id) || 0;
  if (ip) {
    if (id > 0) run("DELETE FROM dev WHERE id = ? AND ip = ?", id, ip);
    else run("DELETE FROM dev WHERE ip = ?", ip);
  }
  res.json({ ok: 1 });
});

// Page load: if this IP is saved for a user, sign the device in. Also saves the load time.
app.post("/api/device", (req, res) => {
  const ip = clientIp(req), t = now();
  if (!ip) return res.json(null);
  const want = Number(req.body?.id) || 0;
  const d = want > 0
    ? q1("SELECT i, id, t FROM dev WHERE id = ? AND ip = ? ORDER BY t DESC, i DESC LIMIT 1", want, ip)
    : q1("SELECT i, id, t FROM dev WHERE ip = ? ORDER BY t DESC, i DESC LIMIT 1", ip);
  const r = d && userById(d.id);
  if (!r) return res.json(null);
  const prev = r.l || 0;
  if (t - prev > 60) touch(r, t);
  if (t - (d.t || 0) > 60) run("INSERT INTO dev(id, d, ip, t) VALUES(?,?,?,?)", r.i, devName(req.headers["user-agent"] || ""), ip, t);
  res.json(pack(userById(r.i), prev));
});

app.get("/api/me", need, (req, res) => res.json(pack(userById(req.id))));

// Setup check: is the mail key loaded?
app.get("/api/health", (req, res) => res.json({ mail: !!BREVO_KEY, from: BREVO_FROM }));

// All users for the Users tab: id, username, picture, joined and last seen.
app.get("/api/users", (req, res) => {
  res.json({ users: qa("SELECT i, u, p, j, l FROM users ORDER BY i").map((r) => ({ i: r.i, u: r.u || "", p: r.p || "", j: r.j || 0, l: r.l || 0 })) });
});

// Games list: id + name from GAMES.
app.get("/api/games", (req, res) => res.json({ games: Object.entries(GAMES).map(([i, n]) => ({ i: Number(i), n })) }));

// Leaderboards for Bonkly (game 1): top 10 by playtime (p), best time (s) and Calcium kills (k1).
// Each row: i=user id, u=username, img=picture path, v=value. Only players with a value above 0.
app.get("/api/leaderboard", (req, res) => {
  const top = (col) => qa(`SELECT g.u AS i, g.${col} AS v, u.u AS n, u.p AS img FROM game1 g JOIN users u ON u.i = g.u WHERE g.${col} > 0 ORDER BY g.${col} DESC, g.u ASC LIMIT 10`)
    .map((r) => ({ i: r.i, u: r.n || "", img: r.img || "", v: r.v }));
  res.json({ g: { "1": { n: GAMES[1], p: top("p"), s: top("s"), k: top("k1") } } });
});

// Saves of one user, keyed by game id: { "1": { n, p, s, j, l, c: { "1": { n, k, p } } } }
const gameSaves = (id) => {
  const out = {}, x = q1("SELECT * FROM game1 WHERE u = ?", id);
  if (!x) return out;
  const c = {};
  for (const id of Object.keys(CHARS)) if (x["k" + id] || x["p" + id]) c[id] = { n: CHARS[id], k: x["k" + id] || 0, p: x["p" + id] || 0 };
  out["1"] = { n: GAMES[1], p: x.p, s: x.s, j: x.j, l: x.l, c };
  return out;
};

app.get("/api/users/:id", (req, res) => {
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  res.json({ i: r.i, u: r.u || "", p: r.p || "", j: r.j || 0, l: r.l || 0, g: gameSaves(r.i) });
});

// Save Bonkly (game 1) data into game1: add playtime and kills, keep the best time,
// set first time in the game (j) once and last time (l) every time.
// c is the character id (1 = Calcium): its kills go to k1 and its playtime to p1.
app.post("/api/users/:id/save", need, (req, res) => {
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  if (r.i !== req.id) return res.status(403).json({ error: "forbidden" });
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const c = n(req.body?.c) || 1, t = now(), kc = "k" + c, pc = "p" + c;
  if (!CHARS[c]) return res.status(400).json({ error: "unknown character" });
  const p = n(req.body?.p), k = n(req.body?.k), s = n(req.body?.s);
  run(`INSERT INTO game1(u, p, s, j, l, ${kc}, ${pc}) VALUES(?,?,?,?,?,?,?)
       ON CONFLICT(u) DO UPDATE SET p = game1.p + excluded.p, s = MAX(game1.s, excluded.s),
       l = excluded.l, ${kc} = game1.${kc} + excluded.${kc}, ${pc} = game1.${pc} + excluded.${pc}`,
    r.i, p, s, t, t, k, p);
  res.json({ ok: 1 });
});

// Save profile settings only: username (required) and picture (optional).
app.put("/api/users/:id", need, (req, res) => {
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  if (r.i !== req.id) return res.status(403).json({ error: "forbidden" });
  let name = r.u || "", photo = r.p || "";
  if (req.body?.name !== undefined) {
    name = String(req.body.name || "").trim();
    if (!okName(name)) return res.status(400).json({ error: "username: 3-24 chars a-z 0-9 _" });
    if (nameTaken(name, r.i)) return res.status(409).json({ error: "username taken" });
  }
  if (!name) return res.status(400).json({ error: "username required" });
  if (req.body?.photo !== undefined) {
    const np = saveImg(r.i, req.body.photo, r.p);
    if (np === null) return res.status(400).json({ error: "picture must be a JPG, PNG or WebP image up to 200 KB" });
    photo = np;
  }
  run("UPDATE users SET u = ?, p = ? WHERE i = ?", name, photo, r.i);
  res.json({ ok: 1, u: name, p: photo });
});

// ---- Admin: the ADMIN_EMAIL account (signed in with its Playlu password) can open /admin and edit data. ----
const isAdmin = (req) => {
  if (ADMIN_KEY && String(req.headers["x-admin-key"] || "") === ADMIN_KEY) return true;
  const r = devUser(req, req.headers["x-uid"]);
  return !!(r && isAdminEmail(r.e));
};

app.get("/api/admin/users", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "wrong admin key" });
  res.json({ users: qa("SELECT * FROM users ORDER BY i").map((r) => ({ ...pack(r), dv: qa("SELECT d, ip, t FROM dev WHERE id = ? ORDER BY t DESC", r.i) })) });
});

app.put("/api/admin/users/:id", (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "wrong admin key" });
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  const b = req.body || {};
  if (b.del) {
    rmImg(r.p);
    run("DELETE FROM dev WHERE id = ?", r.i);
    run("DELETE FROM game1 WHERE u = ?", r.i);
    run("DELETE FROM users WHERE i = ?", r.i);
    return res.json({ ok: 1, deleted: r.i });
  }
  let name = r.u || "", email = r.e, photo = r.p || "", h = r.h;
  if (b.u !== undefined) {
    name = String(b.u || "").trim();
    if (!okName(name)) return res.status(400).json({ error: "username: 3-24 chars a-z 0-9 _" });
    if (nameTaken(name, r.i)) return res.status(409).json({ error: "username taken" });
  }
  if (b.e !== undefined) {
    const full = String(b.e || "").trim().toLowerCase();
    if (!okEmail(full)) return res.status(400).json({ error: "bad email" });
    email = encE(full);
    const o = userByEmail(email);
    if (o && o.i !== r.i) return res.status(409).json({ error: "email taken" });
  }
  if (b.i !== undefined) {
    const np = saveImg(r.i, b.i, r.p);
    if (np === null) return res.status(400).json({ error: "picture must be a JPG, PNG or WebP image, /images path, or empty" });
    photo = np;
  }
  if (b.pw) {
    if (String(b.pw).length < 6) return res.status(400).json({ error: "password must be 6+ characters" });
    const salt = randomBytes(16).toString("hex");
    h = salt + ":" + hash(b.pw, salt);
  }
  run("UPDATE users SET u = ?, e = ?, p = ?, h = ? WHERE i = ?", name, email, photo, h, r.i);
  res.json({ ok: 1, ...pack(userById(r.i)) });
});

const ADMIN_PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Playlu Admin</title>
<style>body{font:14px system-ui;background:#111;color:#eee;margin:0;padding:20px}input,button{padding:6px 8px;border-radius:6px;border:1px solid #444;background:#1b1b1b;color:#eee;font:inherit}button{cursor:pointer}table{border-collapse:collapse;width:100%;margin-top:14px}td,th{border-bottom:1px solid #333;padding:6px;text-align:left;vertical-align:middle}img{width:36px;height:36px;border-radius:8px;object-fit:cover}.nu,.ne{width:130px}.np{width:110px}.dv{max-width:230px;font-size:12px;color:#bbb}.dv div{margin:2px 0}.dv .on{color:#4ade80}#login input[type=email]{width:230px}#login input[type=password]{width:150px}</style></head><body>
<h2>Playlu Admin</h2>
<div id="bar" hidden><button onclick="load()">Refresh</button> <button onclick="logout()">Sign out</button> <span id="st"></span></div>
<table id="t"></table>
<script>
var $=function(s){return document.querySelector(s)};
var T="__UID__";
var st=function(m){$("#st").textContent=m};
var api=async function(p,o){o=o||{};o.headers={"Content-Type":"application/json","x-uid":T()};var r=await fetch(p,o),j=await r.json().catch(function(){return{}});if(!r.ok)throw new Error(j.error||r.status);return j};
var a=function(s){return String(s||"").replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
var dt=function(t){return t?new Date(t*1000).toLocaleString():"-"};
var img=function(p){if(!p)return "";var u=p.indexOf("data:")===0||p.indexOf("http")===0?p:"/"+p.replace(/^\\//,"");return '<img src="'+a(u)+'">'};
var devs=function(dv){return dv&&dv.length?'<div class="dv">'+dv.map(function(x){return '<div>'+a(dt(x.t))+' - '+a(x.d||"unknown")+(x.ip?' - '+a(x.ip):'')+'</div>'}).join("")+'</div>':"-"};
function logout(){fetch("/api/logout",{method:"POST",headers:{"Content-Type":"application/json","x-uid":T()}}).catch(function(){}).then(function(){location.reload()})}
async function edit(id){var tr=$("#u"+id),b={u:tr.querySelector(".nu").value.trim(),e:tr.querySelector(".ne").value.trim(),i:tr.querySelector(".ni").value.trim()},np=tr.querySelector(".np").value;if(np)b.pw=np;try{await api("/api/admin/users/"+id,{method:"PUT",body:JSON.stringify(b)});st("Saved #"+id);load()}catch(e){st(e.message)}}
async function del(id){if(!confirm("Delete user #"+id+"?"))return;try{await api("/api/admin/users/"+id,{method:"PUT",body:JSON.stringify({del:1})});st("Deleted #"+id);load()}catch(e){st(e.message)}}
async function load(){st("Loading...");try{var d=await api("/api/admin/users"),h='<tr><th>ID</th><th>Picture</th><th>Username</th><th>Email</th><th>Picture URL / data</th><th>New password</th><th>Devices (IP and load history)</th><th></th></tr>';$("#t").innerHTML=h+d.users.map(function(x){return '<tr id="u'+x.i+'"><td>'+x.i+'</td><td>'+img(x.p)+'</td><td><input class="nu" value="'+a(x.u)+'"></td><td><input class="ne" value="'+a(x.e)+'"></td><td><input class="ni" value="'+a(x.p)+'"></td><td><input class="np" type="password" placeholder="keep"></td><td>'+devs(x.dv)+'</td><td><button onclick="edit(\\''+x.i+'\\')">Save</button> <button onclick="del(\\''+x.i+'\\')">Delete</button></td></tr>'}).join("");st(d.users.length+" users")}catch(e){st(e.message)}}
$("#bar").hidden=false;load();
</script></body></html>`;
app.get("/admin", (req, res) => {
  const r = devUser(req, req.headers["x-uid"]);
  if (!r || !isAdminEmail(r.e)) return res.status(404).type("text").send("not found");
  res.type("html").send(ADMIN_PAGE.replace("__UID__", String(r.i)));
});

const port = Number(process.env.PORT) || 9407;
app.listen(port, "0.0.0.0", () => {
  console.log(`Playlu account server on 0.0.0.0:${port}`);
  console.log(`Admin page: /admin  admin email: ${ADMIN_EMAIL}`);
  if (!BREVO_KEY) console.log("BREVO_KEY is not set: signup email codes will not send.");
});
