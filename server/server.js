// Playlu account server for Wispbyte. Node 22.5+ (node:sqlite), express only.
// Data: playlu.db (SQLite) + images/ folder for profile pictures.
// Short names:
//   users(i=id, u=username, e=email, h=password hash, p=picture path, j=first time at Playlu, l=last login at Playlu)
//   games(i=game id, n=game name) -> game 1 = Bonkly
//   save(u=user id, g=game id, p=playtime, k=kills, s=best time, f=first time at game, l=last time at game)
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
  CREATE TABLE IF NOT EXISTS games (
    i INTEGER PRIMARY KEY,
    n TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS save (
    u INTEGER NOT NULL,
    g INTEGER NOT NULL,
    p INTEGER NOT NULL DEFAULT 0,
    k INTEGER NOT NULL DEFAULT 0,
    s INTEGER NOT NULL DEFAULT 0,
    f INTEGER NOT NULL DEFAULT 0,
    l INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (u, g)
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
  const m = s.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const buf = Buffer.from(m[2], "base64");
  if (!buf.length || buf.length > 200000) return null;
  const ext = m[1] === "jpeg" ? "jpg" : m[1];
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

// One-time moves into the new short tables.
(function migrate() {
  const t = now();
  // A) Previous SQLite file (long column names: users.email, tokens, pending).
  const cols = qa("PRAGMA table_info(users)").map((c) => c.name);
  if (cols.length && cols.includes("email") && !cols.includes("e")) {
    const ou = qa("SELECT * FROM users ORDER BY id");
    const hasT = qa("PRAGMA table_info(tokens)").length > 0;
    const hasP = qa("PRAGMA table_info(pending)").length > 0;
    const op = hasP ? qa("SELECT * FROM pending") : [];
    db.exec("DROP TABLE users;" + (hasT ? " DROP TABLE tokens;" : "") + (hasP ? " DROP TABLE pending;" : ""));
    db.exec(SCHEMA);
    db.exec("BEGIN");
    try {
      for (const r of ou) {
        const info = run("INSERT INTO users(i, u, e, h, p) VALUES(?,?,?,?,?)", r.id, r.username || "", encE(r.email), r.hash, saveImg(r.id, r.picture || "", "") || "");
        const id = Number(info.lastInsertRowid);
        if (r.joined) run("INSERT INTO dev(id, d, t) VALUES(?,?,?)", id, "first login", r.joined);
        if (r.last_login && r.last_login > (r.joined || 0)) run("INSERT INTO dev(id, d, t) VALUES(?,?,?)", id, "last login", r.last_login);
      }
      for (const v of op) {
        if (v.expires > t) run("INSERT INTO pending(e, h, c, x, s, n) VALUES(?,?,?,?,?,?)", encE(v.email), v.hash, String(v.code), v.expires, v.sent || t, v.tries || 0);
      }
      db.exec("COMMIT");
      console.log(`moved old playlu.db to short tables: ${ou.length} users`);
    } catch (e) { db.exec("ROLLBACK"); console.log("playlu.db move failed:", e.message); }
  } else {
    db.exec(SCHEMA);
  }
  // Short schema from before: remove token columns k, x from dev. Tokens stay only on devices now.
  if (qa("PRAGMA table_info(dev)").some((c) => c.name === "k")) {
    db.exec("BEGIN");
    try {
      db.exec("ALTER TABLE dev RENAME TO dev_old");
      db.exec("CREATE TABLE dev (i INTEGER PRIMARY KEY AUTOINCREMENT, id INTEGER NOT NULL, d TEXT NOT NULL DEFAULT '', t INTEGER NOT NULL)");
      db.exec("INSERT INTO dev(i, id, d, t) SELECT i, id, d, t FROM dev_old ORDER BY i");
      db.exec("DROP TABLE dev_old");
      db.exec("COMMIT");
      console.log("removed tokens from dev table (tokens now stay on the device)");
    } catch (e) { db.exec("ROLLBACK"); console.log("dev table move failed:", e.message); }
  }
  // Older dev table had no ip column: add it (old rows keep an empty IP).
  if (!qa("PRAGMA table_info(dev)").some((c) => c.name === "ip")) {
    db.exec("ALTER TABLE dev ADD COLUMN ip TEXT NOT NULL DEFAULT ''");
  }
  db.exec("CREATE INDEX IF NOT EXISTS dev_id ON dev(id)");
  db.exec("CREATE INDEX IF NOT EXISTS dev_ip ON dev(ip, id)");
  // Tokens and the server secret are not used now: remove the old secret file once.
  const OLD_SECRET = path.join(__dirname, "secret.txt");
  if (fs.existsSync(OLD_SECRET)) { try { fs.unlinkSync(OLD_SECRET); console.log("removed old secret.txt (no tokens now)"); } catch {} }
  // B) Very old d.json: copy it once, then remove it. Accounts stay only in playlu.db.
  const OLD_JSON = path.join(__dirname, "d.json");
  if (!fs.existsSync(OLD_JSON)) return;
  if (q1("SELECT COUNT(*) AS c FROM users").c > 0) {
    try { fs.unlinkSync(OLD_JSON); console.log("removed old d.json: accounts are already in playlu.db"); } catch {}
    return;
  }
  let d;
  try { d = JSON.parse(fs.readFileSync(OLD_JSON, "utf8")); } catch (e) { console.log("could not read old d.json:", e.message); return; }
  const map = {}, old = Object.entries(d.u || {}).sort((a, b) => (a[1].j || 0) - (b[1].j || 0));
  let nt = 0, np = 0;
  db.exec("BEGIN");
  try {
    for (const [oid, r] of old) {
      const info = run("INSERT INTO users(u, e, h, p) VALUES(?,?,?,?)", r.u || "", encE(r.e), r.h, "");
      const id = Number(info.lastInsertRowid);
      map[oid] = id;
      if (r.i) { const p = saveImg(id, r.i, ""); if (p) run("UPDATE users SET p = ? WHERE i = ?", p, id); }
      if (r.j) run("INSERT INTO dev(id, d, t) VALUES(?,?,?)", id, "first login", r.j);
      if (r.l && r.l > (r.j || 0)) run("INSERT INTO dev(id, d, t) VALUES(?,?,?)", id, "last login", r.l);
    }
    for (const [, s] of Object.entries(d.t || {})) {
      if (s.x > t && map[s.i]) { run("INSERT INTO dev(id, d, t) VALUES(?,?,?)", map[s.i], "signed in", Math.max(0, s.x - 60 * 86400)); nt++; }
    }
    for (const [e, v] of Object.entries(d.v || {})) {
      if (v.x > t && v.c) { run("INSERT OR REPLACE INTO pending(e, h, c, x, s, n) VALUES(?,?,?,?,?,?)", encE(e), v.h, String(v.c), v.x, v.s || t, v.n || 0); np++; }
    }
    db.exec("COMMIT");
  } catch (e) { db.exec("ROLLBACK"); console.log("d.json move failed, d.json is kept:", e.message); return; }
  console.log(`moved d.json -> playlu.db: ${old.length} users (ids 1..${old.length}), ${nt} sessions, ${np} pending codes`);
  try { fs.unlinkSync(OLD_JSON); console.log("removed old d.json"); } catch {}
})();

// Table shapes for this version. Old rows are not moved; delete playlu.db for a clean start.
if (qa("PRAGMA table_info(save)").some((c) => c.name === "i")) db.exec("DROP TABLE save");
db.exec(SCHEMA);
for (const c of ["j", "l"]) {
  if (!qa("PRAGMA table_info(users)").some((x) => x.name === c)) db.exec(`ALTER TABLE users ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`);
}
run("INSERT OR IGNORE INTO games(i, n) VALUES(1, 'Bonkly')");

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

// Games list: id + name. Bonkly is game 1.
app.get("/api/games", (req, res) => res.json({ games: qa("SELECT i, n FROM games ORDER BY i") }));

// Saves of one user, keyed by game id: { "1": { n, p, k, s, f, l } }
const gameSaves = (id) => {
  const out = {};
  for (const x of qa("SELECT s.g, g.n, s.p, s.k, s.s, s.f, s.l FROM save s JOIN games g ON g.i = s.g WHERE s.u = ? ORDER BY s.g", id)) {
    out[x.g] = { n: x.n, p: x.p, k: x.k, s: x.s, f: x.f, l: x.l };
  }
  return out;
};

app.get("/api/users/:id", (req, res) => {
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  res.json({ i: r.i, u: r.u || "", p: r.p || "", j: r.j || 0, l: r.l || 0, g: gameSaves(r.i) });
});

// Save game data: add playtime and kills, keep the best time, set first/last play time.
app.post("/api/users/:id/save", need, (req, res) => {
  const r = userById(req.params.id);
  if (!r) return res.status(404).json({ error: "not found" });
  if (r.i !== req.id) return res.status(403).json({ error: "forbidden" });
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const g = n(req.body?.g) || 1, t = now();
  if (!q1("SELECT i FROM games WHERE i = ?", g)) return res.status(400).json({ error: "unknown game" });
  run(`INSERT INTO save(u, g, p, k, s, f, l) VALUES(?,?,?,?,?,?,?)
       ON CONFLICT(u, g) DO UPDATE SET p = p + excluded.p, k = k + excluded.k, s = MAX(s, excluded.s), l = excluded.l`,
    r.i, g, n(req.body?.p), n(req.body?.k), n(req.body?.s), t, t);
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
    if (np === null) return res.status(400).json({ error: "picture must be an image up to 200 KB" });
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
    run("DELETE FROM save WHERE u = ?", r.i);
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
    if (np === null) return res.status(400).json({ error: "picture must be an image data URL, /images path, or empty" });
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
