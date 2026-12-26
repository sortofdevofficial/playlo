// Playlu 3D visuals: a slow rotating 3D point cloud (canvas) behind the page.
// Some dots carry a user's profile icon (1-3 dots per user, picked at random).
// Click an icon to open that user's profile card. Pointer tilt on cards too.
(function () {
  var API = "https://data.wisp.uno";
  var c = document.getElementById("fx");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tx = 0, ty = 0, mx = 0, my = 0, cur = null, raf = 0;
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

  if (c) {
    var x = c.getContext("2d"), W = 0, H = 0, DPR = 1, pts = [];
    var avs = [], avDots = {};
    var host = document.createElement("div");
    host.id = "fxav";
    document.body.appendChild(host);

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
        var y0 = 1 - (i + 0.5) / n * 2;           // even spread (Fibonacci sphere)
        var r0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
        var a0 = i * 2.399963 + Math.random() * 0.5;
        var rr = 0.85 + Math.random() * 0.35;
        pts.push({ x: Math.cos(a0) * r0 * rr, y: y0 * rr, z: Math.sin(a0) * r0 * rr, r: 1.5 + Math.random() * 1.7 });
      }
      placeAvatars();
    };

    var avSrc = function (p) {
      if (!p) return "/favicon.png";
      return /^(data:|https?:)/.test(p) ? p : API + p;
    };
    var placeAvatars = function () {
      if (!avs.length) return;
      avDots = {};
      var free = pts.map(function (_, i) { return i; });
      avs.forEach(function (a) {
        var n = users2dots(a), k;
        a.dots = [];
        for (k = 0; k < n && free.length; k++) {
          var j = Math.floor(Math.random() * free.length);
          var di = free.splice(j, 1)[0];
          a.dots.push(di);
          avDots[di] = 1;
        }
      });
    };
    var users2dots = function () {
      var many = avs.length <= 2;
      return (many ? 2 : 1) + (Math.random() < (many ? 0.4 : 0.25) ? 1 : 0);
    };
    var addUsers = function (us) {
      us = (us || []).slice(0, 14);
      avs.forEach(function (a) { a.el.remove(); });
      avs = us.map(function (u) {
        var el = document.createElement("button");
        el.type = "button";
        el.className = "fxu";
        el.setAttribute("aria-label", "Open profile of " + (u.u || "player " + u.i));
        var im = document.createElement("img");
        im.alt = "";
        im.loading = "lazy";
        im.src = avSrc(u.p);
        el.appendChild(im);
        el.onclick = function () {
          window.dispatchEvent(new CustomEvent("fxuser", { detail: u.i }));
        };
        el.onpointerenter = function () { tipShow(lastX, lastY, (u.u || "Player #" + u.i) + " - view profile"); };
        el.onpointermove = function (e) { tipShow(e.clientX, e.clientY, (u.u || "Player #" + u.i) + " - view profile"); };
        el.onpointerleave = tipHide;
        host.appendChild(el);
        return { id: u.i, el: el };
      });
      placeAvatars();
    };
    fetch(API + "/api/users").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (d && d.users) addUsers(d.users);
    }).catch(function () {});

    var proj = [];
    var t = 0;
    var draw = function () {
      raf = requestAnimationFrame(draw);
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
        if (avDots[i]) {
          x.strokeStyle = "rgba(150,205,255," + (0.55 * o.d).toFixed(3) + ")";
          x.lineWidth = DPR * 1.4;
          x.beginPath(); x.arc(o.x, o.y, rad * 2.4, 0, Math.PI * 2); x.stroke();
        }
      }
      // profile icons sit on their dots
      for (i = 0; i < avs.length; i++) {
        var av = avs[i], at = av.dots && av.dots.length ? proj[av.dots[0]] : null;
        if (!at) { av.el.style.display = "none"; continue; }
        av.el.style.display = "";
        av.el.style.transform = "translate(-50%,-50%) translate(" + (at.x / DPR).toFixed(1) + "px," + (at.y / DPR).toFixed(1) + "px) scale(" + (0.72 + 0.38 * at.d).toFixed(3) + ")";
        av.el.style.opacity = (0.45 + 0.55 * at.d).toFixed(2);
        av.el.style.zIndex = String(Math.round(at.d * 100));
      }
    };
    size(); make(); draw();
    addEventListener("resize", function () { size(); make(); });
  }

  // Pointer tilt on cards, tiles, and the home art.
  var TILT = ".pcard,.tile.sel,.ucard,.panel,.dc,.stx,.card";
  var reset = function (el) {
    if (!el) return;
    el.style.transform = "";
  };
  var lastX = 0, lastY = 0;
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
