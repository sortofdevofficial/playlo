// Playlu account + save server for Wispbyte (Node 22.5+, built-in node:sqlite).
// Email + password accounts. Listens on 0.0.0.0 and process.env.PORT (fallback 9407).
const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");

const app = express();
const db = new DatabaseSync("data.db");
db.exec(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, uid TEXT, name TEXT NOT NULL, photo TEXT DEFAULT '',
  ukey TEXT UNIQUE, j INTEGER DEFAULT 0, p INTEGER DEFAULT 0, s INTEGER DEFAULT 0,
  cp INTEGER DEFAULT 0, ck INTEGER DEFAULT 0, cs INTEGER DEFAULT 0
)`);
// Add the account columns to old databases too.
const cols = new Set(db.prepare("PRAGMA table_info(users)").all().map((c) => c.name));
for (const [c, d] of [["email", "TEXT"], ["phash", "TEXT"], ["ll", "INTEGER DEFAULT 0"], ["lc", "INTEGER DEFAULT 0"]]) {
  if (!cols.has(c)) db.exec(`ALTER TABLE users ADD COLUMN ${c} ${d}`);
}
db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)");
db.exec("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, id INTEGER NOT NULL, exp INTEGER NOT NULL)");

app.use(express.json({ limit: "300kb" }));
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const now = () => Math.floor(Date.now() / 1000);
const clean = (s) => String(s || "").replace(/[^a-zA-Z0-9_]/g, "");
const hash = (pw, salt) => scryptSync(String(pw), salt, 32).toString("hex");
const same = (a, b) => {
  const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};
const newToken = (id) => {
  const t = randomBytes(24).toString("hex");
  db.prepare("INSERT INTO sessions (token, id, exp) VALUES (?, ?, ?)").run(t, id, now() + 60 * 86400);
  return t;
};
const pack = (r) => ({ i: r.id, u: r.name, p: r.photo, email: r.email, j: r.j, ll: r.ll, lc: r.lc });

// Check the login token (Authorization: Bearer <token>). Sets req.id.
function need(req, res, next) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return res.status(401).json({ error: "sign in first" });
  const s = db.prepare("SELECT * FROM sessions WHERE token = ?").get(t);
  if (!s || s.exp <= now()) {
    if (s) db.prepare("DELETE FROM sessions WHERE token = ?").run(t);
    return res.status(401).json({ error: "session expired" });
  }
  req.id = s.id;
  next();
}

// Sign up: email + password + username + profile icon.
app.post("/api/signup", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase(), pass = String(req.body?.pass || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return res.status(400).json({ error: "enter a valid email" });
  if (pass.length < 6 || pass.length > 100) return res.status(400).json({ error: "password must be 6+ characters" });
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return res.status(409).json({ error: "email already used. sign in instead." });
  let id;
  do { id = Math.floor(Math.random() * 900000000) + 100000000; } while (db.prepare("SELECT 1 FROM users WHERE id = ?").get(id));
  let name = String(req.body?.name || "").trim();
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) {
    name = clean(email.split("@")[0]);
    if (name.length < 3) name = "Player";
  }
  let ukey = name.toLowerCase();
  if (db.prepare("SELECT 1 FROM users WHERE ukey = ?").get(ukey)) {
    name = `${name.slice(0, 16)}_${id}`;
    ukey = name.toLowerCase();
  }
  const photo = String(req.body?.photo || "👾").slice(0, 80000), salt = randomBytes(16).toString("hex"), t = now();
  db.prepare("INSERT INTO users (id, name, photo, ukey, j, email, phash, ll, lc) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)")
    .run(id, name, photo, ukey, t, email, salt + ":" + hash(pass, salt), t);
  res.json({ ...pack({ id, name, photo, email, j: t, ll: t, lc: 1 }), t: newToken(id) });
});

// Sign in with email + password. Saves last login time and login count.
app.post("/api/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase(), pass = String(req.body?.pass || "");
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!row || !row.phash) return res.status(401).json({ error: "wrong email or password" });
  const [salt, hex] = row.phash.split(":");
  if (!same(hash(pass, salt), hex)) return res.status(401).json({ error: "wrong email or password" });
  const t = now();
  db.prepare("UPDATE users SET ll = ?, lc = lc + 1 WHERE id = ?").run(t, row.id);
  db.prepare("DELETE FROM sessions WHERE exp <= ?").run(t);
  res.json({ ...pack({ ...row, ll: t, lc: (row.lc || 0) + 1 }), t: newToken(row.id) });
});

app.post("/api/logout", need, (req, res) => {
  const h = req.headers.authorization || "";
  db.prepare("DELETE FROM sessions WHERE token = ?").run(h.slice(7));
  res.json({ ok: 1 });
});

// Own account details.
app.get("/api/me", need, (req, res) => {
  const r = db.prepare("SELECT * FROM users WHERE id = ?").get(req.id);
  if (!r) return res.status(404).json({ error: "not found" });
  res.json(pack(r));
});

// Public profile + stats (same shape the site always used).
app.get("/api/users/:id", (req, res) => {
  const r = db.prepare("SELECT * FROM users WHERE id = ?").get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: "not found" });
  res.json({
    u: r.name, p: r.photo, j: r.j, ll: r.ll, lc: r.lc,
    s: { p: r.p, j: r.j, s: r.s },
    c: { 1: { p: r.cp, k: r.ck, s: r.cs } },
  });
});

// Change username and/or profile icon.
app.put("/api/users/:id", need, (req, res) => {
  const id = Number(req.params.id), row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "not found" });
  if (row.id !== req.id) return res.status(403).json({ error: "forbidden" });
  let name = row.name, ukey = row.ukey;
  if (req.body?.name !== undefined) {
    name = String(req.body.name || "").trim();
    ukey = name.toLowerCase();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) return res.status(400).json({ error: "3-24 [a-zA-Z0-9_]" });
    if (db.prepare("SELECT 1 FROM users WHERE ukey = ? AND id <> ?").get(ukey, id)) return res.status(409).json({ error: "username taken" });
  }
  const photo = req.body?.photo !== undefined ? String(req.body.photo || "").slice(0, 80000) : row.photo;
  db.prepare("UPDATE users SET name = ?, ukey = ?, photo = ? WHERE id = ?").run(name, ukey, photo, id);
  res.json({ ok: 1, u: name, p: photo });
});

// Add playtime, kills and best time. Only the change is sent, not the full save.
app.post("/api/users/:id/save", need, (req, res) => {
  const id = Number(req.params.id), row = db.prepare("SELECT id FROM users WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "not found" });
  if (row.id !== req.id) return res.status(403).json({ error: "forbidden" });
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const p = n(req.body?.p), k = n(req.body?.k), s = n(req.body?.s);
  db.prepare("UPDATE users SET p = p + ?, cp = cp + ?, ck = ck + ?, s = MAX(s, ?), cs = MAX(cs, ?) WHERE id = ?")
    .run(p, p, k, s, s, id);
  res.json({ ok: 1 });
});

const port = Number(process.env.PORT) || 9407;
app.listen(port, "0.0.0.0", () => console.log(`Playlu save server on 0.0.0.0:${port}`));
