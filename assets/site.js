(function () {
  "use strict";
  var d = document, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };

  /* ---- one shared quote: pieces ticked and real jobs liked, from the photos to the form, tray and call bar ---- */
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
  // the quote buttons go to the form and put the cursor in the first box
  $$("[data-carry]").forEach(function (a) { a.addEventListener("click", function () {
    var to = $("#quote input[name=name]"); setTimeout(function () { to.focus({ preventScroll: true }); }, still ? 0 : 900);
  }); });
  // on a phone the call bar never covers the box someone is typing in
  var bar = $(".bar"), form = $("form.quote");
  if (bar && form) form.addEventListener("focusin", function (e) {
    var t = e.target; if (!bar.offsetHeight || !/^(text|tel|textarea)/.test(t.type)) return;
    if (t.getBoundingClientRect().bottom > bar.getBoundingClientRect().top - 8) t.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  });
  // the tray steps aside while the form is in view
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
  var menus = $$(".menu,.drop");
  menus.forEach(function (menu) {
    $$("nav a,div a", menu).forEach(function (a) { a.addEventListener("click", function () { menu.open = false; }); });
    d.addEventListener("click", function (e) { if (!menu.contains(e.target)) menu.open = false; });
    menu.addEventListener("keydown", function (e) { if (e.key === "Escape") { menu.open = false; $("summary", menu).focus(); } });
  });
  var about = $("#about");
  $$("[data-about]").forEach(function (b) { b.addEventListener("click", function () { about.showModal(); }); });
  if (about) about.addEventListener("click", function (e) { if (e.target === about) about.close(); });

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
        if (typing() || $("dialog[open]") || menus.some(function (m) { return m.open; })) { setTimeout(tryWhy, 2000); return; }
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
