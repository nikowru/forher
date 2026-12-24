// The small motions: what a button, a link or a choice does when she touches it. Shared by every page of hers.
// Classic script; needs js/common.js first. Everything here is a flourish: with no JS, no mouse or reduced motion
// the pages work exactly the same. How each one looks is in style.css ("the small motions").
//
//   letter roll      the words in the header roll over, letter by letter
//   ink              a button fills from the very point her pointer came in, and drains to where it left
//   selection hop    one marker slides to what she chose, and the choice gives a little jump
//   cursor ring      a ring opens round the red cursor over anything she can press
//   press            anything she presses gives a little
//   becomes sent     the send button shrinks to a tick (js/common.js, S.Compose, asks for it)
// Pure CSS, so not here: the arrow relay, the traced outline, the photo corners, plus to cross, the pen underline.
(function () {
  const S = window.Surprise;
  if (!S || document.body.hasAttribute("data-backoffice")) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const OUT = "cubic-bezier(.23,1,.32,1)";
  const PRESS = "a[href], button:not(:disabled), [role='button'], [role='tab'], label, summary, select";
  const INK = ".gate-cta, .tab, .wr-again, .p-step";
  const near = (t, sel) => (t && t.closest ? t.closest(sel) : null);

  // ---- letter roll: each letter is doubled by its own ::after (data-c) and the pair moves up together ----
  // The words themselves stay whole for a screen reader; the split copy is hidden from it.
  function roll(el) {
    const words = el.textContent;
    if (!words || el.querySelector(".rl")) return;
    const said = document.createElement("span"), show = document.createElement("span");
    said.className = "pf-sr"; said.textContent = words;
    show.className = "rl"; show.setAttribute("aria-hidden", "true");
    [...words].forEach((c, i) => {
      const s = document.createElement("span");
      s.textContent = s.dataset.c = c; s.style.setProperty("--i", i);
      show.append(s);
    });
    el.replaceChildren(said, show);
  }
  document.querySelectorAll(".hdr-link").forEach(roll);

  // ---- selection hop: the marker is the group's own ::before, placed with --hx/--hy/--hw/--hh ----
  // It follows aria-pressed / aria-selected, so the scripts that own those groups need to know nothing about it.
  function hop(box) {
    let now = null;
    const place = () => {
      if (!now || !now.isConnected) return;
      const pic = box.matches(".tabs") ? null : now.querySelector("img"), el = pic || now;
      const x = now.offsetLeft + (pic ? pic.offsetLeft + now.clientLeft : 0), y = now.offsetTop + (pic ? pic.offsetTop + now.clientTop : 0);
      const put = (k, v) => box.style.setProperty(k, v + "px");
      put("--hx", x); put("--hy", y); put("--hw", el.offsetWidth); put("--hh", el.offsetHeight);
    };
    const look = () => {
      const next = box.querySelector("[aria-pressed='true'], [aria-selected='true']");
      if (next === now) return;
      const first = !now;
      now = next;
      box.classList.toggle("has-pick", !!now);
      if (!now) return;
      place();
      if (first) requestAnimationFrame(() => box.classList.add("is-live"));   // it appears in place, and only then learns to slide
      else if (!reduce.matches) now.animate([{ translate: "0 0" }, { translate: "0 -9px", offset: .38 }, { translate: "0 0", offset: .72 }, { translate: "0 -2px", offset: .86 }, { translate: "0 0" }], { duration: 420, easing: "ease-out" });
    };
    new MutationObserver(look).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "aria-selected"] });
    let wide = box.offsetWidth;
    if ("ResizeObserver" in window) new ResizeObserver(() => {
      const shown = !wide && box.offsetWidth;   // a group that opens: the marker is already on her choice, it does not fly in
      wide = box.offsetWidth;
      if (!wide) return;
      if (shown) { box.classList.remove("is-live"); requestAnimationFrame(() => box.classList.add("is-live")); }
      place();
    }).observe(box);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    look();
  }
  document.querySelectorAll(".tabs, .su-moods, .su-icons, .pf-mood-pick").forEach(hop);

  // ---- ink, and the ring round the cursor: both start from where the pointer is ----
  const inkAt = (b, e) => {
    const r = b.getBoundingClientRect();
    b.style.setProperty("--ix", (e.clientX - r.left).toFixed(1) + "px");
    b.style.setProperty("--iy", (e.clientY - r.top).toFixed(1) + "px");
  };
  const ring = document.createElement("div");
  ring.className = "ring"; ring.setAttribute("aria-hidden", "true");
  let x = 0, y = 0, rx = 0, ry = 0, raf = 0, on = false;
  const follow = () => {
    rx += (x - rx) * .3; ry += (y - ry) * .3;
    ring.style.transform = "translate3d(" + rx.toFixed(2) + "px," + ry.toFixed(2) + "px,0)";
    raf = Math.abs(x - rx) + Math.abs(y - ry) > .2 ? requestAnimationFrame(follow) : 0;   // it sleeps once it has caught up
  };
  function open(over) {
    if (over) {
      const host = near(over, "dialog[open]") || document.body;   // a dialog covers the page: the ring goes in with her
      if (ring.parentNode !== host) host.append(ring);
      if (!on) { rx = x; ry = y; ring.style.transform = "translate3d(" + x + "px," + y + "px,0)"; }   // it opens at her tip, not where it last was
    }
    on = !!over;
    ring.classList.toggle("is-open", on);
  }
  const playful = () => mouse.matches && !reduce.matches;
  addEventListener("pointermove", e => {
    x = e.clientX; y = e.clientY;
    if (on && !raf) raf = requestAnimationFrame(follow);
  }, { passive: true });
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const ink = near(e.target, INK);
    if (ink && !ink.contains(e.relatedTarget)) inkAt(ink, e);
    if (playful()) { x = e.clientX; y = e.clientY; open(near(e.target, PRESS)); }
  });
  document.addEventListener("pointerout", e => {
    if (e.pointerType !== "mouse") return;
    const ink = near(e.target, INK);
    if (ink && !ink.contains(e.relatedTarget)) inkAt(ink, e);
    if (!e.relatedTarget) open(null);   // out of the window
  });

  // ---- press: quick on the way down, a touch slower on the way back. The dodging No button is left alone. ----
  let held = null;
  document.addEventListener("pointerdown", e => {
    if (e.button !== 0 || reduce.matches || document.body.classList.contains("proposal")) return;
    const b = near(e.target, PRESS);
    if (!b || b.matches("label")) return;
    ring.classList.add("is-down");
    held = b.animate([{ scale: "1" }, { scale: b.offsetWidth > 200 ? ".985" : ".95" }], { duration: 120, easing: OUT, fill: "forwards" });
  });
  const release = () => {
    ring.classList.remove("is-down");
    if (!held) return;
    const h = held; held = null;
    h.updatePlaybackRate(-.6);
    h.finished.then(() => h.cancel(), () => {});
  };
  ["pointerup", "pointercancel", "blur"].forEach(t => addEventListener(t, release));

  // ---- the next page is fetched as she reaches for it, so the page turn has something to turn to at once ----
  // The page only, never run ahead of time: opening the inbox is what marks a letter read.
  if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    const s = document.createElement("script");
    s.type = "speculationrules";
    s.textContent = JSON.stringify({ prefetch: [{ source: "document", where: { href_matches: "/*.html" }, eagerness: "moderate" }] });
    document.head.append(s);
  }

  S.Motion = {
    // change a button's words and let its width follow, instead of jumping
    morph(btn, change) {
      const from = btn.offsetWidth;
      change();
      const to = btn.offsetWidth;
      if (reduce.matches || from === to) return Promise.resolve();
      return btn.animate([{ width: from + "px" }, { width: to + "px" }], { duration: 340, easing: OUT }).finished.catch(() => {});
    },
    // the send button turns into a tick and `words`, holds long enough to be read, then resolves
    sent(btn, words) {
      if (reduce.matches || !words) return Promise.resolve();
      return S.Motion.morph(btn, () => { btn.classList.remove("is-flying"); btn.classList.add("is-sent"); btn.textContent = words; })
        .then(() => new Promise(r => setTimeout(r, 800)))
        .then(() => btn.classList.remove("is-sent"));
    }
  };
})();
