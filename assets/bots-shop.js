/* The Bot shop on the website. Draws /assets/bots.json (baked from the
   dashboard's catalogue by tools/build-pages.py) into every
   [data-bot-shop] block: "teaser" shows the featured four, "full" the whole
   shop. "Add" goes wherever "Get started" goes, since a bot is added from the
   dashboard once you have an account. */
(function () {
  "use strict";
  var spots = document.querySelectorAll("[data-bot-shop]");
  if (!spots.length) return;

  var BASE = { social: "Sage", support: "Riley", receptionist: "Harper", sales: "Flynn", web: "Indi", manager: "Darcy" };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function face(b, cls) {
    var f = el("span", cls || "bs-face");
    if (window.HLChars) f.innerHTML = HLChars.svg(b.shape, b.color);
    return f;
  }
  // Wherever the site's "Get started" buttons currently point (rewritten at
  // load to the sign-up URL once one is configured).
  function dest() {
    var a = document.querySelector(".nav-cta");
    return (a && a.getAttribute("href")) || "/#launch";
  }
  function addLink(b, big) {
    var a = el("a", "bs-add" + (big ? " big" : " sm"), big ? "Add " + b.name + " to my team" : "Add");
    a.href = dest();
    if (/^https?:/i.test(a.href) && a.href.indexOf(location.origin) !== 0) { a.target = "_blank"; a.rel = "noopener"; }
    a.addEventListener("click", function (e) {
      e.stopPropagation();
      var h = a.getAttribute("href");
      if (h.charAt(0) === "#") {
        var t = document.querySelector(h);
        if (t) { e.preventDefault(); closeAll(); t.scrollIntoView({ behavior: "smooth" }); }
      }
    });
    return a;
  }

  var modalOpen = null;
  function closeAll() { if (modalOpen) modalOpen(); }

  function detail(b, cats) {
    var shade = el("div", "bs-shade");
    var m = el("div", "bs-modal");
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", b.name);
    m.style.setProperty("--bc", b.color);
    var opener = document.activeElement;
    function close() { shade.remove(); document.removeEventListener("keydown", esc); modalOpen = null; if (opener && opener.focus) opener.focus(); }
    function esc(e) { if (e.key === "Escape") close(); }
    modalOpen = close;
    document.addEventListener("keydown", esc);
    shade.addEventListener("click", function (e) { if (e.target === shade) close(); });
    var x = el("button", "bs-x", "Close"); x.type = "button"; x.addEventListener("click", close);
    m.appendChild(x);
    var art = el("div", "bs-modal-art"); art.appendChild(face(b, "bs-modal-face")); m.appendChild(art);
    m.appendChild(el("h2", "bs-modal-name", b.name));
    var cat = cats.filter(function (c) { return c.id === b.category; })[0];
    m.appendChild(el("div", "bs-maker", "By " + b.maker + (cat ? " · " + cat.name : "")));
    m.appendChild(el("p", "bs-modal-tag", b.tagline));
    m.appendChild(el("p", "bs-modal-desc", b.description));
    if (b.starters && b.starters.length) {
      m.appendChild(el("div", "bs-mini-h", "Things you can ask it"));
      var tries = el("div", "bs-tries");
      b.starters.forEach(function (s) { tries.appendChild(el("div", "bs-try", "“" + s + "”")); });
      m.appendChild(tries);
    }
    m.appendChild(el("p", "bs-fine", "Works alongside " + (BASE[b.base] || "your AI team") + " on your team. Adding a bot is free on every plan; it uses your credits when it works."));
    var acts = el("div", "bs-modal-acts");
    acts.appendChild(addLink(b, true));
    m.appendChild(acts);
    shade.appendChild(m);
    document.body.appendChild(shade);
    requestAnimationFrame(function () { shade.classList.add("in"); x.focus(); });
  }

  function featuredCard(b, cats) {
    var c = el("div", "bs-feat");
    c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-label", b.name + ", details");
    c.style.setProperty("--bc", b.color);
    var art = el("div", "bs-feat-art"); art.appendChild(face(b, "bs-feat-face")); c.appendChild(art);
    var foot = el("div", "bs-feat-foot");
    foot.appendChild(el("div", "bs-name", b.name));
    foot.appendChild(el("div", "bs-maker", b.tagline));
    foot.appendChild(addLink(b));
    c.appendChild(foot);
    c.addEventListener("click", function () { detail(b, cats); });
    c.addEventListener("keydown", function (e) { if (e.key === "Enter") detail(b, cats); });
    return c;
  }
  function row(b, cats) {
    var r = el("div", "bs-row");
    r.tabIndex = 0; r.setAttribute("role", "button"); r.setAttribute("aria-label", b.name + ", details");
    r.appendChild(face(b));
    var t = el("div", "bs-row-t");
    var top = el("div", "bs-row-top");
    var nm = el("div");
    nm.appendChild(el("div", "bs-name", b.name));
    nm.appendChild(el("div", "bs-maker", "By " + b.maker));
    top.appendChild(nm);
    top.appendChild(addLink(b));
    t.appendChild(top);
    t.appendChild(el("p", "bs-desc", b.description));
    r.appendChild(t);
    r.addEventListener("click", function () { detail(b, cats); });
    r.addEventListener("keydown", function (e) { if (e.key === "Enter") detail(b, cats); });
    return r;
  }
  function section(title, count, list, cats, grid) {
    var s = el("div", "bs-sec");
    var h = el("h2", null, title);
    if (count != null) h.appendChild(el("span", null, String(count)));
    var hh = el("div", "bs-sec-h"); hh.appendChild(h); s.appendChild(hh);
    var g = el("div", grid ? "bs-feats" : "bs-list");
    list.forEach(function (b) { g.appendChild(grid ? featuredCard(b, cats) : row(b, cats)); });
    s.appendChild(g);
    return s;
  }

  function teaser(root, data) {
    var g = el("div", "bs-feats");
    data.bots.filter(function (b) { return b.featured; }).forEach(function (b) { g.appendChild(featuredCard(b, data.categories)); });
    root.appendChild(g);
  }

  function full(root, data) {
    var state = { cat: "all", q: "" };
    var head = el("div", "bs-head");
    var hl = el("div", "bs-head-l");
    hl.appendChild(face({ shape: "robot", color: "#3E7BEA" }, "bs-head-face"));
    var ht = el("div");
    ht.appendChild(el("h1", "bs-title", "Bot shop"));
    ht.appendChild(el("p", "bs-sub", data.bots.length + " ready-made specialists for small businesses. Add one and it joins your AI team."));
    hl.appendChild(ht); head.appendChild(hl); root.appendChild(head);

    var bar = el("div", "bs-bar");
    var chips = el("div", "bs-chips");
    chips.setAttribute("role", "tablist");
    [{ id: "all", name: "All" }].concat(data.categories).forEach(function (c) {
      var b = el("button", "bs-chip" + (c.id === "all" ? " on" : ""), c.name);
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c.id === "all" ? "true" : "false");
      b.addEventListener("click", function () {
        state.cat = c.id;
        [].forEach.call(chips.children, function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        draw();
      });
      chips.appendChild(b);
    });
    bar.appendChild(chips);
    var search = el("label", "bs-search");
    search.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
    var q = document.createElement("input");
    q.type = "search"; q.placeholder = "Search bots"; q.setAttribute("aria-label", "Search bots");
    q.addEventListener("input", function () { state.q = q.value.trim().toLowerCase(); draw(); });
    search.appendChild(q); bar.appendChild(search); root.appendChild(bar);

    var body = el("div", "bs-body"); root.appendChild(body);
    function matches(b) {
      if (state.cat !== "all" && b.category !== state.cat) return false;
      return !state.q || (b.name + " " + b.tagline + " " + b.description).toLowerCase().indexOf(state.q) >= 0;
    }
    function draw() {
      body.innerHTML = "";
      var filtering = state.cat !== "all" || state.q;
      if (!filtering) body.appendChild(section("Featured", null, data.bots.filter(function (b) { return b.featured; }), data.categories, true));
      var any = false;
      data.categories.forEach(function (c) {
        var list = data.bots.filter(function (b) { return b.category === c.id && matches(b); });
        if (!list.length) return;
        any = true;
        body.appendChild(section(c.name, list.length, list, data.categories));
      });
      if (!any) body.appendChild(el("div", "bs-empty", "No bots match “" + q.value + "”."));
      body.appendChild(el("p", "bs-note", "Adding a bot is free on every plan. When it works it uses your credits, the same as the rest of your AI team. You stay in charge: bots draft and ask before anything reaches a customer, unless you switch them to autopilot."));
    }
    draw();
  }

  fetch("/assets/bots.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (data) {
    [].forEach.call(spots, function (root) {
      root.innerHTML = "";
      (root.getAttribute("data-bot-shop") === "teaser" ? teaser : full)(root, data);
    });
  }).catch(function () {
    [].forEach.call(spots, function (root) { root.appendChild(el("p", "bs-loading", "The bot shop couldn't load. Refresh to try again.")); });
  });
})();
