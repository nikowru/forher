// Her profile card (profile.html): the details she can see and change about herself, written as a
// letter about her rather than printed as a form - every value is set into a sentence, and the words
// on either side of it come from CONFIG.profile as moodLead/moodTail and the rest.
// Classic script; needs js/config.js, js/common.js and js/api.js first.
//
// The secret word is the one thing the server cannot supply - it is kept there only as a salted
// one-way hash - so the card shows the copy THIS device keeps when she ticked "Remember me on this
// laptop", and says something kind on a device that was never told to. See Surprise.Profile.
(function () {
  const S = window.Surprise;
  if (!S || !S.Store || !S.Guard || !S.Api) return;
  const { Api, Store, CONFIG, KEYS, Profile } = S;
  const $ = id => document.getElementById(id);
  const card = $("pf");
  if (!card) return;                       // not this page
  if (!S.Guard.require("profile")) return; // not hers yet: being sent back

  const P = CONFIG.profile, reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  document.title = CONFIG.site.titles.profile;
  const setText = (id, t) => { const el = $(id); if (el) el.textContent = t; };
  const show = t => { const m = $("pf-msg"); m.textContent = t; m.hidden = false; };
  const clearMsg = () => { const m = $("pf-msg"); m.textContent = ""; m.hidden = true; };

  // ---- wording ----
  // The labels are all still set; they are just read rather than shown (.pf-sr in the markup),
  // because each line is a sentence that already says what its value is. The lead/tail pairs are
  // the words that sentence puts on either side of the value.
  setText("pf-name-label", P.nameLabel);
  setText("pf-mood-label", P.moodLabel);
  setText("pf-mood-lead", P.moodLead);
  setText("pf-mood-tail", P.moodTail);
  setText("pf-secret-label", P.secretLabel);
  setText("pf-secret-lead", P.secretLead);
  setText("pf-secret-tail", P.secretTail);
  setText("pf-rank-label", P.rankLabel);
  setText("pf-rank-lead", P.rankLead);
  setText("pf-rank-text", P.rank);
  setText("pf-rank-tail", P.rankTail);
  setText("pf-us-label", P.usLabel);
  setText("pf-cheek-label", P.usLabel);
  setText("pf-tunes-label", P.playlistLabel);
  if (S.Compose) S.Compose.bind($("pf-write"));   // writing to me, under her card
  face("pf-name-edit", P.nameChange, "pen");
  face("pf-mood-edit", P.moodChange, "mood");
  setText("pf-name-save", P.secretSave);
  setText("pf-secret-save", P.secretSave);
  face("pf-secret-change", P.secretChange, "key");
  face("pf-secret-toggle", P.secretShow, "eye");
  setText("pf-name-input-label", P.editName);
  setText("pf-secret-input-label", P.secretNew);

  // the rank icon is optional: a missing file must not leave a broken image on her card
  const rankImg = $("pf-rank-img");
  if (P.rankIcon) {
    rankImg.addEventListener("load", () => { rankImg.hidden = false; });
    rankImg.addEventListener("error", () => { rankImg.remove(); }); // the text badge carries it alone
    rankImg.src = P.rankIcon;
  } else { rankImg.remove(); }

  // ---- the record player: the songs saved with the site (CONFIG.recordSongs), not a streaming embed ----
  // S.Music (js/common.js) plays them, the same player as the inbox's songs. The record spins and the arm sits on
  // it only while a song really plays; tapping the record, or the round button, plays or pauses.
  (function record() {
    const wrap = document.querySelector(".pf-tunes"), rec = $("pf-record");
    const player = S.Music ? S.Music(CONFIG.recordSongs, { noButton: true }) : null;
    if (!wrap) return;
    if (!player || !rec) { wrap.hidden = true; return; }
    const audio = player.audio, play = $("pf-play"), bar = $("pf-now-bar");
    // "last-night-on-earth.mp3" -> "Last Night On Earth"
    const name = src => decodeURIComponent(String(src).split("/").pop().replace(/\.[a-z0-9]+$/i, ""))
      .replace(/[-_]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    function paint() {
      const on = !audio.paused;
      wrap.classList.toggle("is-playing", on);
      setText("pf-now-label", on ? P.recordNow : P.recordIdle);
      setText("pf-now-title", name(audio.currentSrc || audio.src));
      play.setAttribute("aria-label", on ? P.recordPause : P.recordPlay);
    }
    ["play", "pause", "loadstart", "ended"].forEach(t => audio.addEventListener(t, paint));
    audio.addEventListener("timeupdate", () => {
      bar.style.setProperty("--p", audio.duration ? (audio.currentTime / audio.duration).toFixed(4) : 0);
    });
    const toggle = () => { if (player.playing) player.hush(); else player.start(); };
    rec.disabled = false;
    rec.setAttribute("aria-label", P.recordPlay || "");
    rec.addEventListener("click", toggle);
    play.addEventListener("click", toggle);
    $("pf-prev").setAttribute("aria-label", P.recordPrev || "");
    $("pf-next").setAttribute("aria-label", P.recordNext || "");
    $("pf-prev").addEventListener("click", () => player.skip(-1));
    $("pf-next").addEventListener("click", () => player.skip(1));
    paint();
  })();

  // ---- her prints: a little stack of polaroids (CONFIG.profile.photos, the first on top) ----
  // Each print keeps its own small tilt; tapping the stack flicks the top one out and tucks it in at
  // the back. Order lives in --pos and z-index, never in the DOM, so the move back is a transition.
  (function stack() {
    const box = $("pf-snaps"), first = $("pf-photo"), hint = $("pf-snaps-hint");
    if (!box || !first) return;
    const list = (P.photos || []).filter(Boolean);
    if (list[0]) first.src = list[0];
    box.setAttribute("aria-label", P.photosNext || "");
    const snaps = [first];
    list.slice(1).forEach(src => {
      const img = document.createElement("img");
      img.className = "pf-photo-img pf-snap"; img.alt = ""; img.width = 640; img.height = 640;
      img.decoding = "async"; img.src = src;
      box.insertBefore(img, first);
      snaps.push(img);
    });
    const TILT = [-2.5, 4.5, -5.5, 2.5, -3.5, 5];
    snaps.forEach((img, i) => img.style.setProperty("--r", TILT[i % TILT.length] + "deg"));
    let order = snaps.slice(), busy = false; // order[0] is on top
    const place = () => order.forEach((img, k) => {
      img.style.setProperty("--pos", k);
      img.style.zIndex = String(order.length - k);
      img.classList.toggle("is-top", k === 0);
    });
    place();
    if (snaps.length < 2) { box.disabled = true; return; }
    if (hint && P.photosHint) { setText("pf-snaps-hint-text", P.photosHint); hint.hidden = false; }
    box.addEventListener("click", () => {
      if (busy) return;
      const top = order[0];
      order = order.slice(1).concat(top);
      if (hint) hint.hidden = true; // she has found it
      if (reduceMotion.matches) { place(); return; }
      busy = true;
      top.classList.remove("is-top");
      top.classList.add("is-flicking");
      setTimeout(() => { place(); top.classList.remove("is-flicking"); busy = false; }, 300);
    });
  })();

  // ---- the days of us, from CONFIG.profile.usSince ----
  // Counted from her own midnight on that day. The number rolls up from nothing the first time the
  // counter comes into view; the small line under it ticks every second.
  (function days() {
    const box = $("pf-days"), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(P.usSince || "").trim());
    if (!box || !m) return;
    const start = new Date(+m[1], +m[2] - 1, +m[3]);
    if (Date.now() < start.getTime()) return;
    const num = $("pf-days-n"), unit = $("pf-days-unit"), clock = $("pf-days-clock");
    const L = P.daysClock || ["hr", "min", "sec"], pad = v => String(v).padStart(2, "0");
    const nice = start.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    setText("pf-days-note", String(P.daysNote || "").replace("{date}", nice));
    let rolling = false;
    function tick() {
      let s = Math.floor((Date.now() - start.getTime()) / 1000);
      const d = Math.floor(s / 86400); s -= d * 86400;
      const h = Math.floor(s / 3600); s -= h * 3600;
      const mi = Math.floor(s / 60); s -= mi * 60;
      clock.textContent = h + " " + L[0] + " \u00b7 " + pad(mi) + " " + L[1] + " \u00b7 " + pad(s) + " " + L[2];
      unit.textContent = d === 1 ? P.daysUnitOne : P.daysUnit;
      if (!rolling) num.textContent = String(d);
      return d;
    }
    box.hidden = false;
    const total = tick();
    setInterval(tick, 1000);
    if (reduceMotion.matches || !("IntersectionObserver" in window) || total < 2) return;
    rolling = true;
    num.textContent = "0";
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now(), T = 1700;
      (function step(t) {
        const k = Math.min(1, (t - t0) / T);
        num.textContent = String(Math.round(total * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step); else { rolling = false; tick(); }
      })(t0);
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(box);
  })();

  // ---- my why: a jar of folded notes (CONFIG.profile.whyNotes) ----
  // Each tap shakes the jar and a note comes up out of it and unfolds; every note comes out once
  // before any comes round again. The note goes away with its x, Escape, or a tap anywhere else.
  (function why() {
    const wrap = $("pf-why"), jar = $("pf-jar"), note = $("pf-why-note"), text = $("pf-why-text"), close = $("pf-why-close");
    if (!wrap || !jar) return;
    const notes = (P.whyNotes || []).map(String).filter(t => t.trim());
    if (!notes.length) { wrap.hidden = true; return; }
    setText("pf-why-cap", P.whyTitle);
    jar.setAttribute("aria-label", P.whyTap || P.whyTitle || "");
    close.setAttribute("aria-label", P.whyClose || "");
    let bag = [], last = "";
    function draw() {
      if (!bag.length) {
        bag = notes.slice();
        for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
        if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop()); // never the same one twice running
      }
      return (last = bag.pop());
    }
    const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    jar.addEventListener("click", () => {
      text.textContent = draw();
      note.hidden = false;
      replay(note, "is-out");
      replay(jar, "is-shaking");
    });
    const hide = () => { note.hidden = true; };
    close.addEventListener("click", () => { hide(); jar.focus(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !note.hidden) { hide(); jar.focus(); } });
    document.addEventListener("click", e => { if (!note.hidden && !wrap.contains(e.target)) hide(); });
  })();

  // ---- her details ----
  let current = null; // the last profile we were given, so an edit can send only what changed

  function paint(r) {
    current = r.account;
    const a = r.account;
    setText("pf-name", a.displayName || a.username || "");
    $("pf-name-input").value = a.displayName || a.username || "";

    const moodImg = $("pf-mood-img");
    if (a.moodFile) { moodImg.src = a.moodFile; moodImg.hidden = false; } else { moodImg.hidden = true; }
    setText("pf-mood-text", a.moodLabel || a.moodId || "");
    document.querySelectorAll(".pf-moodbtn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === a.moodId)));

    const av = $("pf-avatar");
    if (a.avatar) { av.src = a.avatar; } else { av.closest(".pf-badge").hidden = true; }

    if (a.created) {
      const d = new Date(a.created);
      setText("pf-since", isNaN(d) ? "" : P.sinceLabel + " " + d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }));
    }
    paintSecret(r);
  }

  // The word, or an honest note that this device cannot know it. Hidden until she asks either way.
  // Where it cannot be known, the value carries the whole sentence and the words on either side of
  // it step out of the way - otherwise the line would read "our word is only you know this one".
  let secretShown = false;
  function paintSecret(r) {
    const val = $("pf-secret-val"), toggle = $("pf-secret-toggle");
    const lead = $("pf-secret-lead"), tail = $("pf-secret-tail");
    if (!r.remembered) {
      lead.hidden = true;
      tail.hidden = true;
      val.textContent = P.secretUnknown;
      val.classList.add("is-unknown");
      val.classList.remove("is-masked");
      toggle.hidden = true;
      return;
    }
    lead.hidden = false;
    tail.hidden = false;
    val.classList.remove("is-unknown");
    toggle.hidden = false;
    toggle.lastChild.textContent = secretShown ? P.secretHide : P.secretShow;
    toggle.classList.toggle("is-on", secretShown);   // the eye on it opens and closes
    val.textContent = secretShown ? r.secret : "•".repeat(Math.max(6, Math.min(14, r.secret.length)));
    val.classList.toggle("is-masked", !secretShown);
  }

  function load() {
    return Profile.read().then(r => {
      if (!r.ok) { show(P.saveFailed); return null; }
      paint(r);
      return r;
    });
  }

  // Revealing runs an animation on the value itself: the word is let out left to right rather than
  // appearing all at once. The class comes off again at the end so the next reveal replays it, and
  // the forced reflow restarts it if she toggles faster than the animation runs.
  const letOut = el => { el.classList.remove("is-revealing"); void el.offsetWidth; el.classList.add("is-revealing"); };
  $("pf-secret-val").addEventListener("animationend", e => {
    if (e.animationName === "pf-letout") e.target.classList.remove("is-revealing");
  });
  $("pf-secret-toggle").addEventListener("click", () => {
    secretShown = !secretShown;
    Profile.read().then(r => {
      if (!r.ok) return;
      paintSecret(r);
      if (secretShown) letOut($("pf-secret-val"));
    });
  });

  // a button of the page: a round chip with a little drawing that says what it does, then the words. Constant markup only.
  function face(id, words, icon) {
    const ICONS = {
      pen: '<path class="i-go" d="M5 15.6 14.7 5.9a2 2 0 0 1 2.9 2.9L7.9 18.5 4 19.4Z"/><path class="i-line" pathLength="1" d="M11.5 19.6H20"/>',
      mood: '<g class="i-go"><circle cx="12" cy="12" r="8.4"/><path class="i-eye" d="M9 9.2V10.8"/><path class="i-wink" d="M15 9.2V10.8"/><path d="M8.2 14C9.6 16.6 14.4 16.6 15.8 14"/></g>',
      key: '<g class="i-go"><circle cx="8" cy="12" r="3.9"/><path d="M11.9 12H20.4M17.2 12V15.2M20.4 12V14.4"/></g>',
      eye: '<g class="i-lid"><path d="M3 12C6.2 6.6 17.8 6.6 21 12C17.8 17.4 6.2 17.4 3 12Z"/><circle cx="12" cy="12" r="2.6"/></g><path class="i-shut" d="M3.6 11C7 15.6 17 15.6 20.4 11M7 14.2 5.6 16.6M12 14.9V17.6M17 14.2 18.4 16.6"/>'
    };
    const btn = $(id), chip = document.createElement("span"), said = document.createElement("span");
    chip.className = "pf-ic"; chip.setAttribute("aria-hidden", "true");
    chip.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS[icon] + '</svg><svg class="i-x" viewBox="0 0 24 24"><path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5"/></svg>';
    said.textContent = words || "";
    btn.dataset.icon = icon;
    btn.replaceChildren(chip, said);
  }

  // tapping the word itself does what its button does. The button stays the real control (keyboard, screen readers);
  // this is only the shortcut a hand expects.
  [["pf-name", "pf-name-edit"], ["pf-mood-img", "pf-mood-edit"], ["pf-mood-text", "pf-mood-edit"], ["pf-secret-val", "pf-secret-toggle"]].forEach(([word, btn]) => {
    $(word).classList.add("pf-tap");
    $(word).addEventListener("click", () => { if (!$(btn).hidden) $(btn).click(); });
  });

  // saved: the button shrinks to a tick for a moment, and the thing that changed gives a little hop
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const pause = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));
  function ticked(btn) {
    if (calm.matches || !S.Motion) return Promise.resolve();
    return S.Motion.morph(btn, () => { btn.textContent = ""; btn.classList.add("is-done"); }).then(() => pause(420));
  }
  function hop(...ids) {
    if (calm.matches) return;
    ids.forEach(id => $(id).animate([{ translate: "0 0" }, { translate: "0 -10px", offset: .36 }, { translate: "0 0", offset: .7 }, { translate: "0 -2px", offset: .85 }, { translate: "0 0" }], { duration: 460, easing: "ease-out" }));
  }

  // the button that opens something, and the thing it opens: the button says which way it is (its drawing hands over
  // to a cross, style.css), however the thing came to open or close
  function opens(btn, what) {
    const say = () => btn.setAttribute("aria-expanded", String(!what.hidden));
    new MutationObserver(say).observe(what, { attributes: true, attributeFilter: ["hidden"] });
    say();
  }
  opens($("pf-name-edit"), $("pf-nameform"));
  opens($("pf-mood-edit"), $("pf-mood-pick"));
  opens($("pf-secret-change"), $("pf-secretform"));

  // ---- editing: name ----
  const nameForm = $("pf-nameform");
  $("pf-name-edit").addEventListener("click", () => {
    const open = !nameForm.hidden;
    nameForm.hidden = open;
    if (!open) $("pf-name-input").focus();
  });
  nameForm.addEventListener("submit", e => {
    e.preventDefault();
    const v = $("pf-name-input").value.trim();
    if (!v) { show(P.nameTooShort); return; }
    busy($("pf-name-save"), true);
    clearMsg();
    Api.updateProfile({ displayName: v }).then(r => {
      busy($("pf-name-save"), false, P.secretSave);
      if (!r.ok) { show(P.saveFailed); return; }
      ticked($("pf-name-save")).then(() => { nameForm.hidden = true; busy($("pf-name-save"), false, P.secretSave); return load(); }).then(() => hop("pf-name"));
    });
  });

  // ---- editing: mood, from the same five she chose at sign-up ----
  const pick = $("pf-mood-pick");
  pick.replaceChildren(...(S.MOODS || []).map(m => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pf-moodbtn"; b.dataset.id = m.id;
    b.setAttribute("aria-label", m.label); b.setAttribute("aria-pressed", "false");
    if (m.file) {
      const img = document.createElement("img");
      img.dataset.src = m.file; img.alt = ""; img.width = 56; img.height = 56; img.decoding = "async";
      b.append(img);
    } else { b.textContent = m.emoji || m.label; }
    const name = document.createElement("span"); name.className = "pf-moodname"; name.textContent = m.label;
    b.append(name);
    return b;
  }));
  $("pf-mood-edit").addEventListener("click", () => {
    pick.hidden = !pick.hidden;
    // the gifs are a megabyte between them, so they are fetched the first time she opens this, not with the page
    pick.querySelectorAll("img[data-src]").forEach(i => { i.src = i.dataset.src; delete i.dataset.src; });
    if (!pick.hidden) { const f = pick.querySelector("[aria-pressed='true']") || pick.querySelector(".pf-moodbtn"); if (f) f.focus(); }
  });
  pick.addEventListener("click", e => {
    const b = e.target.closest(".pf-moodbtn"); if (!b) return;
    clearMsg();
    const was = pick.querySelector("[aria-pressed='true']");
    const mark = on => pick.querySelectorAll(".pf-moodbtn").forEach(x => x.setAttribute("aria-pressed", String(x === on)));
    mark(b);   // the marker slides to her choice at once (js/motion.js), and goes back if it did not save
    Promise.all([Api.updateProfile({ mood: b.dataset.id }), pause(520)]).then(([r]) => {
      if (!r.ok) { mark(was); show(P.saveFailed); return; }
      pick.hidden = true;
      load().then(() => hop("pf-mood-img", "pf-mood-text"));
    });
  });

  // ---- editing: the secret word ----
  const secForm = $("pf-secretform");
  $("pf-secret-change").addEventListener("click", () => {
    const open = !secForm.hidden;
    secForm.hidden = open;
    if (!open) $("pf-secret-input").focus();
  });
  secForm.addEventListener("submit", e => {
    e.preventDefault();
    const v = $("pf-secret-input").value;
    if (!v.trim()) { show(P.secretTooShort); return; }
    busy($("pf-secret-save"), true);
    clearMsg();
    Api.changeSecret(v).then(r => {
      busy($("pf-secret-save"), false, P.secretSave);
      if (!r.ok) { show(P.saveFailed); return; }
      ticked($("pf-secret-save")).then(() => {
        secForm.hidden = true;
        busy($("pf-secret-save"), false, P.secretSave);
        $("pf-secret-input").value = "";
        secretShown = false;
        show(P.secretSaved);
        return load();
      }).then(() => hop("pf-secret-val"));
    });
  });

  function busy(btn, on, label) {
    btn.disabled = on;
    btn.classList.remove("is-done");
    if (on) { btn.setAttribute("aria-busy", "true"); btn.textContent = P.saving; }
    else { btn.removeAttribute("aria-busy"); btn.textContent = label || P.secretSave; }
  }

  // ---- the tilt ----
  // Only her photo answers the pointer: --rx/--ry/--mx/--my are set here and style.css applies them
  // to the print on top of the stack alone, so it shifts while the stack, the stamp and every
  // written word stay still. Leaning the whole card took the text with it and read as the page being
  // crooked. Pointer only: this is a flourish, never a way in, and everything is readable at rest.
  (function tilt() {
    if (reduceMotion.matches) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return; // no hover on a phone
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    const MAX = 7; // degrees; past about 8 the text starts to swim
    function frame() {
      raf = 0;
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12; // ease, so a flicked pointer does not snap it
      card.style.setProperty("--rx", (-cy * MAX).toFixed(3) + "deg");
      card.style.setProperty("--ry", (cx * MAX).toFixed(3) + "deg");
      card.style.setProperty("--mx", cx.toFixed(4));
      card.style.setProperty("--my", cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(frame);
    }
    function aim(e) {
      const r = card.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      if (!raf) raf = requestAnimationFrame(frame);
    }
    addEventListener("pointermove", aim, { passive: true });
    addEventListener("pointerleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(frame); });
    card.classList.add("is-tilting");
  })();

  load();
})();
