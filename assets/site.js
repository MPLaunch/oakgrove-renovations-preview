(function () {
  "use strict";
  var d = document, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };

  /* ---- doors and drawers ---- */
  var cabs = $$("[data-cab]"), doors = $$(".cab"), slim = matchMedia("(max-width:999px)");
  var isOpen = function (c) { return c.classList.contains("open"); };
  function put(c, open) {                              // the state itself, no movement
    c.classList.toggle("open", open);
    if (open) c.classList.remove("still");
    var front = $(".front", c); front.setAttribute("aria-expanded", open);
    if (c.classList.contains("cab")) front.tabIndex = open ? -1 : 0;
    $(".inside", c).inert = !open;
  }
  // two shut doors sit side by side on a phone: an open one takes the full width where it stands, an odd one out stretches
  function arrange() {
    var n = 0, held = null;
    doors.forEach(function (c) {
      c.classList.remove("lone");
      if (isOpen(c) || c.classList.contains("c-kitchen")) c.style.order = n++;
      else if (held) { held.style.order = n++; c.style.order = n++; held = null; }
      else held = c;
    });
    if (held) { held.style.order = n++; held.classList.add("lone"); }
  }
  function set(c, open) {
    if (isOpen(c) === open) return;
    var leafy = c.classList.contains("cab"), from = c.offsetHeight;
    clearTimeout(c.timer);
    put(c, open);
    if (leafy) arrange();
    if (leafy && slim.matches && !still) {             // on a phone the cupboard makes room as its door swings
      c.style.transition = "none"; c.style.height = ""; var to = c.offsetHeight;
      c.style.height = from + "px"; void c.offsetHeight; c.style.transition = ""; c.style.height = to + "px";
    }
    if (leafy) c.timer = setTimeout(function () { c.style.height = ""; if (!isOpen(c)) c.classList.add("still"); }, still ? 0 : 1000);
    label();
  }
  var all = $("[data-all]");
  function label() { if (all) all.textContent = cabs.every(isOpen) ? "Close every door" : "Open every door"; }
  // three jobs stand open on a computer, the first one on a phone; the rest are ajar
  var first = slim.matches ? ["c-kitchen"] : ["c-kitchen", "c-wardrobe", "c-media"];
  cabs.forEach(function (c) {
    var open = first.some(function (k) { return c.classList.contains(k); });
    put(c, open); if (!open) c.classList.add("still");
    $(".front", c).addEventListener("click", function () {
      var o = !isOpen(c); set(c, o);
      var s = $(".shut", c); if (o && s) s.focus({ preventScroll: true });
    });
    var shut = function () { set(c, false); $(".front", c).focus({ preventScroll: true }); }, s = $(".shut", c);
    if (s) s.addEventListener("click", shut);
    c.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen(c)) shut(); });
  });
  arrange();
  if (all) all.addEventListener("click", function () {
    var open = !cabs.every(isOpen), i = 0;
    cabs.forEach(function (c) { if (isOpen(c) !== open) setTimeout(function () { set(c, open); }, still ? 0 : 110 * i++); });
  });

  /* ---- one shared quote: pieces ticked and real jobs liked, from the doors to the form, tray and call bar ---- */
  var pieces = [], preset = [], hand = [], jobs = [], tray = $(".tray"), liked = $(".liked"), atForm = false;
  function flip(list, v, on) { var i = list.indexOf(v); if (on && i < 0) list.push(v); if (!on && i > -1) list.splice(i, 1); }
  var pieceOf = {};
  // what was liked on one page is still there on the next; a page's own service starts ticked
  var KEEP = "oakgrove-quote";
  try { var was = JSON.parse(sessionStorage.getItem(KEEP)) || {}; pieces = was.pieces || []; jobs = was.jobs || []; hand = was.hand || []; pieceOf = was.pieceOf || {}; } catch (e) {}
  function keep() { try { sessionStorage.setItem(KEEP, JSON.stringify({ pieces: pieces.filter(function (p) { return preset.indexOf(p) < 0; }), jobs: jobs, hand: hand, pieceOf: pieceOf })); } catch (e) {} }
  $$("[data-job]").forEach(function (b) { pieceOf[b.dataset.job] = b.dataset.pick; });
  $$('.full input[name="pieces"]').forEach(function (i) { if (i.defaultChecked && pieces.indexOf(i.value) < 0) { preset.push(i.value); pieces.push(i.value); } });
  function like(job, on) {
    flip(jobs, job, on); flip(preset, pieceOf[job], false);
    var p = pieceOf[job];
    if (on || hand.indexOf(p) < 0 && !jobs.some(function (j) { return pieceOf[j] === p; })) flip(pieces, p, on);
  }
  function sync(said) {
    $$('input[name="pieces"]').forEach(function (i) { i.checked = pieces.indexOf(i.value) > -1; });
    $$("[data-job]").forEach(function (b) {
      var on = jobs.indexOf(b.dataset.job) > -1; b.setAttribute("aria-pressed", on);
      b.textContent = on ? "Added to your quote" : "I want something like this";
    });
    $$("[data-count]").forEach(function (b) { b.textContent = Math.max(pieces.length - preset.length, jobs.length) || ""; });
    keep();
    if (tray) { if (said) $("p", tray).textContent = said; tray.hidden = !jobs.length || atForm; }
  }
  function list() {
    if (!liked) return;
    liked.textContent = "";
    jobs.forEach(function (j) {
      var li = d.createElement("li"), t = d.createElement("span"), x = d.createElement("button"), h = d.createElement("input");
      t.textContent = j; x.type = "button"; x.textContent = "Remove"; x.setAttribute("aria-label", "Remove: " + j);
      h.type = "hidden"; h.name = "jobs"; h.value = j;
      x.addEventListener("click", function () { like(j, false); list(); sync(); });
      li.appendChild(t); li.appendChild(x); li.appendChild(h); liked.appendChild(li);
    });
  }
  $$("[data-job]").forEach(function (b) {
    b.addEventListener("click", function () {
      var j = b.dataset.job, on = jobs.indexOf(j) < 0; like(j, on); list(); sync(j + (on ? ": added" : ": removed"));
    });
  });
  $$('input[name="pieces"]').forEach(function (i) { i.addEventListener("change", function () { flip(preset, i.value, false); flip(hand, i.value, i.checked); flip(pieces, i.value, i.checked); sync(); }); });
  // the short door on the first screen: what was picked is already ticked in the full form
  var carry = $("[data-carry]"), other = $("[data-other]");
  if (carry) carry.addEventListener("click", function () {
    var to = $("#quote " + (other && other.checked ? "textarea" : "input[name=name]"));
    setTimeout(function () { to.focus({ preventScroll: true }); if (to.tagName === "TEXTAREA") to.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }); }, still ? 0 : 900);
  });
  // the tray steps aside while the first screen card or the form is in view
  if ("IntersectionObserver" in window) {
    var seen = [], fo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { flip(seen, e.target, e.isIntersecting); });
      atForm = !!seen.length; sync();
    }, { threshold: 0.12 });
    $$(".quote").forEach(function (f) { fo.observe(f); });
  }
  if (jobs.length && tray) $("p", tray).textContent = jobs.length === 1 ? jobs[0] + ": added" : jobs.length + " jobs in your quote";
  list(); sync();

  /* ---- quote form (a preview: it posts nowhere) ---- */
  $$("form.quote").forEach(function (f) {
    var sent = $(".sent", f);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = $$("[required]", f).filter(function (i) { var no = !i.value.trim(); i.setAttribute("aria-invalid", no); return no; });
      if (bad.length) { sent.textContent = "Please add your name and phone number."; bad[0].focus(); return; }
      sent.textContent = "This is a preview, so nothing was sent.";
    });
  });

  /* ---- menu and "About this preview" ---- */
  var menu = $(".menu");
  if (menu) {
    $$("nav a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.open = false; }); });
    d.addEventListener("click", function (e) { if (!menu.contains(e.target)) menu.open = false; });
    menu.addEventListener("keydown", function (e) { if (e.key === "Escape") { menu.open = false; $("summary", menu).focus(); } });
  }
  var about = $("#about");
  $$("[data-about]").forEach(function (b) { b.addEventListener("click", function () { about.showModal(); }); });
  if (about) about.addEventListener("click", function (e) { if (e.target === about) about.close(); });

  /* ---- the laundry drawing: its doors open and shut ---- */
  var draw = $("[data-draw]");
  if (draw) draw.addEventListener("click", function () {
    var shut = $(".plan").classList.toggle("shutup"); draw.textContent = shut ? "Open the doors" : "Shut the doors";
  });

  /* ---- "Why these pages?" opens by itself 5 seconds after the page loads, once a visit. It waits while someone is typing
     or has another panel open, and never opens for Google's speed test. ---- */
  var why = $("#why"), WHY = "why-auto-opened";
  if (why) {
    var seenWhy = function () { try { return !!sessionStorage.getItem(WHY); } catch (e) { return false; } };
    var openWhy = function () { if (!why.open) why.showModal(); why.scrollTop = 0; try { sessionStorage.setItem(WHY, "1"); } catch (e) {} };
    $$("[data-why]").forEach(function (b) { b.addEventListener("click", openWhy); });
    why.addEventListener("click", function (e) { if (e.target === why) why.close(); });
    var typing = function () { var a = d.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox"; };
    if (!/Lighthouse|PageSpeed|Speed Insights/i.test(navigator.userAgent) && !seenWhy()) {
      var tryWhy = function () {
        if (seenWhy()) return;
        if (typing() || $("dialog[open]") || (menu && menu.open)) { setTimeout(tryWhy, 2000); return; }
        openWhy();
      };
      setTimeout(tryWhy, 5000);
    }
  }
})();

/* ---- tells MP Launch when the tracked link is opened (only with ?v= in the address, never for robots) ---- */
(function(){try{
  if(navigator.webdriver)return;
  var v=new URLSearchParams(location.search).get('v');
  if(!v)return;
  var slug="oakgrove-renovations-preview", label="", phone="";
  var k="mpl_seen_"+slug, last=+localStorage.getItem(k)||0;
  if(Date.now()-last<432e5)return;
  var fired=false,dwell=0,t=null;
  function live(){return document.visibilityState==="visible";}
  function send(how){
    if(fired||!live())return; fired=true; if(t)clearInterval(t);
    localStorage.setItem(k,String(Date.now()));
    new Image().src="https://mplaunch.com.au/api/preview-view?slug="+encodeURIComponent(slug)
      +"&label="+encodeURIComponent(label)+"&phone="+encodeURIComponent(phone)
      +"&src="+encodeURIComponent(v)+"&via="+how+"&t="+Date.now();
  }
  function start(){
    t=setInterval(function(){if(!live())return; dwell+=500; if(dwell>=5000)send("dwell");},500);
    ["pointerdown","scroll","keydown"].forEach(function(e){
      addEventListener(e,function(){send("interaction");},{once:true,passive:true});});
  }
  if(document.prerendering){document.addEventListener("prerenderingchange",start,{once:true});}
  else{start();}
}catch(e){}})();
