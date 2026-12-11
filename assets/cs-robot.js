/* The HarperLinks robot for the coming-soon page: the same guy as the full
   site (outlined robot character, crown sparkles, bobbing, waving, hopping)
   with the same drag-and-throw physics, bounces, dust, hurt face and speech
   bubbles. Clicking him opens the page's chat box (#rp) through
   window.csRobot.onToggle; the page decides what the chat does. */
(function () {
  "use strict";
  var css = [
    ".hw-fab{position:fixed;right:22px;bottom:22px;z-index:60;width:58px;height:68px;margin:0;border:none;border-radius:0;background:none;padding:0;cursor:grab;display:none;align-items:flex-end;justify-content:center;touch-action:none;transition:transform .2s cubic-bezier(.16,1,.3,1);transform:translate3d(0,0,0);backface-visibility:hidden}",
    ".hw-fab:hover{opacity:1;transform:translateY(-3px)}",
    ".hw-fab.dragging{cursor:grabbing;transition:none}",
    ".hw-fab .px-wrap{display:block;line-height:0;will-change:transform;backface-visibility:hidden;position:relative}",
    ".hw-fab .px-wrap.easeback{transition:transform .35s cubic-bezier(.16,1,.3,1)}",
    ".hw-fab .px-bot{width:100%;height:auto;display:block;overflow:visible;transform-origin:50% 90%;filter:drop-shadow(0 10px 16px rgba(27,37,80,.25));animation:hwBob 3.4s ease-in-out infinite}",
    "@keyframes hwBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}",
    ".hw-fab::after{content:'';position:absolute;left:50%;bottom:-4px;width:38px;height:9px;border-radius:50%;transform:translateX(-50%);background:rgba(27,37,80,.2);filter:blur(3px);z-index:-1;animation:hwShadow 3.4s ease-in-out infinite}",
    "@keyframes hwShadow{0%,100%{transform:translateX(-50%) scaleX(1);opacity:.8}50%{transform:translateX(-50%) scaleX(.78);opacity:.5}}",
    ".hw-fab:hover .px-bot{animation:hwBob 3.4s ease-in-out infinite,hwExcite .6s cubic-bezier(.16,1,.3,1)}",
    "@keyframes hwExcite{0%{transform:scale(1,1)}30%{transform:scale(1.14,.84) rotate(-4deg)}60%{transform:scale(.92,1.1) rotate(3deg)}80%{transform:scale(1.05,.97)}100%{transform:scale(1,1)}}",
    ".hw-fab .px-arm{transform-box:view-box;transform-origin:24.5px 15px}",
    ".hw-fab:hover .px-arm{animation:hwWave .7s ease-in-out}",
    "@keyframes hwWave{0%,100%{transform:rotate(0)}30%{transform:rotate(-7deg)}55%{transform:rotate(3deg)}75%{transform:rotate(-4deg)}}",
    ".hw-fab.active .px-bot{animation:hwBob 3.4s ease-in-out infinite,hwHop .55s cubic-bezier(.16,1,.3,1)}",
    "@keyframes hwHop{0%{transform:translateY(0) scale(1,1)}25%{transform:translateY(1px) scale(1.12,.82)}55%{transform:translateY(-12px) scale(.94,1.1)}80%{transform:translateY(1px) scale(1.06,.94)}100%{transform:translateY(0) scale(1,1)}}",
    ".hw-fab.dragging .px-bot{animation:none;transform:rotate(-7deg) scale(1.12)}",
    ".hw-fab.dragging::after{opacity:.25;transform:translateX(-50%) scaleX(.6)}",
    ".hw-fab.flying{transition:none;will-change:transform}",
    ".hw-fab.flying .px-bot{animation:none}",
    ".hw-fab.flying::after{opacity:0}",
    ".hw-fab.impact .px-bot{animation:hwSquash .18s cubic-bezier(.16,1,.3,1)}",
    "@keyframes hwSquash{0%{transform:scale(1.32,.62)}60%{transform:scale(.9,1.12)}100%{transform:scale(1,1)}}",
    ".hw-fab.dizzy .px-bot{animation:hwDizzy .65s cubic-bezier(.16,1,.3,1)}",
    "@keyframes hwDizzy{0%{transform:rotate(9deg)}30%{transform:rotate(-7deg)}60%{transform:rotate(4deg)}100%{transform:rotate(0)}}",
    ".px-bot .face-hurt,.px-bot .face-happy,.px-bot .face-wink,.px-bot .face-wow{display:none}",
    ".px-bot.hurt .face-normal{display:none}",
    ".px-bot.hurt .face-hurt{display:inline}",
    ".hw-hint{position:absolute;bottom:76px;right:0;background:#1D1D1F;color:#fff;padding:7px 11px;border-radius:9px;font-size:12px;font-weight:600;white-space:nowrap;opacity:0;pointer-events:none;transform:translateX(8px);transition:opacity .2s,transform .2s}",
    ".hw-fab:hover .hw-hint{opacity:1;transform:translateX(0)}",
    ".hw-fab.dragging .hw-hint,.hw-fab.flying .hw-hint{opacity:0}",
    ".px-say{position:fixed;left:0;top:0;z-index:62;pointer-events:none;white-space:nowrap;font:700 11.5px/1.3 -apple-system,BlinkMacSystemFont,'SF Pro Text',sans-serif;color:#1D1D1F;background:#fff;border:2px solid #1D1D1F;border-radius:9px;padding:4px 10px;box-shadow:2.5px 2.5px 0 #1D1D1F;will-change:transform,opacity}",
    ".fab-spark{position:absolute;width:4px;height:4px;border-radius:50%;background:#F6C445;pointer-events:none;z-index:2;box-shadow:0 0 6px 1px rgba(246,196,69,.8);opacity:0}",
    ".fab-spark.s1{left:28%;top:-6px;animation:sparkle 2.4s ease-in-out infinite}",
    ".fab-spark.s2{left:52%;top:-11px;animation:sparkle 3.1s .6s ease-in-out infinite}",
    ".fab-spark.s3{left:72%;top:-5px;animation:sparkle 2.7s 1.2s ease-in-out infinite}",
    "@keyframes sparkle{0%,100%{opacity:0;transform:translateY(2px) scale(.5)}45%{opacity:1;transform:translateY(-7px) scale(1)}70%{opacity:.4;transform:translateY(-11px) scale(.7)}}",
    "@media(max-width:640px){.hw-fab{right:16px;bottom:16px;width:50px;height:60px}.hw-fab .px-wrap{transform:scale(.85)}}",
    "@media(prefers-reduced-motion:reduce){.hw-fab,.hw-fab .px-bot,.hw-fab .px-arm,.hw-fab::after,.fab-spark{animation:none!important;transition:none!important}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var fab = document.createElement("button");
  fab.className = "hw-fab"; fab.id = "hwFab"; fab.type = "button";
  fab.setAttribute("aria-label", "Ask HarperLinks a question");
  fab.innerHTML = '<span class="px-wrap"><span class="fab-spark s1"></span><span class="fab-spark s2"></span><span class="fab-spark s3"></span>' +
    (window.HLChars ? HLChars.svg("robot", "#B9BEC9", "px-bot") : "") + '</span><div class="hw-hint">Drag • Click • Throw</div>';
  document.body.appendChild(fab);
  var wrap = fab.querySelector(".px-wrap");
  var api = window.csRobot = { fab: fab, onToggle: null, onMove: null, show: function () {
    fab.style.display = "flex"; fabW = fab.offsetWidth || 58; fabH = fab.offsetHeight || 68;
  } };

  var fabW = 58, fabH = 68;
  function clamp(x, y) {
    return { x: Math.min(Math.max(8, x), Math.max(8, innerWidth - fabW - 8)), y: Math.min(Math.max(8, y), Math.max(8, innerHeight - fabH - 8)) };
  }
  function place(x, y) {
    var p = clamp(x, y);
    fab.style.left = p.x + "px"; fab.style.top = p.y + "px"; fab.style.right = "auto"; fab.style.bottom = "auto";
    if (api.onMove) api.onMove(p, fabW, fabH);
    return p;
  }
  api.where = function () { var r = fab.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

  var drag = null, flight = null;
  var calmMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isMobile = matchMedia("(max-width:640px)").matches;
  function impact() { fab.classList.remove("impact"); void fab.offsetWidth; fab.classList.add("impact"); setTimeout(function () { fab.classList.remove("impact"); }, 200); hurtFace(450); say("hit"); }
  function commitAt(px, py) { fab.style.transition = "none"; fab.style.left = px + "px"; fab.style.top = py + "px"; fab.style.transform = ""; void fab.offsetWidth; fab.style.transition = ""; }
  function stopFlight() {
    if (!flight) return;
    cancelAnimationFrame(flight.raf); commitAt(flight.px, flight.py);
    flight = null; fab.classList.remove("flying"); wrap.classList.remove("easeback"); wrap.style.transform = "";
  }
  function settleFlight() {
    var px = flight.px, py = flight.py;
    cancelAnimationFrame(flight.raf); flight = null;
    commitAt(px, py); fab.classList.remove("flying");
    wrap.classList.add("easeback"); wrap.style.transform = "rotate(0deg)";
    setTimeout(function () {
      wrap.classList.remove("easeback"); wrap.style.transform = "";
      fab.classList.add("dizzy"); hurtFace(700); say("land", true);
      setTimeout(function () { fab.classList.remove("dizzy"); }, 650);
    }, 300);
    place(px, py);
  }
  var LINES = {
    throw_: ["WHEEE!", "aaaAAAH!", "not again!!", "I regret nothing!", "airborne!!"],
    hit: ["ow!", "oof!", "my pixels!!", "bonk", "ouch.", "that's a wall!"],
    land: ["...where am I?", "I'm fine. totally fine.", "rude.", "again! again!", "ow. just... ow."],
    pickup: ["hm?", "where we going?", "easy now…", "wait wait wait—"]
  };
  var lastSay = 0;
  function say(kind, force) {
    var now = Date.now();
    if (!force && now - lastSay < 600) return;
    lastSay = now;
    var pool = LINES[kind] || []; if (!pool.length) return;
    var b = document.createElement("div"); b.className = "px-say";
    b.textContent = pool[(Math.random() * pool.length) | 0];
    document.body.appendChild(b);
    var r = fab.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top - 8;
    var t = "translate(" + cx + "px," + cy + "px)";
    b.animate([
      { transform: "translate(-50%,0) " + t + " scale(.6)", opacity: 0 },
      { transform: "translate(-50%,-12px) " + t + " scale(1)", opacity: 1, offset: .18 },
      { transform: "translate(-50%,-30px) " + t + " scale(1)", opacity: 1, offset: .75 },
      { transform: "translate(-50%,-46px) " + t + " scale(.92)", opacity: 0 }
    ], { duration: 1150, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = function () { b.remove(); };
    beep(kind);
  }
  var actx = null;
  function beep(kind) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var osc = actx.createOscillator(), gain = actx.createGain();
      osc.connect(gain); gain.connect(actx.destination);
      osc.frequency.value = kind === "hit" ? 200 : kind === "land" ? 300 : 800;
      gain.gain.setValueAtTime(.15, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(.01, actx.currentTime + .1);
      osc.start(actx.currentTime); osc.stop(actx.currentTime + .1);
    } catch (e) {}
  }
  var botEl = null, hurtT = null;
  function hurtFace(ms) {
    botEl = botEl || fab.querySelector(".px-bot"); if (!botEl) return;
    botEl.classList.add("hurt"); clearTimeout(hurtT);
    hurtT = setTimeout(function () { botEl.classList.remove("hurt"); }, ms || 500);
  }
  var dustLayer = null, INKS = ["#4D7CF0", "#8FB2F8", "#5FE9F7", "#4458D8"];
  function dust(cx, cy, dvx, dvy, n, spread) {
    if (isMobile) n = Math.ceil(n * .5);
    if (!dustLayer) { dustLayer = document.createElement("div"); dustLayer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:59;overflow:hidden"; document.body.appendChild(dustLayer); }
    if (dustLayer.childElementCount > (isMobile ? 40 : 70)) return;
    for (var i = 0; i < n; i++) {
      var d = document.createElement("i"), size = 3 + Math.random() * 4;
      d.style.cssText = "position:absolute;left:0;top:0;width:" + size + "px;height:" + size + "px;background:" + INKS[(Math.random() * INKS.length) | 0] + ";border-radius:1px";
      dustLayer.appendChild(d);
      var ang = Math.random() * 6.283, sp = spread * (.3 + Math.random());
      var dx = -dvx * .06 + Math.cos(ang) * sp, dy = -dvy * .06 + Math.sin(ang) * sp - 24 * Math.random();
      d.animate([
        { transform: "translate3d(" + cx + "px," + cy + "px,0) rotate(0deg) scale(1)", opacity: .95 },
        { transform: "translate3d(" + (cx + dx) + "px," + (cy + dy) + "px,0) rotate(" + ((Math.random() - .5) * 200) + "deg) scale(.35)", opacity: 0 }
      ], { duration: 380 + Math.random() * 260, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = (function (el) { return function () { el.remove(); }; })(d);
    }
  }
  function startThrow(vx, vy) {
    if (api.isOpen && api.isOpen()) toggle(false);
    fab.classList.add("flying"); say("throw_", true);
    var ox = fab.offsetLeft, oy = fab.offsetTop, px = ox, py = oy, rot = 0;
    var G = isMobile ? 2200 : 2600, BOUNCE = .55, DRAG = .1, started = performance.now(), last = started;
    var spd = Math.hypot(vx, vy), MAX = isMobile ? 2200 : 3200; if (spd > MAX) { vx *= MAX / spd; vy *= MAX / spd; }
    function frame(now) {
      var dt = Math.min(.03, (now - last) / 1000); last = now;
      var w = fab.offsetWidth, h = fab.offsetHeight;
      var minX = 8, maxX = innerWidth - w - 8, minY = 8, floorY = innerHeight - h - 8;
      vy += G * dt; vx *= Math.max(0, 1 - DRAG * dt); px += vx * dt; py += vy * dt;
      if (px < minX) { px = minX; vx = -vx * BOUNCE; impact(); dust(px + w / 2, py + h / 2, vx, vy, 9, 80); }
      if (px > maxX) { px = maxX; vx = -vx * BOUNCE; impact(); dust(px + w / 2, py + h / 2, vx, vy, 9, 80); }
      if (py < minY) { py = minY; vy = -vy * BOUNCE; impact(); dust(px + w / 2, py + h / 2, vx, vy, 9, 80); }
      var onFloor = false;
      if (py >= floorY) {
        py = floorY; onFloor = true;
        if (vy > 180) { vy = -vy * BOUNCE; vx *= .85; impact(); dust(px + w / 2, py + h, vx, vy, 10, 90); } else { vy = 0; }
        vx *= Math.max(0, 1 - 5 * dt);
      }
      rot += vx * dt * .3;
      flight.px = px; flight.py = py;
      fab.style.transform = "translate3d(" + (px - ox) + "px," + (py - oy) + "px,0)";
      var speed = Math.hypot(vx, vy), s = Math.min(.2, (speed / 3200) * .22);
      if (onFloor && vy === 0) s *= .3;
      var th = Math.atan2(vy, vx) * 57.2958;
      wrap.style.transform = "rotate(" + th.toFixed(1) + "deg) scale(" + (1 + s).toFixed(3) + "," + (1 - s).toFixed(3) + ") rotate(" + (rot - th).toFixed(1) + "deg)";
      flight.trail = (flight.trail || 0) + speed * dt;
      while (flight.trail > 13) { flight.trail -= 13; dust(px + w / 2, py + h / 2, vx, vy, 1, 15); }
      if ((onFloor && vy === 0 && Math.abs(vx) < 24) || now - started > 7000) { settleFlight(); return; }
      flight.raf = requestAnimationFrame(frame);
    }
    flight = { raf: requestAnimationFrame(frame), px: px, py: py };
  }
  function toggle(force) {
    var open = typeof force === "boolean" ? force : !(api.isOpen && api.isOpen());
    fab.classList.toggle("active", open);
    if (api.onToggle) api.onToggle(open);
  }
  api.toggle = toggle;

  fab.addEventListener("pointerdown", function (ev) {
    var caught = !!flight; stopFlight();
    drag = { dx: ev.clientX - fab.offsetLeft, dy: ev.clientY - fab.offsetTop, moved: caught, trail: [] };
    fab.setPointerCapture(ev.pointerId); fab.classList.add("dragging");
  });
  fab.addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var nx = ev.clientX - drag.dx, ny = ev.clientY - drag.dy;
    if (Math.abs(nx - fab.offsetLeft) > 2 || Math.abs(ny - fab.offsetTop) > 2) { if (!drag.moved) say("pickup"); drag.moved = true; }
    drag.trail.push({ x: nx, y: ny, t: performance.now() }); if (drag.trail.length > 8) drag.trail.shift();
    place(nx, ny);
  });
  function endDrag(ev) {
    if (!drag) return;
    fab.classList.remove("dragging");
    try { fab.releasePointerCapture(ev.pointerId); } catch (e) {}
    var vx = 0, vy = 0, trail = drag.trail, now = performance.now(), old = null;
    for (var i = 0; i < trail.length; i++) { if (now - trail[i].t <= 110) { old = trail[i]; break; } }
    var cur = trail[trail.length - 1];
    if (old && cur && cur.t > old.t) { vx = (cur.x - old.x) / (cur.t - old.t) * 1000; vy = (cur.y - old.y) / (cur.t - old.t) * 1000; }
    var wasDrag = drag.moved; drag = null;
    if (!wasDrag) { toggle(); return; }
    if (!calmMotion && Math.hypot(vx, vy) > 620) startThrow(vx, vy);
  }
  fab.addEventListener("pointerup", endDrag);
  fab.addEventListener("pointercancel", endDrag);
  document.addEventListener("visibilitychange", function () { if (document.hidden && flight) settleFlight(); });
  addEventListener("resize", function () { if (fab.style.display !== "none") { fabW = fab.offsetWidth || 58; fabH = fab.offsetHeight || 68; if (!flight && fab.style.left) place(fab.offsetLeft, fab.offsetTop); } });
})();
