// A letter, played like the opening of a film (#cine in inbox.html): the room goes dark behind two black bars, a
// title card, then the paper comes up into the light and the words fade up one after another, like subtitles.
// js/inbox.js plays it the first time she opens a new letter, and whenever she asks to see one again.
// A click, Space or Enter shows all the words at once; Escape or the close button ends it. Under reduced motion it is
// simply the letter on a dark screen, all at once.
// Classic script; needs js/config.js and js/common.js first. Gives Surprise.Cinema.play({ date, paras, note }),
// which resolves once she has closed it.
(function () {
  const S = window.Surprise;
  const $ = id => document.getElementById(id);
  const box = $("cine");
  // no dialog (an older inbox.html still cached), no film: js/inbox.js then simply shows the letter, as it always did
  if (!S || !box || typeof box.showModal !== "function") return;
  const C = (S.CONFIG && S.CONFIG.cinema) || {};
  const paper = $("cine-paper"), date = $("cine-date"), words = $("cine-body"), close = $("cine-close");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- wording (all from CONFIG.cinema) ----
  box.setAttribute("aria-label", C.label || "");
  $("cine-card-big").textContent = C.card || "";
  $("cine-hint").textContent = C.skip || "";
  close.textContent = C.close || "";
  if ($("cine-me")) $("cine-me").alt = (S.CONFIG && S.CONFIG.labels && S.CONFIG.labels.me) || "";

  // ---- the timeline: these match the transitions on .cine in style.css ----
  const CARD_IN = 700, CARD_OUT = 3300, PAPER_IN = 3900, ME_IN = 4600, WORDS_IN = 4900, LEAVE = 800;
  const STEP = 900;   // between one paragraph and the next, like the next line of subtitles

  let timers = [], queue = [], pump = 0, lastAt = 0, io = null, done = true, finish = null, back = null;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const paras = () => [...words.children];
  function clear() {
    timers.forEach(clearTimeout); timers = [];
    clearTimeout(pump); pump = 0; queue = [];
    if (io) { io.disconnect(); io = null; }
  }
  // done also means I am there, holding the flowers: skipping ahead brings me up with the words
  function markDone() { clear(); done = true; box.classList.add("is-done", "is-me"); }
  const allShown = () => paras().every(p => p.classList.contains("is-shown"));

  // one paragraph at a time, a beat apart, and only once she can see it: a long letter scrolls inside the paper, and
  // the words further down come up as she reaches them
  function pumpQueue() {
    if (pump || !queue.length) return;
    pump = setTimeout(() => {
      pump = 0;
      const p = queue.shift();
      if (p) { p.classList.add("is-shown"); lastAt = Date.now(); }
      if (allShown()) markDone(); else pumpQueue();
    }, Math.max(0, lastAt + STEP - Date.now()));
  }
  function startWords() {
    if (done) return;
    if (typeof IntersectionObserver !== "function") { showAll(); return; }
    io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { queue.push(e.target); io.unobserve(e.target); } });
      pumpQueue();
    }, { root: paper, rootMargin: "0px 0px -12% 0px" });
    paras().forEach(p => io.observe(p));
  }
  // skip ahead: the card goes, the paper is up, every word is there
  function showAll() {
    box.classList.remove("is-card");
    box.classList.add("is-paper");
    paras().forEach(p => p.classList.add("is-shown"));
    markDone();
  }

  function play(o) {
    if (box.open) return Promise.resolve();
    o = o || {};
    clear();
    back = document.activeElement;
    date.textContent = o.date || "";
    $("cine-card-small").textContent = o.date || "";
    words.className = "mb-body cine-body" + (o.note ? " is-note" : "");
    words.replaceChildren(...(o.paras || []).map(t => { const p = document.createElement("p"); p.textContent = t; return p; }));
    box.classList.remove("is-on", "is-card", "is-paper", "is-me", "is-done", "is-leaving");
    done = false; lastAt = 0;
    box.showModal();
    paper.scrollTop = 0;
    if (S.Bloom) S.Bloom.host(box);   // her petals follow her into the dark too
    return new Promise(res => {
      finish = res;
      // two frames, so the room is painted clear once before it starts going dark
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!box.open) return;
        box.classList.add("is-on");
        // a tap before these two frames has already shown it all: starting the timeline now would bring the card back
        if (reduce.matches || done) { showAll(); return; }
        later(CARD_IN, () => box.classList.add("is-card"));
        later(CARD_OUT, () => box.classList.remove("is-card"));
        later(PAPER_IN, () => box.classList.add("is-paper"));
        later(ME_IN, () => box.classList.add("is-me"));
        later(WORDS_IN, startWords);
      }));
    });
  }

  // the lights come up: everything slides back the way it came, then the dialog closes and she is where she was
  function end() {
    if (!box.open || box.classList.contains("is-leaving")) return;
    clear();
    box.classList.add("is-leaving");
    box.classList.remove("is-on", "is-card", "is-paper", "is-me");
    later(reduce.matches ? 0 : LEAVE, () => {
      box.classList.remove("is-leaving", "is-done");
      box.close();
      if (S.Bloom) S.Bloom.host(null);
      if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true });
      back = null;
      const f = finish; finish = null;
      if (f) f();
    });
  }

  close.addEventListener("click", end);
  box.addEventListener("cancel", e => { e.preventDefault(); end(); });   // Escape: the same gentle exit, not a cut
  box.addEventListener("click", e => { if (!done && !close.contains(e.target)) showAll(); });
  box.addEventListener("keydown", e => {
    if (done || e.target === close || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    showAll();
  });

  S.Cinema = { play };
})();
