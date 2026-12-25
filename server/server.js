// Playlu save server for Wispbyte (Node 22.5+, built-in node:sqlite).
// Listens on 0.0.0.0 and process.env.PORT (fallback 9407).
const express = require("express");
const { DatabaseSync } = require("node:sqlite");

const PROJECT = "playlo0"; // Firebase project id (for the sign-in token check)
const app = express();
const db = new DatabaseSync("data.db");
db.exec(`CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, uid TEXT UNIQUE, name TEXT NOT NULL, photo TEXT DEFAULT '',
  ukey TEXT UNIQUE, j INTEGER DEFAULT 0, p INTEGER DEFAULT 0, s INTEGER DEFAULT 0,
  cp INTEGER DEFAULT 0, ck INTEGER DEFAULT 0, cs INTEGER DEFAULT 0
)`);

app.use(express.json());
app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Check a Firebase ID token with Google. Returns the Firebase uid.
const tokens = new Map();
async function uidFrom(req) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  const hit = tokens.get(t);
  if (hit && hit.exp > Date.now()) return hit.uid;
  try {
    const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(t));
    if (!r.ok) return null;
    const j = await r.json();
    const aud = j.aud === PROJECT || j.aud === "672132810366";
    const exp = (Number(j.exp) * 1000) || (Date.now() + Number(j.expires_in || 0) * 1000);
    const uid = j.user_id || j.sub;
    if (!aud || !uid || exp <= Date.now()) return null;
    if (tokens.size > 500) tokens.clear();
    tokens.set(t, { uid, exp });
    return uid;
  } catch {
    return null;
  }
}
async function need(req, res, next) {
  const uid = await uidFrom(req);
  if (!uid) return res.status(401).json({ error: "sign in first" });
  req.uid = uid;
  next();
}

// Sign in: get or create the player for this Firebase uid.
app.post("/api/login", need, (req, res) => {
  const uid = req.uid;
  let row = db.prepare("SELECT * FROM users WHERE uid = ?").get(uid), n = 0;
  if (!row) {
    n = 1;
    const base = String(req.body?.name || "Player").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 18) || "Player";
    let id;
    do { id = Math.floor(Math.random() * 900000000) + 100000000; }
    while (db.prepare("SELECT 1 FROM users WHERE id = ?").get(id));
    let name = base, ukey = base.toLowerCase();
    if (db.prepare("SELECT 1 FROM users WHERE ukey = ?").get(ukey)) {
      name = `${base}_${id}`;
      ukey = name.toLowerCase();
    }
    db.prepare("INSERT INTO users (id, uid, name, photo, ukey, j) VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, uid, name, String(req.body?.photo || ""), ukey, Math.floor(Date.now() / 1000));
    row = { id, name };
  } else if (req.body?.photo && req.body.photo !== row.photo) {
    db.prepare("UPDATE users SET photo = ? WHERE id = ?").run(String(req.body.photo), row.id);
  }
  res.json({ i: row.id, u: row.name, n });
});

// Public profile + stats, same shape the site used in Firestore.
app.get("/api/users/:id", (req, res) => {
  const r = db.prepare("SELECT * FROM users WHERE id = ?").get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: "not found" });
  res.json({
    u: r.name, p: r.photo,
    s: { p: r.p, j: r.j, s: r.s },
    c: { 1: { p: r.cp, k: r.ck, s: r.cs } },
  });
});

// Change username.
app.put("/api/users/:id", need, (req, res) => {
  const id = Number(req.params.id), row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "not found" });
  if (row.uid !== req.uid) return res.status(403).json({ error: "forbidden" });
  const name = String(req.body?.name || "").trim(), ukey = name.toLowerCase();
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) return res.status(400).json({ error: "3-24 [a-zA-Z0-9_]" });
  if (db.prepare("SELECT 1 FROM users WHERE ukey = ? AND id <> ?").get(ukey, id)) {
    return res.status(409).json({ error: "username taken" });
  }
  db.prepare("UPDATE users SET name = ?, ukey = ? WHERE id = ?").run(name, ukey, id);
  res.json({ ok: 1 });
});

// Add playtime, kills and best time. Sends only the difference, not the full save.
app.post("/api/users/:id/save", need, (req, res) => {
  const id = Number(req.params.id), row = db.prepare("SELECT id, uid FROM users WHERE id = ?").get(id);
  if (!row) return res.status(404).json({ error: "not found" });
  if (row.uid !== req.uid) return res.status(403).json({ error: "forbidden" });
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const p = n(req.body?.p), k = n(req.body?.k), s = n(req.body?.s);
  db.prepare("UPDATE users SET p = p + ?, cp = cp + ?, ck = ck + ?, s = MAX(s, ?), cs = MAX(cs, ?) WHERE id = ?")
    .run(p, p, k, s, s, id);
  res.json({ ok: 1 });
});

const port = Number(process.env.PORT) || 9407;
app.listen(port, "0.0.0.0", () => console.log(`Playlu save server on 0.0.0.0:${port}`));
