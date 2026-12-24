// Shared helpers used by every page: storage, progress, ?reset=1, theme toggle.
// Classic script (no modules, so it works from file://); everything is exposed on window.Surprise.
(function () {
  const S = window.Surprise = window.Surprise || {};

  // ---- storage: every read/write is try/catch'd (private mode, blocked storage, bad JSON) ----
  const Store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); return true; } catch (e) { return false; } },
    getJSON(key, fallback) { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; } },
    setJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } }
  };
  S.Store = Store;

  // every key the site owns. `theme` is deliberately NOT in RESET_KEYS: it is a preference, not progress.
  //   surprise-account  the stand-in for the server's Account row (her profile + secret word + progress copy + reply);
  //                     written only by js/api.js's local driver, cleared only by a full reset
  //   surprise-session  this device is logged in: { v:1, token, ts } (in Phase B `token` is the server's session token)
  //   surprise-schema   data-layout version (SCHEMA); a mismatch wipes the old keys once, see the migration below
  //   surprise-mail     the stand-in for the server's Messages tab and his admin sessions; local driver only. Not in
  //                     RESET_KEYS: like the server, his mail outlives her account (deleteAccount drops only hers)
  //   surprise-admin    HIS admin page is signed in on this device: { v:1, token, ts }. Kept apart from her session so
  //                     neither can be sent in place of the other; not in RESET_KEYS, her resets are not his sign-out
  const KEYS = { signup: "surprise-signup", reply: "surprise-reply", pending: "surprise-pending-sends", muted: "surprise-muted", progress: "surprise-progress", music: "surprise-music", inboxSeen: "surprise-inbox-seen", letterSeen: "surprise-letter-seen", remember: "surprise-remember", account: "surprise-account", session: "surprise-session", avatar: "surprise-avatar", schema: "surprise-schema", mail: "surprise-mail", adminSession: "surprise-admin", unread: "surprise-unread", theme: "theme" };
  //   surprise-unread    the last known count of letters from him she has not opened (the badge); see Inbox below.
  //   surprise-inbox-seen  retired - the badge no longer works from one "seen" flag. Kept in RESET_KEYS so a reset
  //                        still clears it off devices that carry it.
  S.KEYS = KEYS;
  const RESET_KEYS = [KEYS.signup, KEYS.reply, KEYS.pending, KEYS.progress, KEYS.inboxSeen, KEYS.letterSeen, KEYS.remember, KEYS.account, KEYS.session, KEYS.avatar, KEYS.unread];
  const SCHEMA = "2";

  // ---- reset: ?reset=1 OR #reset (also #reset=1) clears everything except `theme`. A hash is never sent to the server,
  // so it survives a dev server that strips the query. Runs here, before anything reads storage, on every page.
  // The flag is then stripped with replaceState so a reload does not wipe her progress again.
  let resetting = false; // set by reset(), so a page teardown cannot write cleared state straight back
  function clearAll() { RESET_KEYS.forEach(k => Store.remove(k)); }
  function hasResetFlag() {
    return /(?:^|[?&])reset=1(?:&|$)/.test(location.search) || /^#reset(?:=1)?$/.test(location.hash);
  }
  function stripResetFlag() {
    try {
      const q = location.search.replace(/([?&])reset=1(?:&|$)/, (m, lead) => (m.slice(-1) === "&" ? lead : "")).replace(/[?&]$/, "");
      const hash = /^#reset(?:=1)?$/.test(location.hash) ? "" : location.hash;
      history.replaceState(history.state, "", location.pathname + q + hash);
    } catch (e) { /* replaceState blocked: a reload would wipe again, nothing more to do */ }
  }
  S.reset = function () { // console helper: Surprise.reset(), then reload
    resetting = true; clearAll(); Store.set(KEYS.schema, SCHEMA);
    return "surprise-kit: cleared (theme kept). Reload the page.";
  };
  if (hasResetFlag()) { clearAll(); stripResetFlag(); }
  // Typing #reset while already on that page is a hash change, not a navigation, so nothing above
  // re-runs and it looks broken (QA). Catch it and reload so the flag is honoured from the top.
  addEventListener("hashchange", () => {
    if (!hasResetFlag()) return;
    resetting = true; clearAll(); stripResetFlag(); location.reload();
  });

  // ---- schema migration: the build before Phase 5 has no secret word and an old `yes:true` that would skip the
  // proposal, so it cannot be converted. On a missing/older schema value, wipe the old keys ONCE (keeping `theme` and
  // the mute preference), then stamp the version. She has not received the site yet, so nothing real is lost.
  if (Store.get(KEYS.schema, null) !== SCHEMA) {
    [KEYS.signup, KEYS.reply, KEYS.pending, KEYS.progress, KEYS.inboxSeen, KEYS.account, KEYS.session].forEach(k => Store.remove(k));
    Store.set(KEYS.schema, SCHEMA);
  }

  // ---- progress: which pages are unlocked. proposal after a finished sign-up/login; letter after `accepted` (Yes);
  // memories + inbox after the reply.
  const PAGES = ["memories", "inbox", "profile"];                     // the pages the header nav knows
  // "letter" has no page of its own any more - it is delivered as an overlay on memories.html - but it stays a
  // flag, because it is still the milestone between saying Yes and writing the reply, and accounts already
  // carry it. Saying Yes unlocks memories; the reply unlocks inbox.
  // "profile" is in the flow so the nav and the guard know it, and it unlocks with the reply alongside
  // inbox - her card is part of the arrived-at site, not something she meets before the letter.
  const FLOW = ["proposal", "letter", "memories", "inbox", "profile"]; // everything with an unlock flag
  const LANDING = ["memories", "proposal"];                           // furthest first; inbox is a side page, never a landing target
  const Progress = {
    // { proposal, letter, memories, inbox, accepted } - always all five booleans
    read() {
      const p = Store.getJSON(KEYS.progress, null), out = {};
      FLOW.concat("accepted").forEach(k => { out[k] = !!(p && typeof p === "object" && p[k] === true); });
      return out;
    },
    // unlock one page. Compat: the current index/letter pages still call unlock("letter") / unlock("memories") directly.
    unlock(page) {
      if (FLOW.indexOf(page) < 0) return false;
      const p = Progress.read(); p[page] = true;
      return Store.setJSON(KEYS.progress, p);
    },
    isUnlocked(page) {
      if (FLOW.indexOf(page) < 0) return false;
      const p = Progress.read();
      // Her card opens with the inbox: one reply earns both. Progress saved before the profile tab
      // existed carries only `inbox`, and the server never learns "profile" at all, so deriving it
      // here heals both cases everywhere at once - the nav lock, the guard, and the click blocker.
      if (page === "profile") return p.profile === true || p.inbox === true;
      return p[page] === true;
    },
    // Yes was pressed: sets `accepted` and opens the letter AND memories, because the letter is now
    // delivered on the memories page. Without memories here, furthest() would send her back to the proposal.
    accept() { const p = Progress.read(); p.accepted = true; p.letter = true; p.memories = true; return Store.setJSON(KEYS.progress, p); },
    isAccepted() { return Progress.read().accepted === true; },
    // the last page she unlocked ("memories" | "letter" | "proposal"), or null; used to send her onward after login
    furthest() { const p = Progress.read(); return LANDING.find(k => p[k]) || null; },
    // replace local progress with a copy (e.g. the server's, after login on a new device); junk is ignored
    apply(obj) {
      const p = {};
      FLOW.concat("accepted").forEach(k => { p[k] = !!(obj && typeof obj === "object" && obj[k] === true); });
      return Store.setJSON(KEYS.progress, p);
    }
  };
  S.Progress = Progress;

  // ---- session: this device is logged in. Kept apart from the account (which stands in for the server) so Phase A
  // mirrors Phase B. "Not me / start fresh" clears only the session.
  const Session = {
    get() { const s = Store.getJSON(KEYS.session, null); return s && typeof s === "object" ? s : null; },
    isActive() { return !!Session.get(); },
    start(token) { return Store.setJSON(KEYS.session, { v: 1, token: token || null, ts: Date.now() }); },
    clear() { return Store.remove(KEYS.session); }
  };
  S.Session = Session;

  // ---- which page is this? "proposal" | "login" | "letter" | "memories" | "inbox", or null (index.html, anything else).
  // Works for memories.html, /memories.html and extensionless /memories hosting, and for any href (pass a pathname).
  const KNOWN = FLOW.concat("login");
  function pageOf(pathname) {
    let seg = String(pathname || "").split("/").pop();
    try { seg = decodeURIComponent(seg); } catch (e) { /* keep raw */ }
    seg = seg.replace(/\.html?$/i, "");
    return KNOWN.indexOf(seg) >= 0 ? seg : null;
  }
  const currentPage = () => pageOf(location.pathname);

  // ---- inbox "unread": how many letters from him she has not opened yet. The truth is the account's (each mail's
  // readAt, via Api.getMessages), so it is the same number on every device. The last answer is kept in storage so
  // the badge paints at once on the next page instead of popping in after a network round trip, and sync() then
  // corrects it. The love note is never counted: she has read it - she wrote back to it.
  const Inbox = {
    count() { const n = Math.floor(Number(Store.get(KEYS.unread, 0))); return n > 0 ? n : 0; },
    hasUnread() { return Inbox.count() > 0; },
    set(n) { Store.set(KEYS.unread, String(Math.max(0, Math.floor(Number(n) || 0)))); if (S.Chrome) S.Chrome.refresh(); },
    // Ask the account. Quietly does nothing without a session, before the inbox is open, without js/api.js, or on the
    // inbox page itself (js/inbox.js reads the same list and calls set() from it).
    sync() {
      if (!S.Api || !S.Api.getMessages || !Session.isActive() || !Progress.isUnlocked("inbox") || currentPage() === "inbox") {
        return Promise.resolve();
      }
      return S.Api.getMessages().then(r => {
        if (!r || !r.ok || !Array.isArray(r.messages)) return;
        Inbox.set(r.messages.filter(m => m.direction === "to-her" && !m.readAt).length);
        document.dispatchEvent(new CustomEvent("surprise:mail", { detail: r.messages }));   // js/present.js listens
      });
    }
  };
  S.Inbox = Inbox;

  // ---- profile: everything a profile view needs, gathered from the account and from this device ----
  // The secret word is the interesting part, and the honest answer is that the server CANNOT supply it.
  // It is kept there only as a salted one-way hash, so it cannot be read back by anyone, including us.
  // What can be shown is what this laptop remembers - the copy "Remember me on this laptop" keeps - so
  // the word appears on her own device and nowhere else. `remembered` says which case a view is in, so
  // it never has to guess from an empty string, and the view can say something warm on a device that
  // does not know rather than looking broken.
  const Profile = {
    // the word as this device remembers it, or null
    secretHere() {
      const r = Store.getJSON(KEYS.remember, null);
      const w = r && typeof r === "object" ? String(r.secret || "") : "";
      return w || null;
    },
    // the picture she chose: her own upload wins over a stock avatar
    avatarOf(iconId) {
      const own = Store.get(KEYS.avatar, "");
      if (iconId === "custom") return own || null;
      const hit = (S.ICONS || []).find(i => i.id === iconId);
      return hit ? hit.file : (own || null);
    },
    moodOf(id) { return (S.MOODS || []).find(m => m.id === id) || null; },
    // -> Promise<{ ok, remembered, secret, account }>; { ok:false, error } if the account cannot be read
    read() {
      const api = S.Api;
      if (!api || !api.getProfile) return Promise.resolve({ ok: false, error: "unavailable" });
      return api.getProfile().then(r => {
        if (!r || !r.ok) return { ok: false, error: (r && r.error) || "network" };
        const p = r.profile || {}, mood = Profile.moodOf(p.mood), secret = Profile.secretHere();
        return {
          ok: true,
          remembered: !!secret, // false = this device cannot show the word, and neither can anything else
          secret: secret,
          account: {
            username: p.username || "",             // the name she signs in with; never changes here
            displayName: p.displayName || p.username || "", // the name on her card, which she can change
            moodId: p.mood || null,
            moodLabel: mood ? mood.label : null,
            moodFile: mood ? (mood.file || null) : null,
            iconId: p.iconId || null,
            avatar: Profile.avatarOf(p.iconId),
            accepted: p.accepted === true,
            progress: p.progress || {},
            reply: p.reply || null,
            created: Number(p.created) || 0 // 0 when unknown; an older account row may not carry it
          }
        };
      });
    }
  };
  S.Profile = Profile;

  // ---- page guards: a page file calls Surprise.Guard.require("memories") on load ----
  // Rules (flag-based; the "accepted" flag is never inferred from old data):
  //   proposal  needs a finished sign-up or login (its unlock flag)  -> else index.html (which shows sign-up or login)
  //   memories  needs `accepted` (Yes) - the letter is delivered there -> else proposal.html if open, else index.html
  //   inbox     needs the reply (a saved reply heals a missing flag)    -> else memories.html / proposal.html / index.html
  //   login     the one page that is for logged-OUT visitors: logged in -> her furthest page; no account -> index.html
  // The target is never the page itself, so there is no loop: each fallback is strictly "earlier" in the flow
  // (memories -> letter -> proposal -> index), and index.html and login's onward target are never guarded by a
  // later rule that points back.
  const HREF = p => p + ".html";
  const Guard = {
    // where she belongs when she is NOT allowed on `page`: the furthest open page, or index.html
    onward() { const f = Progress.furthest(); return f ? HREF(f) : "index.html"; },
    target(page) {
      if (page === "login") {
        if (Session.isActive() && Progress.furthest()) return Guard.onward();
        if (!Store.getJSON(KEYS.account, null)) return "index.html";
        return null;
      }
      if (FLOW.indexOf(page) < 0 || Progress.isUnlocked(page)) return null;
      if (page === "proposal") return "index.html";
      // memories: saying Yes is enough, because the letter is waiting there. "letter" is kept as an alias so an
      // older link or a saved flag still resolves somewhere real.
      if (page === "memories" || page === "letter") {
        if (!Progress.isAccepted()) return Progress.isUnlocked("proposal") ? "proposal.html" : "index.html";
        Progress.unlock("letter"); Progress.unlock("memories");
        return null;
      }
      // inbox + profile: both wait for the reply. Two things can prove it: this device holding a copy,
      // or the inbox flag, which comes down with the profile after signing in somewhere new. Without
      // that second test her own card would be locked on her phone even though she had written back.
      const rep = Store.getJSON(KEYS.reply, null);
      if ((rep && typeof rep === "object") || Progress.isUnlocked("inbox")) {
        Progress.unlock("inbox"); Progress.unlock("profile");
        return null;
      }
      return Progress.isAccepted() ? "memories.html" : (Progress.isUnlocked("proposal") ? "proposal.html" : "index.html");
    },
    // true = stay; false = she is being redirected (location.replace, so the guarded URL isn't left in history)
    require(page) {
      const to = Guard.target(page);
      if (!to) return true;
      if (pageOf(to) === page) return true; // belt and braces against a loop
      location.replace(to);
      return false;
    }
  };
  S.Guard = Guard;

  // ---- theme toggle (colorful <-> minimal neutral); with no saved choice the CSS follows the system setting ----
  // binds whichever of the floating #theme (index.html) / header #hdr-theme exists on this page
  const root = document.documentElement;
  const tbtns = ["theme", "hdr-theme"].map(id => document.getElementById(id)).filter(Boolean);
  const sysDark = matchMedia("(prefers-color-scheme: dark)");
  const t = Store.get(KEYS.theme, null);
  if (t === "light" || t === "dark") root.dataset.theme = t;
  if (tbtns.length) {
    const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : sysDark.matches;
    const paint = () => { const d = isDark(); tbtns.forEach(b => { b.textContent = d ? "\u2600" : "\u263E"; b.setAttribute("aria-pressed", d); }); };
    tbtns.forEach(b => b.addEventListener("click", () => {
      root.dataset.theme = isDark() ? "light" : "dark";
      Store.set(KEYS.theme, root.dataset.theme);
      paint();
    }));
    sysDark.addEventListener("change", paint);
    paint();
  }

  // ---- shared chrome: header / footer wiring, locked nav, fade-on-navigate ----
  // Everything is guarded by element lookups, so on index.html (no header) it quietly does nothing.
  const FADE_MS = 200; // matches `body.page-leaving` in style.css
  // A page that sends her straight on (a guard's redirect) cuts the page turn short, and the browser then rejects
  // the turn's promises. Nothing waits on them, so they are caught here instead of landing in the console as errors.
  ["pageswap", "pagereveal"].forEach(type => addEventListener(type, e => {
    const vt = e.viewTransition;
    if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach(p => { if (p) p.catch(() => {}); });
  }));
  const reduceMotionQ = matchMedia("(prefers-reduced-motion: reduce)");
  const siteCfg = () => (S.CONFIG && S.CONFIG.site) || {};
  const byId = id => document.getElementById(id);
  const navLinks = () => PAGES.map(p => ({ page: p, el: byId("nav-" + p) })).filter(x => x.el);
  let leaving = false, hintTimer = 0, footerSaved = null;

  const Chrome = {
    // repaint everything that depends on progress / current page / unread; safe to call any time
    refresh() {
      const c = siteCfg(), cur = currentPage(), labels = c.labels || {};
      navLinks().forEach(({ page, el }) => {
        // only when it changes: js/motion.js has split the word into letters, and this runs again and again
        if (c.nav && c.nav[page] && el.dataset.label !== c.nav[page]) el.textContent = el.dataset.label = c.nav[page];
        const here = page === cur, locked = !Progress.isUnlocked(page) && !here;
        el.classList.toggle("is-current", here);
        if (here) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
        el.classList.toggle("is-locked", locked);
        if (locked) el.setAttribute("aria-disabled", "true"); else el.removeAttribute("aria-disabled");
      });
      const inboxBtn = byId("hdr-inbox"), badge = byId("hdr-inbox-badge");
      if (inboxBtn) {
        const lockedInbox = !Progress.isUnlocked("inbox") && cur !== "inbox";
        if (lockedInbox) inboxBtn.setAttribute("aria-disabled", "true"); else inboxBtn.removeAttribute("aria-disabled");
        const n = Inbox.count(), unread = !lockedInbox && cur !== "inbox" && n > 0;
        if (badge) { badge.hidden = !unread; badge.textContent = unread ? (n > 9 ? "9+" : String(n)) : ""; }
        const lab = unread ? labels.inboxNew : labels.inbox;
        if (lab) inboxBtn.setAttribute("aria-label", lab.replace("{n}", String(n)));
      }
    },
    // gentle "why can't I click this" note: shown briefly in the footer line (an existing styled, aria-live slot)
    hint(page) {
      const el = byId("site-footer-text"), c = siteCfg(), msg = c.locked && c.locked[page];
      if (!el || !msg) return;
      if (footerSaved === null) footerSaved = el.textContent;
      el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
      el.textContent = msg;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { el.textContent = footerSaved; footerSaved = null; }, 3500);
    },
    // fade the page out, then go (immediately under reduced motion, which keeps .page-leaving at opacity 1)
    go(href) {
      if (leaving) return;
      leaving = true;
      // where the browser can turn the page itself (@view-transition in style.css), it does that instead of the fade
      const turn = "onpageswap" in window && !reduceMotionQ.matches;
      if (!turn) document.body.classList.add("page-leaving");
      const delay = reduceMotionQ.matches || turn ? 0 : FADE_MS;
      setTimeout(() => { location.assign(href); }, delay);
      // if we are still here a few seconds later (blocked / failed navigation), never stay faded out
      setTimeout(() => Chrome.restore(), delay + 4000);
    },
    restore() { leaving = false; if (document.body) document.body.classList.remove("page-leaving"); }
  };
  S.Chrome = Chrome;

  function onLinkClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    let u;
    try { u = new URL(a.getAttribute("href"), location.href); } catch (err) { return; }
    // locked pages never navigate, however she got to the link (nav, header envelope, any future link)
    const page = pageOf(u.pathname);
    if (page && FLOW.indexOf(page) >= 0 && u.origin === location.origin && !Progress.isUnlocked(page) && page !== currentPage()) {
      e.preventDefault(); Chrome.hint(page); return;
    }
    const tgt = a.getAttribute("target");
    if ((tgt && tgt !== "_self") || a.hasAttribute("download")) return;
    if (u.protocol !== location.protocol || u.origin !== location.origin) return; // external, mailto:, javascript: ...
    if (u.hash && u.href.split("#")[0] === location.href.split("#")[0]) return;   // in-page anchor
    e.preventDefault();
    Chrome.go(u.href);
  }

  function initChrome() {
    const c = siteCfg(), cur = currentPage();
    if (cur && c.titles && c.titles[cur]) document.title = c.titles[cur];
    const brand = byId("brand"), foot = byId("site-footer-text"), nav = document.querySelector("#site-header .hdr-nav");
    if (brand && c.brand) brand.textContent = c.brand;
    if (foot && c.footer) foot.textContent = c.footer;
    if (nav && c.labels && c.labels.pages) nav.setAttribute("aria-label", c.labels.pages);
    const th = byId("hdr-theme"); if (th && c.labels && c.labels.theme) th.setAttribute("aria-label", c.labels.theme);
    Chrome.refresh();
    window.addEventListener("storage", Chrome.refresh); // another tab unlocked something
  }
  // links work on every page (index.html has none to intercept); bfcache restore must not stay faded
  document.addEventListener("click", onLinkClick);
  window.addEventListener("pageshow", () => { Chrome.restore(); Chrome.refresh(); });

  // ---- writing to him: the form under her card on profile.html ----
  // Markup: .wr in style.css; wording: CONFIG.write. It never sends empty words - it
  // nudges instead - and never loses them: a failed send leaves them in the field. Once sent, I look glad (the pose
  // in the drawing's data-happy) and say so, with a way to write another. Needs js/api.js by the time she sends.
  const bound = new WeakSet();
  S.Compose = {
    bind(root) {
      if (!root || bound.has(root)) return;
      const q = c => root.querySelector("." + c), W = (S.CONFIG && S.CONFIG.write) || {};
      const form = q("wr-form"), text = q("wr-text"), send = q("wr-send"), msg = q("wr-msg"), sent = q("wr-sent"), again = q("wr-again"), me = q("wr-me");
      if (!form || !text || !send || !sent || !again) return;
      bound.add(root);
      const put = (c, s) => { const el = q(c); if (el) el.textContent = s || ""; };
      put("wr-label", W.label); put("wr-sent-title", W.sentTitle); put("wr-sent-text", W.sentText);
      again.textContent = W.again || ""; send.textContent = W.send || ""; text.placeholder = W.placeholder || "";
      const say = s => { if (msg) { msg.textContent = s || ""; msg.hidden = !s; } };
      const waiting = me ? me.getAttribute("src") : "", happy = me ? me.dataset.happy : "";
      if (me) me.alt = W.meWaiting || "";
      if (happy) { const pre = new Image(); pre.src = happy; } // so the glad one is there the moment she sends

      text.addEventListener("input", () => say(""));
      let sending = false;
      form.addEventListener("submit", e => {
        e.preventDefault();
        if (sending) return;
        const words = text.value.trim();
        if (!words) { say(W.empty); text.focus(); return; }
        if (!S.Api || !S.Api.sendMessage) { say(W.failed); return; }
        const M = S.Motion;   // js/motion.js; without it the words simply swap
        const label = s => { send.textContent = s || ""; };
        const ready = () => { sending = false; send.disabled = false; send.classList.remove("is-flying"); label(W.send); };
        sending = true; send.disabled = true; send.classList.add("is-flying");
        if (M) M.morph(send, () => label(W.sending)); else label(W.sending);
        S.Api.sendMessage(words).then(r => {
          // A dead session has already been sent to the sign-in by js/api.js; anything else only ever says "try again".
          if (!r || !r.ok) { ready(); say(W.failed); return false; }
          text.value = ""; say("");
          return M ? M.sent(send, W.sentTitle).then(() => true) : true;   // the button turns into a tick first
        }).then(ok => {
          if (!ok) return;
          ready();
          form.hidden = true; sent.hidden = false;
          if (me && happy) { me.src = happy; me.alt = W.meHappy || ""; }
          if (me) { me.classList.remove("is-happy"); void me.offsetWidth; me.classList.add("is-happy"); }
          again.focus({ preventScroll: true });
        });
      });
      again.addEventListener("click", () => {
        sent.hidden = true; form.hidden = false;
        if (me) { if (waiting) me.src = waiting; me.alt = W.meWaiting || ""; me.classList.remove("is-happy"); }
        text.focus();
      });
    }
  };

  // ---- drifting dust and petals (decorative #air); ONE implementation shared by the gate, sign-up and memories ----
  S.Air = {
    init() {
      const air = byId("air");
      if (!air || air.childElementCount) return;
      for (let i = 0; i < 18; i++) {
        const s = document.createElement("span"), size = 3 + Math.random() * 5, petal = i % 4 === 0;
        if (petal) { s.className = "pt"; s.style.width = s.style.height = size * 2 + "px"; } else { s.style.width = s.style.height = size / 1.6 + "px"; }
        s.style.left = Math.random() * 100 + "vw"; s.style.setProperty("--dx", (Math.random() * 16 - 8) + "vw");
        s.style.animationDuration = 16 + Math.random() * 14 + "s"; s.style.animationDelay = -Math.random() * 30 + "s";
        air.appendChild(s);
      }
    }
  };

  // ---- flowers: wherever she clicks on empty space a line-drawn flower grows and opens, and petals follow her pointer --
  // Decoration only. Both layers ignore the pointer, a click on anything she can use or read never plants one, and
  // neither ever stops a click from doing its job. Colors are the theme's own (--bloom-* and --fl-* in style.css), and
  // the growing is all CSS (.bl-*). Under reduced motion there is no trail, and a flower simply fades in and out.
  S.Bloom = (function () {
    const NS = "http://www.w3.org/2000/svg";
    const SKIP = "a, button, .pf-tap, input, textarea, select, label, summary, video, iframe, img, dialog, [contenteditable], " +
      "[role='button'], [role='tab'], [role='dialog'], p, h1, h2, h3, h4, li, .letter, .mb-sheet";
    const MAX_FLOWERS = 14, MAX_PETALS = 46, LIVE_MS = 3400, GO_MS = 900;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = a => a[Math.floor(Math.random() * a.length)];
    let layer = null, canvas = null, ctx = null, w = 0, h = 0, colors = [], line = "";

    function svg(tag, attrs, parent) {
      const e = document.createElementNS(NS, tag);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }
    // one flower in a 60 x 100 box, its stem rooted at the bottom middle; --d on each part is when it starts to grow
    function flower() {
      const f = svg("svg", { viewBox: "0 0 60 100", class: "bl-flower", "aria-hidden": "true" });
      const lean = rnd(-9, 9), top = rnd(30, 38);
      svg("path", { class: "bl-stem", pathLength: 1, d: `M30 100 C${30 + lean} 78 ${30 - lean} 58 30 ${top + 6}` }, f);
      [[-1, 76, ".35s"], [1, 63, ".47s"]].forEach(([side, y, d]) => {
        const g = svg("g", { transform: `translate(30 ${y}) scale(${side} 1)` }, f);
        svg("path", { class: "bl-leaf", style: `--d:${d}`, d: "M0 0C6-10 16-10 20-6 14-2 6 2 0 0Z" }, g);
      });
      const head = svg("g", { class: "bl-" + pick(["a", "a", "b", "c"]), transform: `translate(30 ${top}) scale(1.45) translate(-30 ${-top})` }, f);
      const petal = (d, rot, delay) => {
        const g = svg("g", { transform: `rotate(${rot} 30 ${top})` }, head);
        svg("path", { class: "bl-pet", style: `--d:${delay}s`, d }, g);
      };
      const kind = pick(["daisy", "tulip", "blossom"]);
      if (kind === "daisy") {
        for (let i = 0; i < 8; i++) petal(`M30 ${top}C26.5 ${top - 4} 27 ${top - 13} 30 ${top - 14}C33 ${top - 13} 33.5 ${top - 4} 30 ${top}Z`, i * 45, 0.7 + i * 0.04);
        svg("circle", { class: "bl-eye", style: "--d:1.05s", cx: 30, cy: top, r: 3.6 }, head);
      } else if (kind === "tulip") {
        petal(`M30 ${top + 8}C20 ${top + 8} 17 ${top - 4} 21 ${top - 11}C25 ${top - 6} 28 ${top} 30 ${top + 8}Z`, 0, 0.7);
        petal(`M30 ${top + 8}C40 ${top + 8} 43 ${top - 4} 39 ${top - 11}C35 ${top - 6} 32 ${top} 30 ${top + 8}Z`, 0, 0.76);
        petal(`M30 ${top + 8}C22 ${top + 4} 22 ${top - 9} 30 ${top - 15}C38 ${top - 9} 38 ${top + 4} 30 ${top + 8}Z`, 0, 0.86);
      } else {
        for (let i = 0; i < 5; i++) petal(`M30 ${top}C25 ${top - 4} 24.5 ${top - 11} 27.6 ${top - 12.5}L30 ${top - 10}L32.4 ${top - 12.5}C35.5 ${top - 11} 35 ${top - 4} 30 ${top}Z`, i * 72, 0.7 + i * 0.06);
        svg("circle", { class: "bl-eye", style: "--d:1s", cx: 30, cy: top, r: 2.6 }, head);
      }
      return f;
    }
    function plant(x, y) {
      const f = flower(), size = rnd(72, 112);
      f.style.cssText = `left:${x - size * 0.3}px;top:${y - size}px;width:${size * 0.6}px;height:${size}px;--tilt:${rnd(-8, 8)}deg`;
      layer.appendChild(f);
      while (layer.childElementCount > MAX_FLOWERS) layer.firstElementChild.remove();   // the oldest makes way
      setTimeout(() => { f.classList.add("is-going"); setTimeout(() => f.remove(), GO_MS); }, LIVE_MS);
    }
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.detail === 0) return;   // detail 0: a keyboard "click"
      const t = e.target;
      if (!t || !t.closest || t.closest(SKIP)) return;
      const sel = window.getSelection && getSelection();
      if (sel && String(sel).trim()) return;   // she was selecting words, not tapping
      plant(e.clientX, e.clientY);
    }

    // ---- the trail: one canvas, one animation loop that sleeps whenever there is nothing left to draw ----
    const P = [];
    let raf = 0, then = 0, last = null;
    function readColors() {
      const cs = getComputedStyle(document.documentElement);
      const get = n => cs.getPropertyValue(n).trim();
      colors = [get("--bloom-a"), get("--bloom-a"), get("--bloom-b"), get("--bloom-c")].filter(Boolean);
      line = get("--bloom-line");
      redCursor(get);
    }
    // the cursor: an ordinary arrow, and a pointing hand over anything she can press, in the seal's red
    // with a cream edge. Drawn here so it takes the theme's colours like everything else (a cursor file
    // could not). The tip of each is its hotspot, so it aims like a normal cursor. Mouse only (style.css).
    function redCursor(get) {
      const fill = get("--seal-hi"), rim = get("--paper"), edge = get("--screen");
      if (!fill || !rim || !edge) return;
      const ARROW = "M4 2.5V19.5L8.4 15.4L11.3 21.6L14.2 20.3L11.4 14.2H17.5Z";
      const HAND = "M9 2.5C8.1 2.5 7.4 3.2 7.4 4.1V12.7L6.2 11.5C5.5 10.8 4.4 10.8 3.8 11.5C3.2 12.1 3.2 13.1 3.8 13.8L8.4 19.2C9.3 20.3 10.6 21 12.1 21H15.5C18.1 21 20.1 18.9 20.1 16.4V11.6C20.1 10.7 19.4 10 18.5 10S16.9 10.7 16.9 11.6V10.8C16.9 9.9 16.2 9.2 15.3 9.2S13.7 9.9 13.7 10.8V10.2C13.7 9.3 13 8.6 12.1 8.6S10.5 9.3 10.5 10.2V4.1C10.5 3.2 9.8 2.5 9 2.5Z";
      const url = (d, px, hx, hy) => {
        const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + px + "' height='" + px + "' viewBox='0 0 24 24'>" +
          "<path d='" + d + "' fill='" + fill + "' stroke='" + edge + "' stroke-opacity='.5' stroke-width='3' stroke-linejoin='round' paint-order='stroke'/>" +
          "<path d='" + d + "' fill='none' stroke='" + rim + "' stroke-width='1.3' stroke-linejoin='round'/></svg>";
        const k = px / 24;
        return "url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\") " + Math.round(hx * k) + " " + Math.round(hy * k) + ", auto";
      };
      const root = document.documentElement;
      root.style.setProperty("--cursor", url(ARROW, 26, 4, 3));
      root.style.setProperty("--cursor-on", url(HAND, 28, 9, 3));
      root.classList.add("bl-cursor");
    }
    function fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(x, y, dx, dy) {
      const p = P.length >= MAX_PETALS ? P.shift() : {};   // the oldest is reused
      p.x = x; p.y = y; p.vx = dx * 0.02 + rnd(-0.03, 0.03); p.vy = dy * 0.02 + rnd(-0.05, 0.01);
      p.r = rnd(0, 6.283); p.vr = rnd(-0.004, 0.004); p.s = rnd(4, 7.5); p.age = 0; p.life = rnd(900, 1500);
      p.c = pick(colors) || "#fff"; p.sway = rnd(0, 6.283);
      P.push(p);
      if (!raf) { then = 0; raf = requestAnimationFrame(tick); }
    }
    function drawPetal(p, a) {
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(p.s / 10, p.s / 10);
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.bezierCurveTo(-8, 4, -6, -8, -1.5, -9.5);
      ctx.lineTo(0, -7);
      ctx.lineTo(1.5, -9.5);
      ctx.bezierCurveTo(6, -8, 8, 4, 0, 10);
      ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fill();
      if (line) { ctx.globalAlpha = a * 0.35; ctx.lineWidth = 1.2; ctx.strokeStyle = line; ctx.stroke(); }
      ctx.restore();
    }
    function tick(now) {
      const dt = then ? Math.min(50, now - then) : 16;
      then = now;
      ctx.clearRect(0, 0, w, h);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.age += dt;
        if (p.age >= p.life) { P.splice(i, 1); continue; }
        p.vy += 0.00012 * dt;   // a little weight, so they settle downwards
        p.vx *= 0.985; p.sway += dt * 0.004;
        p.x += (p.vx + Math.sin(p.sway) * 0.02) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        const k = p.age / p.life;
        drawPetal(p, Math.min(1, k * 6) * (1 - k) * 0.9);
      }
      raf = P.length ? requestAnimationFrame(tick) : 0;
    }
    function onMove(e) {
      if (!e.isPrimary || !canvas.isConnected) return;
      const x = e.clientX, y = e.clientY;
      if (!last) { last = { x, y }; return; }
      const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
      if (d > 240) { last = { x, y }; return; }   // a jump (back into the window, a new touch): no streak across it
      if (d < (e.pointerType === "touch" ? 22 : 14)) return;   // one petal per stretch of movement, not per event
      last = { x, y };
      spawn(x, y, dx, dy);
    }

    return {
      init() {
        if (layer) return;
        layer = document.createElement("div");
        layer.className = "bl-layer"; layer.setAttribute("aria-hidden", "true");
        document.body.appendChild(layer);
        document.addEventListener("click", onClick);
        canvas = document.createElement("canvas");
        canvas.className = "bl-trail"; canvas.setAttribute("aria-hidden", "true");
        ctx = canvas.getContext("2d");
        if (!ctx) return;
        readColors();
        // the colors follow the theme: the toggle sets data-theme, and with no saved choice the system decides
        new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
        sysDark.addEventListener("change", readColors);
        const motion = () => {
          if (reduceMotionQ.matches) { canvas.remove(); P.length = 0; last = null; }
          else if (!canvas.isConnected) { document.body.appendChild(canvas); fit(); }
        };
        reduceMotionQ.addEventListener("change", motion);
        motion();
        addEventListener("resize", () => { if (canvas.isConnected) fit(); });
        addEventListener("pointermove", onMove, { passive: true });
        document.documentElement.addEventListener("pointerleave", () => { last = null; });
      },
      // the trail goes where she is looking: into a modal dialog while it is open (the film), back to the page after
      host(el) {
        if (!canvas || reduceMotionQ.matches) return;
        (el || document.body).appendChild(canvas);
        last = null;
      }
    };
  })();

  // ---- doodles: little pen drawings that draw themselves once they come into view ----------------
  // <span class="dd" data-doodle="swash" aria-hidden="true"></span> anywhere on a page; the shapes live here,
  // their size, colour and drawing in style.css (.dd). Constant markup only - nothing she typed goes in.
  S.Doodle = (function () {
    const SHAPES = {
      swash: ["0 0 220 30", ["M4 21C40 7 80 4 122 12S192 27 216 8"]],
      heart: ["0 0 40 36", ["M20 33C6 22 2 15 3 9C4 3 12 1 16 5C18 7 19 9 20 11C21 8 24 3 30 3C37 4 39 12 35 19C32 24 27 28 20 33"]],
      spark: ["0 0 32 32", ["M16 2C17 11 21 15 30 16C21 17 17 21 16 30C15 21 11 17 2 16C11 15 15 11 16 2"]],
      arrow: ["0 0 60 44", ["M56 6C40 2 18 6 10 24C8 29 8 33 9 38", "M3 31L9 39L16 31"]]
    };
    return {
      init() {
        const els = document.querySelectorAll("[data-doodle]:not(.dd-on)");
        if (!els.length) return;
        const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
          if (e.isIntersecting) { e.target.classList.add("is-drawn"); io.unobserve(e.target); }
        }), { rootMargin: "0px 0px -8% 0px" }) : null;
        els.forEach(el => {
          const s = SHAPES[el.dataset.doodle];
          if (!s) return;
          el.classList.add("dd-on");
          el.innerHTML = '<svg viewBox="' + s[0] + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
            s[1].map((d, i) => '<path pathLength="1" style="--k:' + i + '" d="' + d + '"/>').join("") + "</svg>";
          if (io) io.observe(el); else el.classList.add("is-drawn");
        });
      }
    };
  })();

  // resume after a navigation: a saved record means a track was playing on the previous page
  // ---- the music panel: the Spotify playlist, reachable from every page ---------------------
  // Deliberately a player she presses herself. An embed is an iframe, so it stops on every page
  // change and will not play hidden - there is no background soundtrack to pair it with.
  const Tunes = {
    build() {
      const cfg = (S.CONFIG && S.CONFIG.music) || {};
      const embed = Tunes.spotify(cfg);
      if (!embed) return; // no playlist configured: no button, no panel

      const btn = document.createElement("button");
      btn.type = "button"; btn.id = "tunes"; btn.className = "tunes";
      btn.setAttribute("aria-label", cfg.pick || "Music");
      btn.setAttribute("aria-expanded", "false");
      btn.textContent = "♫";

      const actions = document.getElementById("hdr-actions") || document.querySelector(".hdr-actions");
      if (actions) { btn.classList.add("hdr-btn"); actions.insertBefore(btn, actions.firstChild); }
      else { btn.classList.add("tunes-float"); document.body.appendChild(btn); }

      const panel = document.createElement("div");
      panel.className = "tunes-panel"; panel.id = "tunes-panel"; panel.hidden = true;
      panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", cfg.panelTitle || "Music");
      if (cfg.panelTitle) {
        const h = document.createElement("p");
        h.className = "tunes-title"; h.textContent = cfg.panelTitle;
        panel.appendChild(h);
      }
      panel.appendChild(embed);
      document.body.appendChild(panel);

      const close = () => { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); };
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
        // she is choosing music: anything else playing on the page (the letter's song) steps aside
        if (open) document.dispatchEvent(new CustomEvent("surprise:quiet"));
      });
      document.addEventListener("click", e => {
        if (panel.hidden) return;
        if (!panel.contains(e.target) && e.target !== btn) close();
      });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { close(); btn.focus(); } });
    },

    // Accepts a share link or a bare id. Returns null when nothing is configured.
    spotify(cfg) {
      const raw = String(S.SPOTIFY_PLAYLIST || "").trim();
      if (!raw) return null;
      const m = raw.match(/playlist[/:]([A-Za-z0-9]+)/) || raw.match(/^([A-Za-z0-9]{16,})$/);
      if (!m) return null;
      const wrap = document.createElement("div");
      wrap.className = "tunes-spotify";
      const f = document.createElement("iframe");
      f.src = "https://open.spotify.com/embed/playlist/" + m[1] + "?utm_source=generator";
      f.width = "100%"; f.height = "352"; f.loading = "lazy"; f.frameBorder = "0";
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      f.setAttribute("title", cfg.panelTitle || "Spotify");
      wrap.appendChild(f);
      return wrap;
    }
  };
  S.Tunes = Tunes;

  // ---- music of our own: one song, or a few in order, with a play/pause button in the header ------------------
  // The letter's song (CONFIG.song, js/letter.js) and the songs for his newest letter (CONFIG.inboxSongs,
  // js/inbox.js). cfg: { file } or { files: [...] }, volume [0-1], fadeInMs, fadeOutMs, shuffle, and the button's
  // names `play` / `pause`. The songs play once through, each straight after the one before, in the order given (or a
  // new random order each time from the top, with shuffle: true); a file that will not play is skipped, and if none
  // will, there is no button at all.
  // A browser may refuse sound before she has touched the page: Chrome and Edge usually allow it when she arrived by
  // a click on the page before, Safari and iPhones do not. Refused, start() waits and plays on her first tap or key.
  // It steps aside (fades out and pauses) when anything else is about to make a sound: a clip opening, or the music
  // panel (both send "surprise:quiet"). The button appears beside the music one at the first play; opts.onButton is
  // told when it does. Volume is the page's to set, except on an iPhone, which plays at the phone's own.
  // Returns null when there is nothing to play.
  S.Music = function (cfg, opts) {
    cfg = cfg || {}; opts = opts || {};
    const files = (Array.isArray(cfg.files) ? cfg.files : [cfg.file]).filter(f => typeof f === "string" && f.trim());
    if (!files.length) return null;
    const num = (v, d) => (v == null || isNaN(+v) ? d : +v);
    const volume = () => Math.max(0, Math.min(1, num(cfg.volume, 0.5)));
    const audio = new Audio();
    let at = 0, ended = false, btn = null, fadeTimer = 0;
    let wanted = false;   // she is meant to be hearing it: it was started, and not paused or finished since
    // cfg.shuffle: a new order each time it starts from the top; otherwise the order given
    const order = files.slice();
    const reshuffle = () => {
      if (!cfg.shuffle) return;
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    };
    const load = i => { at = i; ended = false; audio.src = order[i]; };

    // a timer, not animation frames: those stop in a background tab, and a fade-out has to finish to pause
    function fade(to, ms, then) {
      clearInterval(fadeTimer);
      const from = audio.volume, t0 = Date.now();
      fadeTimer = setInterval(() => {
        const k = ms > 0 ? Math.min(1, (Date.now() - t0) / ms) : 1;
        audio.volume = from + (to - from) * k;
        if (k >= 1) { clearInterval(fadeTimer); if (then) then(); }
      }, 40);
    }
    function paint() {
      if (!btn) return;
      const playing = !audio.paused, label = (playing ? cfg.pause : cfg.play) || "";
      btn.classList.toggle("is-playing", playing);
      btn.setAttribute("aria-label", label); btn.title = label;
    }
    function button() {   // made at the first play, when the header is certainly there (not with opts.noButton)
      if (btn || opts.noButton) return;
      const actions = byId("hdr-actions") || document.querySelector(".hdr-actions");
      if (!actions) return;
      btn = document.createElement("button");
      btn.type = "button"; btn.id = "hdr-song"; btn.className = "hdr-btn hdr-song";
      const tunes = byId("tunes");
      actions.insertBefore(btn, tunes ? tunes.nextSibling : actions.firstChild);
      btn.addEventListener("click", () => { untilTouched(false); if (audio.paused) play(); else hush(); });
      paint();
      if (opts.onButton) opts.onButton(btn);
    }
    // from where it is, fading up; true if it is playing, false if the browser said no
    function play() {
      if (ended) { reshuffle(); load(0); }   // after the last one: from the top
      audio.volume = 0;
      let p;
      try { p = audio.play(); } catch (e) { return Promise.resolve(false); }
      return Promise.resolve(p).then(() => { wanted = true; button(); paint(); fade(volume(), num(cfg.fadeInMs, 3000)); return true; }, () => false);
    }
    function hush() { wanted = false; untilTouched(false); if (!audio.paused) fade(0, num(cfg.fadeOutMs, 1200), () => audio.pause()); }
    // waiting for her first touch: a click (a tap is one too) or a key, caught before anything else hears it. The music
    // button and this player's own button are left to do their own thing. Not every key counts as a touch to a browser
    // (Tab may not), so the waiting ends only once it is actually playing.
    function onFirstTouch(e) {
      const t = e.target;
      if (!audio.paused || (t && t.closest && t.closest("#tunes, #hdr-song"))) return;
      play().then(ok => { if (ok) untilTouched(false); });
    }
    function untilTouched(on) {
      ["click", "keydown"].forEach(type => window[on ? "addEventListener" : "removeEventListener"](type, onFirstTouch, true));
    }

    audio.preload = "metadata";   // its length and name, and that it is there; the song itself (6-12 MB) only once it plays
    ["play", "pause"].forEach(type => audio.addEventListener(type, paint));
    // the next song straight after this one; after the last, it rests (and the button plays it all again)
    audio.addEventListener("ended", () => {
      if (at < files.length - 1) { load(at + 1); audio.play().catch(() => {}); }
      else { wanted = false; ended = true; paint(); }
    });
    // a file that will not play: on to the next, carrying on if she was hearing music; none left, no button
    audio.addEventListener("error", () => {
      if (at < files.length - 1) { load(at + 1); if (wanted) audio.play().catch(() => {}); }
      else { wanted = false; untilTouched(false); if (btn) btn.hidden = true; }
    });
    // something else is about to make a sound: step aside, and do not start on a later touch either
    document.addEventListener("surprise:quiet", hush);
    reshuffle();
    load(0);

    return {
      // play now, or on her first touch if the browser will not have it yet; nothing happens if it is already playing
      start() {
        if (!audio.paused) return Promise.resolve(true);
        return play().then(ok => { if (!ok) untilTouched(true); return ok; });
      },
      hush,
      // another song in the list, playing: step 1 = the next, -1 = the one before, going round at either end
      skip(step) { load((at + step + order.length) % order.length); return play(); },
      get playing() { return !audio.paused; },
      get button() { return btn; },
      get audio() { return audio; }   // to read from (title, progress); play and pause through the calls above
    };
  };

  function init() {
    initChrome();
    S.Air.init();
    // admin.html carries data-backoffice: no music button there, nothing that marks it as her site
    if (!document.body.hasAttribute("data-backoffice")) { Tunes.build(); S.Bloom.init(); S.Doodle.init(); }
    // The badge's real count needs js/api.js, which loads after this file. Every deferred script has run by
    // DOMContentLoaded, so ask then; on a page with no inbox button there is nothing to count for.
    if (byId("hdr-inbox")) {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => Inbox.sync());
      else setTimeout(() => Inbox.sync(), 0);
    }
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
