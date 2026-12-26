// Playlu 3D visuals:
// - a slow rotating point cloud behind the page (#fx)
// - pointer tilt on cards and the home art
// - the interactive user network in the Users tab: profile icons only (#net)
// Click a profile icon in the network to open that player's profile card.
(function () {
  var API = "https://data.wisp.uno";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tx = 0, ty = 0, mx = 0, my = 0, cur = null, lastX = 0, lastY = 0;
  var tip = null;

  function tipShow(x, y, text) {
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "fxtip";
      document.body.appendChild(tip);
    }
    tip.textContent = text;
    tip.style.transform = "translate(" + (x + 14) + "px," + (y - 12) + "px)";
    tip.style.opacity = "1";
  }
  function tipHide() { if (tip) tip.style.opacity = "0"; }
  function avSrc(p) {
    if (!p) return "/favicon.png";
    return /^(data:|https?:)/.test(p) ? p : API + p;
  }

  /* ---------- background point cloud ---------- */
  var c = document.getElementById("fx");
  if (c) {
    var x = c.getContext("2d"), W = 0, H = 0, DPR = 1, pts = [];
    var size = function () {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = c.width = Math.floor(innerWidth * DPR);
      H = c.height = Math.floor(innerHeight * DPR);
      c.style.width = innerWidth + "px";
      c.style.height = innerHeight + "px";
    };
    // Few, large, well-spaced dots on a sphere.
    var make = function () {
      pts = [];
      var n = innerWidth < 700 ? 22 : 38, i;
      for (i = 0; i < n; i++) {
        var y0 = 1 - (i + 0.5) / n * 2;
        var r0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
        var a0 = i * 2.399963 + Math.random() * 0.5;
        var rr = 0.85 + Math.random() * 0.35;
        pts.push({ x: Math.cos(a0) * r0 * rr, y: y0 * rr, z: Math.sin(a0) * r0 * rr, r: 1.5 + Math.random() * 1.7 });
      }
    };
    var proj = [];
    var t = 0;
    var draw = function () {
      requestAnimationFrame(draw);
      if (document.hidden || document.body.classList.contains("play")) return;
      t += reduce ? 0 : 0.0016;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      var cy = Math.cos(t + mx * 0.9), sy = Math.sin(t + mx * 0.9);
      var cp = Math.cos(my * 0.7), sp = Math.sin(my * 0.7);
      var f = Math.min(W, H) * 0.9, dist = 2.8, i;
      x.clearRect(0, 0, W, H);
      proj.length = 0;
      for (i = 0; i < pts.length; i++) {
        var p = pts[i];
        var x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        var y1 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
        var k = f / (dist + z2);
        var px = W / 2 + x1 * k, py = H / 2 + y1 * k;
        var d = Math.max(0, Math.min(1, (1.6 - z2) / 3.2));
        proj.push({ x: px, y: py, d: d });
      }
      // faint links between a few near dots
      x.lineWidth = DPR * 0.5;
      for (i = 0; i < proj.length; i++) {
        var a = proj[i];
        for (var j = i + 1; j < Math.min(proj.length, i + 3); j++) {
          var b = proj[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy, lim = Math.min(W, H) * 0.24;
          if (d2 < lim * lim) {
            x.strokeStyle = "rgba(90,174,255," + (0.09 * (a.d + b.d)).toFixed(3) + ")";
            x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke();
          }
        }
      }
      // glowing dots
      for (i = 0; i < proj.length; i++) {
        var o = proj[i], rad = pts[i].r * DPR * (0.55 + o.d);
        var g = x.createRadialGradient(o.x, o.y, 0, o.x, o.y, rad * 4.5);
        g.addColorStop(0, "rgba(200,230,255," + (0.9 * o.d).toFixed(3) + ")");
        g.addColorStop(0.35, "rgba(90,174,255," + (0.4 * o.d).toFixed(3) + ")");
        g.addColorStop(1, "rgba(90,174,255,0)");
        x.fillStyle = g;
        x.beginPath(); x.arc(o.x, o.y, rad * 4.5, 0, Math.PI * 2); x.fill();
      }
    };
    size(); make(); draw();
    addEventListener("resize", function () { size(); make(); });
  }

  /* ---------- interactive user network (Users tab) ---------- */
  var net = document.getElementById("net"), nc = document.getElementById("netc"), host = document.getElementById("netav");
  var netUsers = [], netNodes = [], netPts = [], nw = 0, nh = 0, ndpr = 1, nt = 0;
  var netCtx = nc ? nc.getContext("2d") : null, netBuilt = false;

  function sizeNet() {
    if (!net || !nc) return;
    var r = net.getBoundingClientRect();
    nw = Math.max(1, r.width); nh = Math.max(1, r.height);
    ndpr = Math.min(window.devicePixelRatio || 1, 2);
    nc.width = Math.floor(nw * ndpr); nc.height = Math.floor(nh * ndpr);
  }
  function buildNet() {
    if (!net || !nc) return;
    sizeNet();
    var count = Math.round(Math.max(24, Math.min(58, netUsers.length * 4 + 18)));
    if (nw < 620) count = Math.min(count, 34);
    netPts = [];
    var i;
    for (i = 0; i < count; i++) {
      var y0 = 1 - (i + 0.5) / count * 2;
      var r0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
      var a0 = i * 2.399963 + 0.7;
      netPts.push({ x: Math.cos(a0) * r0, y: y0, z: Math.sin(a0) * r0, r: 1.2 + Math.random() * 1.3 });
    }
    // Spread each profile icon over an evenly spaced dot.
    var used = {}, m = netNodes.length;
    netNodes.forEach(function (n, k) {
      var idx = Math.min(netPts.length - 1, Math.floor((k + 0.5) * netPts.length / Math.max(1, m)));
      var guard = 0;
      while (used[idx] && guard++ < netPts.length) idx = (idx + 1) % netPts.length;
      used[idx] = 1;
      n.idx = idx;
    });
    netBuilt = true;
  }
  function setUsers(us) {
    netUsers = (us || []).slice(0, 60);
    var cnt = document.getElementById("userCount");
    if (cnt) cnt.innerHTML = "Users signed up: <b>" + netUsers.length + "</b>";
    if (!net || !host) return;
    host.innerHTML = "";
    netNodes = netUsers.map(function (u) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "netu";
      el.setAttribute("aria-label", "Open profile of " + (u.u || "player " + u.i));
      var im = document.createElement("img");
      im.alt = "";
      im.draggable = false;
      im.src = avSrc(u.p);
      el.appendChild(im);
      el.onclick = function () {
        window.dispatchEvent(new CustomEvent("fxuser", { detail: u.i }));
      };
      el.onpointerenter = function (e) { tipShow(e.clientX, e.clientY, (u.u || "Player #" + u.i) + " - view profile"); };
      el.onpointermove = function (e) { tipShow(e.clientX, e.clientY, (u.u || "Player #" + u.i) + " - view profile"); };
      el.onpointerleave = tipHide;
      host.appendChild(el);
      return { u: u, el: el, idx: 0 };
    });
    var none = document.getElementById("netNone");
    if (none) none.hidden = netUsers.length > 0;
    buildNet();
  }
  function refresh() {
    fetch(API + "/api/users").then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.users) setUsers(d.users); })
      .catch(function () {});
  }
  window.playluNet = { refresh: refresh, setUsers: setUsers };

  function drawNet() {
    requestAnimationFrame(drawNet);
    if (!net || !nc || !netCtx) return;
    if (document.hidden || !document.body.classList.contains("users-mode")) return;
    var rect = net.getBoundingClientRect();
    if (rect.width < 2) return;
    if (!netBuilt || Math.abs(rect.width - nw) > 1 || Math.abs(rect.height - nh) > 1) buildNet();
    nt += reduce ? 0 : 0.0022;
    var cx = netCtx, i, j, q;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, nc.width, nc.height);
    cx.setTransform(ndpr, 0, 0, ndpr, 0, 0);
    var cy = Math.cos(nt + mx * 0.9), sy = Math.sin(nt + mx * 0.9);
    var cp = Math.cos(my * 0.7), sp = Math.sin(my * 0.7);
    var f = Math.min(nw, nh) * 0.62, dist = 3.0, proj = [];
    for (i = 0; i < netPts.length; i++) {
      var p = netPts[i];
      var x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
      var y1 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
      var kk = f / (dist + z2);
      var d = Math.max(0, Math.min(1, (1.6 - z2) / 3.2));
      proj.push({ x: nw / 2 + x1 * kk, y: nh / 2 + y1 * kk, d: d });
    }
    // soft links between dots
    var lim = Math.min(nw, nh) * 0.26;
    cx.lineWidth = 0.7;
    for (i = 0; i < proj.length; i++) {
      var pa = proj[i];
      for (j = i + 1; j < Math.min(proj.length, i + 4); j++) {
        var pb = proj[j], dx = pa.x - pb.x, dy = pa.y - pb.y, d2 = dx * dx + dy * dy;
        if (d2 < lim * lim) {
          cx.strokeStyle = "rgba(90,174,255," + (0.11 * (pa.d + pb.d)).toFixed(3) + ")";
          cx.beginPath(); cx.moveTo(pa.x, pa.y); cx.lineTo(pb.x, pb.y); cx.stroke();
        }
      }
    }
    // stronger links between profile icons (the network)
    var alim = Math.min(nw, nh) * 0.42;
    for (i = 0; i < netNodes.length; i++) {
      var na = netNodes[i], qa = proj[na.idx];
      if (!qa) continue;
      for (q = i + 1; q < netNodes.length; q++) {
        var nb = netNodes[q], qb = proj[nb.idx];
        if (!qb) continue;
        var ax = qa.x - qb.x, ay = qa.y - qb.y, ad = ax * ax + ay * ay;
        if (ad < alim * alim) {
          var al = (0.32 * (qa.d + qb.d)).toFixed(3);
          var lg = cx.createLinearGradient(qa.x, qa.y, qb.x, qb.y);
          lg.addColorStop(0, "rgba(150,205,255," + al + ")");
          lg.addColorStop(1, "rgba(90,174,255," + al + ")");
          cx.strokeStyle = lg;
          cx.lineWidth = 1.1;
          cx.beginPath(); cx.moveTo(qa.x, qa.y); cx.lineTo(qb.x, qb.y); cx.stroke();
        }
      }
    }
    // glowing dots
    for (i = 0; i < proj.length; i++) {
      var o = proj[i], rad = netPts[i].r * (0.55 + o.d);
      var g = cx.createRadialGradient(o.x, o.y, 0, o.x, o.y, rad * 4.5);
      g.addColorStop(0, "rgba(210,235,255," + (0.9 * o.d).toFixed(3) + ")");
      g.addColorStop(0.35, "rgba(90,174,255," + (0.4 * o.d).toFixed(3) + ")");
      g.addColorStop(1, "rgba(90,174,255,0)");
      cx.fillStyle = g;
      cx.beginPath(); cx.arc(o.x, o.y, rad * 4.5, 0, Math.PI * 2); cx.fill();
    }
    // icon rings with a slow pulse
    for (i = 0; i < netNodes.length; i++) {
      var nd = netNodes[i], po = proj[nd.idx];
      if (!po) continue;
      var ring = 25 * (0.55 + 0.55 * po.d);
      cx.strokeStyle = "rgba(150,205,255," + (0.2 + 0.55 * po.d).toFixed(3) + ")";
      cx.lineWidth = 1.6;
      cx.beginPath(); cx.arc(po.x, po.y, ring, 0, Math.PI * 2); cx.stroke();
      var pulse = ((nt * 3 + i * 0.37) % 1);
      cx.strokeStyle = "rgba(150,205,255," + (0.35 * (1 - pulse) * po.d).toFixed(3) + ")";
      cx.lineWidth = 1.2;
      cx.beginPath(); cx.arc(po.x, po.y, ring + pulse * 12, 0, Math.PI * 2); cx.stroke();
    }
    // profile icons sit on their dots
    for (i = 0; i < netNodes.length; i++) {
      var n2 = netNodes[i], at = proj[n2.idx];
      if (!at) { n2.el.style.display = "none"; continue; }
      n2.el.style.display = "";
      var sc = 0.6 + 0.52 * at.d;
      n2.el.style.transform = "translate(-50%,-50%) translate(" + at.x.toFixed(1) + "px," + at.y.toFixed(1) + "px) scale(" + sc.toFixed(3) + ")";
      n2.el.style.opacity = (0.35 + 0.65 * at.d).toFixed(2);
      n2.el.style.zIndex = String(Math.round(at.d * 100));
    }
  }
  if (net) {
    refresh();
    drawNet();
  }

  // Pointer tilt on cards, tiles, and the home art.
  var TILT = ".pcard,.tile.sel,.ucard,.panel,.dc,.stx,.card";
  var reset = function (el) {
    if (!el) return;
    el.style.transform = "";
  };
  addEventListener("pointermove", function (e) {
    lastX = e.clientX; lastY = e.clientY;
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
    var art = document.querySelector("#pvHome .art");
    if (art && !reduce) art.style.transform = "scale(1.07) translate(" + (-tx * 16).toFixed(1) + "px," + (-ty * 10).toFixed(1) + "px)";
    var el = e.target && e.target.closest ? e.target.closest(TILT) : null;
    if (cur && cur !== el) reset(cur);
    cur = el;
    if (!el || reduce) return;
    var r = el.getBoundingClientRect();
    var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = "perspective(900px) rotateX(" + (-py * 9).toFixed(2) + "deg) rotateY(" + (px * 11).toFixed(2) + "deg) translateZ(8px)";
  });
  addEventListener("pointerleave", function () { reset(cur); cur = null; });
})();
