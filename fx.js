// Playlu 3D visuals: a rotating 3D point cloud (canvas) behind the page, plus pointer tilt on cards.
(function () {
  var c = document.getElementById("fx");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var tx = 0, ty = 0, mx = 0, my = 0, cur = null, raf = 0;

  if (c) {
    var x = c.getContext("2d"), W = 0, H = 0, DPR = 1, pts = [];
    var size = function () {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = c.width = Math.floor(innerWidth * DPR);
      H = c.height = Math.floor(innerHeight * DPR);
      c.style.width = innerWidth + "px";
      c.style.height = innerHeight + "px";
    };
    var make = function () {
      pts = [];
      var n = innerWidth < 700 ? 60 : 130, i;
      for (i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1;
        var s = Math.sqrt(1 - u * u), r = 0.7 + Math.random() * 0.65;
        pts.push({ x: Math.cos(a) * s * r, y: u * r, z: Math.sin(a) * s * r, r: 0.6 + Math.random() * 1.9 });
      }
    };
    var t = 0;
    var draw = function () {
      raf = requestAnimationFrame(draw);
      if (document.hidden || document.body.classList.contains("play")) return;
      t += reduce ? 0 : 0.0022;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      var cy = Math.cos(t + mx * 0.9), sy = Math.sin(t + mx * 0.9);
      var cp = Math.cos(my * 0.7), sp = Math.sin(my * 0.7);
      var f = Math.min(W, H) * 0.9, dist = 2.8, out = [];
      x.clearRect(0, 0, W, H);
      var i;
      for (i = 0; i < pts.length; i++) {
        var p = pts[i];
        var x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        var y1 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
        var k = f / (dist + z2);
        var px = W / 2 + x1 * k, py = H / 2 + y1 * k;
        var d = Math.max(0, Math.min(1, (1.6 - z2) / 3.2));
        out.push([px, py, d, k, p.r]);
      }
      // soft links between near points
      x.lineWidth = DPR * 0.6;
      for (i = 0; i < out.length; i++) {
        var a = out[i];
        for (var j = i + 1; j < Math.min(out.length, i + 4); j++) {
          var b = out[j], dx = a[0] - b[0], dy = a[1] - b[1], d2 = dx * dx + dy * dy, lim = Math.min(W, H) * 0.22;
          if (d2 < lim * lim) {
            x.strokeStyle = "rgba(90,174,255," + (0.1 * (a[2] + b[2])).toFixed(3) + ")";
            x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
          }
        }
      }
      // glowing dots
      for (i = 0; i < out.length; i++) {
        var o = out[i], rad = o[4] * DPR * (0.5 + o[2]);
        var g = x.createRadialGradient(o[0], o[1], 0, o[0], o[1], rad * 4);
        g.addColorStop(0, "rgba(190,225,255," + (0.85 * o[2]).toFixed(3) + ")");
        g.addColorStop(0.35, "rgba(90,174,255," + (0.35 * o[2]).toFixed(3) + ")");
        g.addColorStop(1, "rgba(90,174,255,0)");
        x.fillStyle = g;
        x.beginPath(); x.arc(o[0], o[1], rad * 4, 0, Math.PI * 2); x.fill();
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
  addEventListener("pointermove", function (e) {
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
