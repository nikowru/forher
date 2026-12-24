// Christmas: a letter she has not opened yet comes to her in a present, over whichever of her pages she opens first. The
// room dims, the present pops up; she taps it, the lid flies off and the sealed envelope jumps out; she breaks the seal
// and the letter plays right there (js/cinema.js). Put away with "later" or Escape, it stays sealed in her inbox and
// comes back on her next visit. Drawn on the garden's squared paper (S.sheet in js/garden.js), dressed at the end of
// style.css. Words: CONFIG.cinema.present... Blank CONFIG.profile.christmas and there is no present.
// Classic script; after js/cinema.js and js/garden.js, before js/inbox.js. Constant markup only; the words go in as text.
(function () {
  const S = window.Surprise, CFG = S && S.CONFIG, sheet = S && S.sheet;
  if (!CFG || !CFG.profile || !CFG.profile.christmas || !sheet || !S.Cinema) return;
  const C = CFG.cinema || {}, LATER = "surprise-present-later";
  const POP = 2000, SEAL = 950, FADE = 900;   // these match "a letter in a present" in style.css
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = ms => reduce.matches ? 0 : ms;
  // put away: until this tab is closed, that is, until her next visit
  const putAway = id => { try { sessionStorage.setItem(LATER, id); } catch (e) { /* then it simply comes back */ } };
  const isAway = id => { try { return sessionStorage.getItem(LATER) === String(id); } catch (e) { return false; } };

  // ---- the drawing: the box, then its lid with the bow on it. One letter a square, colours are the .q-* classes ----
  const HEART = [".ww.ww.", "wwwwwww", "wwwwwww", ".wwwww.", "..www..", "...w..."];
  const LOOP = ["...JJJJ.....", ".JJWWJJJJ...", "JJWJJJJJJJ..", "JJJbbbbJJJJ.", "JJJJbbbbbJJJ", "JJJJJbbbbbJJ", ".JJJJJJbbbJJ", "..JJJJJJJJJJ", "....JJJJJJJJ"];
  function drawBox() {
    const s = sheet(54, 34);
    s.fill(1, 0, 52, 34, "E"); s.fill(2, 0, 50, 33, "R");
    s.fill(2, 0, 50, 3, "e"); s.fill(47, 3, 5, 30, "e"); s.fill(2, 3, 2, 30, "r");   // under the lid, the far side, the near side
    [[13, 7], [40, 7], [13, 23], [40, 23]].forEach(([x, y]) => s.art(x, y, HEART));
    s.fill(22, 0, 10, 33, "J"); s.fill(22, 0, 10, 3, "b"); s.fill(30, 3, 2, 30, "b"); s.fill(23, 3, 1, 30, "W");
    return s.svg();
  }
  function drawLid() {
    const s = sheet(60, 24);
    s.fill(0, 12, 60, 12, "E"); s.fill(1, 13, 58, 10, "R"); s.fill(1, 21, 58, 2, "e"); s.fill(2, 14, 56, 1, "r");
    s.fill(24, 13, 12, 10, "J"); s.fill(24, 21, 12, 2, "b"); s.fill(25, 14, 1, 7, "W");
    s.art(19, 14, ["....JJJ", "...JJJb", "..JJJb.", ".JJJb..", "JJbJ..."], "e"); s.art(41, 14, ["JJJ....", "bJJJ...", ".bJJJ..", "..bJJJ.", "...JbJJ"], "e");   // the ends of the bow
    s.art(20, 2, LOOP, "E"); s.art(40, 2, LOOP.map(r => [...r].reverse().join("")), "E"); s.art(30, 5, [".JJJJJJ.", "JJWJJJJJ", "JJJJJJJb", "JJJJJJJb", "JJJJJJbb", ".JJJbbb."], "E");
    return s.svg();
  }
  // what flies out with it: [across, up, turn, colour or heart], in widths of the present
  const BITS = [[-62, -58, 200, "J"], [-46, -92, -160, "w"], [-30, -70, 140, "h"], [-16, -110, 220, "K"], [2, -84, -120, "h"], [18, -114, 180, "J"], [33, -72, -200, "w"], [48, -96, 160, "h"], [64, -56, -140, "K"], [-74, -24, 120, "w"], [76, -26, -180, "J"], [-40, -36, 90, "K"], [42, -40, -90, "J"], [-8, -62, 60, "w"]];

  const FLAKES = Array.from({ length: 18 }, (_, i) => '<i class="xp-flake" style="left:' + (i * 37 % 100) + "%;--s:" + (4 + i * 5 % 5) + "px;--t:" + (7 + i * 3 % 6) + "s;--d:-" + (i * 1.7 % 12).toFixed(1) + 's"></i>').join("");
  // the envelope is the inbox's own (.mb-sealed in style.css)
  const ENVELOPE = '<div class="mb-cover"><span class="mb-cover-letter" aria-hidden="true"></span>' +
    '<svg class="mb-cover-front" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true"><polygon class="side" points="0,0 50,36 0,64"/><polygon class="side" points="100,0 50,36 100,64"/><polygon class="foot" points="0,64 44,32.5 50,29.5 56,32.5 100,64"/></svg>' +
    '<span class="mb-cover-flap" aria-hidden="true"></span><button class="mb-bigseal" type="button"></button>' +
    '<div class="mb-cover-words"><p class="mb-sealed-text"></p><p class="mb-sealed-hint" aria-hidden="true"></p></div></div>';
  const PRESENT = '<button class="xp" type="button"><span class="xp-art" aria-hidden="true"><span class="xp-glow"></span><span class="xp-box">' + drawBox() + '</span><span class="xp-lid">' + drawLid() + "</span>" +
    BITS.map(b => '<i class="xp-bit is-' + b[3] + '" style="--x:' + b[0] + ";--y:" + b[1] + ";--r:" + b[2] + 'deg"></i>').join("") + '</span><span class="xp-words"><span class="xp-text"></span> <span class="xp-hint"></span></span></button>';

  let box = null;
  // m = the letter. on.tap runs on her tap on the seal (sound is only allowed straight after one), on.open plays the film
  function offer(m, on) {
    if (!m || m.readAt || box || isAway(m.id)) return;
    const busy = document.querySelector("dialog[open]");   // a clip she is watching: after it
    if (busy) { busy.addEventListener("close", () => offer(m, on), { once: true }); return; }
    box = document.createElement("dialog");
    box.className = "xp-over is-xmas"; box.tabIndex = -1;
    box.setAttribute("aria-label", C.present || "");
    box.innerHTML = '<div class="xp-snow" aria-hidden="true">' + FLAKES + '</div><div class="mb-sealed has-present">' + ENVELOPE + PRESENT + '</div><button class="xp-later" type="button"></button>';
    const q = s => box.querySelector(s), room = q(".mb-sealed"), present = q(".xp"), seal = q(".mb-bigseal"), later = q(".xp-later");
    q(".xp-text").textContent = C.present || ""; q(".xp-hint").textContent = C.presentHint || "";
    q(".mb-sealed-text").textContent = C.sealed || ""; q(".mb-sealed-hint").textContent = C.tapHint || "";
    seal.setAttribute("aria-label", C.openSeal || ""); later.textContent = C.presentLater || "";
    const leave = () => { const b = box; box = null; b.classList.add("is-leaving"); setTimeout(() => b.remove(), wait(FADE)); };
    const away = () => { if (!box || room.classList.contains("is-opening")) return; putAway(m.id); const b = box; leave(); setTimeout(() => { if (b.open) b.close(); }, wait(FADE) - 50); };

    present.addEventListener("click", () => {
      if (room.classList.contains("is-popping")) return;
      room.classList.add("is-popping");
      setTimeout(() => { present.remove(); room.classList.remove("has-present", "is-popping"); setTimeout(() => { if (box) seal.focus({ preventScroll: true }); }, 60); }, wait(POP));
    });
    seal.addEventListener("click", () => {
      if (!box || room.classList.contains("is-opening")) return;
      room.classList.add("is-opening");
      if (on.tap) on.tap();
      setTimeout(() => { on.open(); leave(); }, wait(SEAL));   // the film comes up over it while it fades
    });
    later.addEventListener("click", away);
    box.addEventListener("cancel", e => { e.preventDefault(); away(); });
    document.body.appendChild(box);
    box.showModal();
    box.focus({ preventScroll: true });   // on the room itself: no ring round the present before she uses the keyboard
  }
  S.Present = { offer };

  // memories and her card: the letters come with the count for the badge (S.Inbox.sync in js/common.js). The inbox has
  // its own (js/inbox.js), because the letter also has to open on the sheet there.
  document.addEventListener("surprise:mail", e => {
    const hers = e.detail.filter(m => m.direction === "to-her"), m = hers.find(x => !x.readAt);
    if (!m) return;
    const songs = S.Music && m === hers[0] ? S.Music(CFG.inboxSongs, { noButton: true }) : null;   // they go with his newest letter
    offer(m, {
      tap() { document.dispatchEvent(new CustomEvent("surprise:quiet")); if (songs) songs.start(); },
      open() {
        m.readAt = Date.now();
        S.Inbox.set(hers.filter(x => !x.readAt).length);
        S.Api.markRead([m.id]);
        const date = new Date(Number(m.created)).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
        S.Cinema.play({ date, paras: S.Cinema.split(m.body) }).then(() => { if (songs) songs.hush(); });
      }
    });
  });
})();
