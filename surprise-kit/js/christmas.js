// Christmas on her profile: lights, snow, hats on the two of us, and the words under our picture. Decoration only, drawn on
// the same squared paper as the garden (S.sheet in js/garden.js); the colours are at the end of style.css ("christmas").
// Blank CONFIG.profile.christmas and all of it is gone. Classic script. Constant markup only; the words go in as text.
(function () {
  const S = window.Surprise, words = S && S.CONFIG && S.CONFIG.profile && S.CONFIG.profile.christmas, sheet = S && S.sheet;
  const main = document.querySelector(".profile-main"), print = document.querySelector(".pf-cheek"), foot = document.getElementById("site-footer");
  if (!words || !sheet || !main || !print || !foot) return;
  document.body.classList.add("is-xmas");
  const add = (to, cls, html) => { const d = document.createElement("div"); d.className = cls; d.setAttribute("aria-hidden", "true"); d.innerHTML = html; to.appendChild(d); return d; };

  // ---- a string of lights: every other bulb is lit, then the ones between. off = the bulbs, lit = what being on adds ----
  const BULB = c => ["..OO..", "..OO..", ".cccc.", "cccccc", "cccccc", "cccccc", ".cccc.", "..cc.."].map(r => r.replace(/c/g, c));
  const HALO = ["...xxxx...", ".xxxxxxxx.", ".xxXXXXxx.", "xxXXXXXXxx", "xxXXXXXXxx", "xxXXXXXXxx", "xxXXXXXXxx", ".xxXXXXxx.", ".xxxxxxxx.", "...xxxx..."];
  const COLOURS = ["R", "J", "K", "w"];
  function lights(w, span, sag, colours) {
    const off = sheet(w, sag + 14), on = [sheet(w, sag + 14), sheet(w, sag + 14)];
    const dip = x => { const t = ((x - w / 2) % span + span) % span / span; return Math.round(1 + 4 * sag * t * (1 - t)); };
    for (let x = 0; x < w; x++) off.put(x, dip(x), "O");
    const n = Math.ceil(w / span / 2) * 4;
    for (let k = -n; k < n; k++) {
      const x = Math.round(w / 2 + (k + .5) * span / 4), y = dip(x) + 1, i = ((k % 4) + 4) % 4, lit = on[(k + 2 * n) % 2];
      off.art(x, y, BULB(colours[i]));
      lit.art(x, y, HALO); lit.art(x, y, BULB(colours[i])); lit.fill(x - 2, y + 3, 2, 3, "W");
    }
    return off.svg() + on[0].svg("gd-a") + on[1].svg("gd-b");
  }
  add(main, "xm-lights xm-top", lights(700, 64, 7, COLOURS));

  // ---- a hat for each of us, on the picture's own squares; hers is his the other way round ----
  const HAT = [
    "..........RRRRRR........", "........RRRRRRRRRR......", "......RRRRRRRRRRRRR.....", ".....RRRRRRRRRRRRRRR....", "....RRRRRRRRRRRRRRRRR...", "...RRRReRRRRRRRRRRRRR...",
    "..RRRReeRRRRRRRRRRRRRR..", ".wwwRee.RRRRRRRRRRRRRR..", "wwwwwe..RRRRRRRRRRRRRRR.", "wwwww..eRRRRRRRRRRRRRRR.", "wwwsw..eeRRRRRRRRRRRRRe.", ".www..wwwwwwwwwwwwwwwwww",
    ".....wwwwwwwwwwwwwwwwwww", ".....wwwwwwwwwwwwwwwwwww", "......sswwwsswwwsswwwss."];
  const FUR = HAT.map(r => r.replace(/w/g, "W"));   // whiter than the paper it lies on
  const hat = flip => { const s = sheet(26, 17); s.art(13, 1, flip ? FUR.map(r => [...r].reverse().join("")) : FUR, "E"); return s.svg(); };
  const pic = print.querySelector(".pf-cheek-pic");
  add(pic, "xm-hat xm-hat-me", hat(false)); add(pic, "xm-hat xm-hat-her", hat(true));

  // ---- the words, under our picture ----
  add(print, "xm-lights", lights(300, 52, 5, ["R", "J", "K", "n"]));
  const p = document.createElement("p"); p.className = "xm-words";
  words.split(/, +/).forEach((part, i, all) => {   // on a narrow screen it breaks after a comma first
    const s = document.createElement("span"); s.textContent = part + (i < all.length - 1 ? "," : ""); p.append(i ? " " : "", s);
  });
  print.appendChild(p);

  // ---- the ground at the very bottom: snow, trees, gifts, a snowman. x is counted from the middle ----
  const W = 700, H = 92, land = sheet(W, H), on = [sheet(W, H), sheet(W, H)];
  const top = x => H - 15 - Math.round(2.4 * Math.sin(x / 23) + 1.8 * Math.sin(x / 9.7 + 1));
  const STAR = ["...J...", "...J...", "JJJWJJJ", ".JJJJJ.", ".JJ.JJ.", ".J...J."];
  function pine(dx, tiers) {
    const x = W / 2 + dx, g = top(dx) + 2;
    land.fill(x - 2, g - 5, 4, 6, "B");
    for (let i = 0; i < tiers; i++) {
      const wide = 5 + (tiers - i) * 3, y0 = g - 14 - i * 7;
      for (let r = 0; r < 10; r++) {
        const half = Math.max(1, Math.round(wide * (r + 1) / 10));
        land.fill(x - half, y0 + r, half * 2, 1, "K"); land.fill(x + Math.round(half * .35), y0 + r, half - Math.round(half * .35), 1, "k");
        if (r > 1 && r < 9) land.fill(x - half, y0 + r, r % 3 ? 2 : 3, 1, "w");         // snow along the side the light is on
      }
      for (let c = -wide + 2; c < wide - 1; c += 4) land.fill(x + c, y0 + 9, 2, 1, "k");
      [-.45, .3].forEach((f, j) => { const bx = Math.round(x + wide * f), by = y0 + 6 + j, c = COLOURS[(i + j) % 2];
        land.fill(bx, by, 2, 2, c); const lit = on[(i + j) % 2]; lit.fill(bx - 1, by - 1, 4, 4, "x"); lit.fill(bx, by, 2, 2, "W"); });
    }
    land.art(x, g - 18 - (tiers - 1) * 7, STAR);
  }
  const GIFT = (a, b) => ["...bb..bb...", "..b..bb..b..", "...bbbbbb...", "aaaaabbaaaaa", "aaaaabbaaaaa", "bbbbbbbbbbbb", ".aaaabbaaaa.", ".aaaabbaaaa.", ".aaaabbaaaa.", ".aaaabbaaaa.", ".aaaabbaaaa."].map(r => r.replace(/a/g, a).replace(/b/g, b));
  const CANE = [".RRwwR..", "RRwwRRR.", "Rw...Rww", "ww...wwR", ".....wRR", ".....RRR", ".....Rww", ".....wwR", ".....wRR", ".....RRR", ".....Rww", ".....wwR", ".....wRR"];
  const MAN = [".....OOOOOO.....", ".....OOOOOO.....", ".....RRRRRR.....", "...OOOOOOOOOO...", ".....wwwwww.....", "....wwOwwOww....", "....wwwwJJww....", "....swwwwwws....", "....RRRRRRRR....", "...wwRRwwwwww...", "..wwwRRwOwwwww..", "..wwwwwwwwwwww..", "..swwwwwOwwwws..", "..sswwwwwwwwss..", "...sssssssssss.."];
  const put = (dx, rows, edge) => land.art(W / 2 + dx, top(dx) - rows.length + 3, rows, edge);
  [[-212, 7], [-292, 6], [206, 6], [286, 7], [-184, 5], [180, 7], [-154, 6], [152, 4], [-250, 5], [246, 5], [-84, 2], [83, 2]].forEach(a => pine(...a));
  put(-198, GIFT("R", "w"), "E"); put(-168, GIFT("K", "J"), "O"); put(193, GIFT("J", "R"), "E"); put(166, GIFT("R", "J"), "E"); put(-66, GIFT("R", "J"), "E"); put(65, GIFT("K", "w"), "O"); put(-128, CANE, "E"); put(130, MAN, "O");
  for (let x = 0; x < W; x++) { const y = top(x - W / 2); land.fill(x, y, 1, H - y, "w"); if (x % 7 === 3) land.fill(x, y + 4 + (x * 5) % 8, 3, 1, "s"); if (top(x + 1 - W / 2) > y) land.put(x, y + 1, "s"); }
  add(foot, "xm-ground", land.svg() + on[0].svg("gd-a") + on[1].svg("gd-b"));
})();
