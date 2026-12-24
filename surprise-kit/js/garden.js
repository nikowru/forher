// The pixel garden at the foot of her profile: everything round me and the jar, drawn on squared paper. Decoration only.
// Each picture below is rows of letters, one letter a square, "." left empty; the letters' colours are in style.css
// ("the garden", .q-*), so both themes come for free. Classic script. Constant markup only - nothing she typed goes in.
(function () {
  // a sheet of squared paper: colour squares on it, then each colour becomes one shape in an <svg>
  function sheet(w, h) {
    const sq = new Array(w * h).fill("");
    const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) sq[y * w + x] = c; };
    const fill = (x, y, bw, bh, c) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) put(x + i, y + j, c); };
    // a picture with its middle at x and its top at y; edge = the colour of the line drawn round it
    const art = (x, y, rows, edge) => {
      const left = Math.round(x - rows[0].length / 2), each = f => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== ".") f(left + i, y + j, c); }));
      if (edge) each((i, j) => [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => put(i + a, j + b, edge)));
      each(put);
    };
    const svg = cls => {
      const shapes = {};
      for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
        const c = sq[y * w + x]; let n = 1;
        while (x + n < w && sq[y * w + x + n] === c) n++;
        if (c) shapes[c] = (shapes[c] || "") + "M" + x + " " + y + "h" + n + "v1h-" + n + "z";
        x += n;
      }
      return '<svg class="px ' + (cls || "") + '" style="--w:' + w + ";--h:" + h + '" viewBox="0 0 ' + w + " " + h + '" shape-rendering="crispEdges">' +
        Object.keys(shapes).map(c => '<path class="q-' + c + '" d="' + shapes[c] + '"/>').join("") + "</svg>";
    };
    return { w, h, put, fill, art, svg };
  }
  window.Surprise.sheet = sheet;   // js/christmas.js and js/present.js draw on it too

  const box = document.getElementById("pf-garden");
  if (!box) return;

  const FLOWERS = {
    rose: ["....ppppppp....", "..ppPPPPPPPpp..", ".pPPPrrrrrPPPp.", ".pPrrPPPPPrrPp.", "pPPrPPrrrPPrPPp", "pPrPPrPPPrPPrPp", "pPrPPrPrrrPPrPp", "pPrPPPrrPPPrPPp", "pPPrPPPPPPrPPPp", ".pPPrrrrrrPPPp.", ".ppPPPPPPPPPpp.", "...pppppppp...."],
    bud: ["..ppppp..", ".pPPPPPp.", "pPrrrrPPp", "pPrPPrrPp", "pPrPrPrPp", "pPPrrrPPp", ".pPPPPPp.", "..ppppp.."],
    daisy: ["....www....", ".ww.www.ww.", ".wwwwwwwww.", "..wswwwsw..", "wwwwyyywwww", "wwwyyYyywww", "wwwwyyywwww", "..wswwwsw..", ".wwwwwwwww.", ".ww.www.ww.", "....www...."],
    tiny: ["..w.w..", ".wwwww.", "wwyyyww", ".wyYyw.", "wwyyyww", ".wwwww.", "..w.w.."],
    tulip: ["P..P..P", "PPpPpPP", "PpPPPpP", "PpPrPpP", "PpPrPpP", "PPPrPPP", ".PPPPP."],
    blue: [".mm.mm.", "mmmmmmm", "mmnynmm", ".myyym.", "mmnynmm", "mmm.mmm", ".m...m."],
    sprig: [".g.", "ggg", "ggg", ".g."]
  };
  const HEART = [".RR.RR.", "RwRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."];

  // flowers in a row: [where, how tall, which]. sway = 1 draws the second picture of the two that make them move:
  // every other head one square over
  function plant(s, ground, list, sway) {
    list.forEach(([x, tall, kind], k) => {
      const lean = sway && k % 2 ? 1 : 0, head = FLOWERS[kind], top = ground - tall;
      for (let y = top; y <= ground; y++) s.put(x + (y < top + tall / 2 ? lean : 0), y, "G");
      for (let y = ground - 5, side = k % 2 ? 1 : -1; y > top + head.length / 2 + 2; y -= kind === "sprig" ? 4 : 7, side = -side) {
        const at = x + (y < top + tall / 2 ? lean : 0);
        s.fill(side > 0 ? at + 1 : at - 3, y - 1, 3, 1, "g"); s.fill(side > 0 ? at + 2 : at - 4, y - 2, 3, 1, "g"); s.put(at + side * 4, y - 3, "g");
      }
      s.art(x + .5 + lean, Math.round(top - head.length / 2), head, "o");
    });
  }
  const grass = (s, ground, xs) => xs.forEach(x => [[-2, 3], [-1, 5], [0, 7], [2, 4]].forEach(([d, t]) => s.fill(x + d, ground - t, 1, t + 1, "g")));

  // ---- the big heart between me and the jar, its point in the grass ----
  const W = 236, mid = W / 2, love = sheet(W, 92);
  const inHeart = (x, y, r) => { const a = (x - mid + .5) / r, b = (49 - y) / r; return Math.pow(a * a + b * b - 1, 3) - a * a * b * b * b <= 0; };
  for (let y = 0; y < love.h; y++) for (let x = 0; x < W; x++) {
    if (inHeart(x, y, 32)) love.put(x, y, inHeart(x + 3, y + 3, 32) ? "h" : "H");
    else if (inHeart(x, y, 35)) love.put(x, y, "w");
    else if (inHeart(x, y, 39) && (x + y) % 2) love.put(x, y, "w");       // fades out in squares
  }
  love.fill(mid - 25, 24, 3, 9, "w"); love.fill(mid - 22, 21, 3, 3, "w"); love.fill(mid - 19, 18, 5, 3, "w");   // the shine on it
  const sparks = list => { const s = sheet(W, 104); list.forEach(([x, y, big]) => s.art(x + .5, y, big ? ["..w..", "..w..", "wwwww", "..w..", "..w.."] : [".w.", "www", ".w."])); return s; };

  // ---- clouds ----
  const PUFF = [".......wwwwwww............", ".....wwwwwwwwwww..wwww....", "...wwwwwwwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwwwwwwwww.", "wwwwwwwwwwwwwwwwwwwwwwwwww", "wwwwwwwwwwwwwwwwwwwwwwwwww", ".sssssssssssssssssssssss..", "...ssss....sssssssss......"];
  const WISP = ["....wwwww.......", "..wwwwwwwww.ww..", ".wwwwwwwwwwwwww.", "wwwwwwwwwwwwwwww", ".ssssssssssssss."];
  const clouds = sheet(W, 40);
  clouds.art(44, 13, PUFF); clouds.art(68, 2, WISP); clouds.art(187, 6, PUFF); clouds.art(207, 24, WISP);

  // ---- two hills, with round trees; the edge goes up and down in steps ----
  const hills = sheet(W, 62), lawn = sheet(W, 34);
  const hill = (s, body, edge, speck, top) => { let seed = 7; for (let x = 0; x < s.w; x++) { const y = Math.round(top(x) / 2) * 2; s.fill(x, y, 1, s.h - y, body); s.fill(x, y, 1, 2, edge);
    if (x % 3 === 0) { seed = seed * 16807 % 2147483647; s.fill(x, y + 5 + seed % Math.max(6, s.h - y - 8), 2, 1, speck); } } };
  const tree = (x, ground, r) => { hills.fill(x - 1, ground - 6, 3, 7, "b"); const cy = ground - 5 - r;
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) { const d = i * i + j * j; if (d <= r * r + r) hills.put(x + i, cy + j, (i + 2) * (i + 2) + (j + 2) * (j + 2) < r * r * .7 ? "g" : "t"); } };
  hill(hills, "1", "l", "2", x => 20 + 7 * Math.sin(x / 26 + 2.6) + 4 * Math.sin(x / 61));
  tree(32, 23, 8); tree(45, 24, 5); tree(200, 23, 8); tree(214, 25, 6); tree(188, 23, 4);
  hill(lawn, "3", "l", "4", x => 5 + 2.4 * Math.sin(x / 31 + 1));
  const back = [[6, 26, "tulip"], [17, 21, "tiny"], [28, 25, "blue"], [72, 18, "tiny"], [81, 24, "tulip"], [90, 15, "blue"], [148, 16, "tiny"], [157, 24, "tulip"], [167, 18, "bud"], [206, 22, "tiny"], [216, 27, "tulip"], [227, 21, "blue"]];
  const beds = sway => { const s = sheet(W, 46); grass(s, 33, [40, 78, 96, 144, 162, 186]); plant(s, 34, back, sway); return s.svg(sway ? "gd-b" : "gd-a"); };

  // ---- the string along the top ----
  const line = sheet(W, 30), LINKS = [HEART, ["wwwwwww", ".wwwww.", ".wwwww.", "..www..", "...w..."], [".yy.", "yyyy", "yyyy", ".yy."], ["mmmmmmm", ".mmmmm.", ".mmmmm.", "..mmm..", "...m..."]];
  const dip = x => { const t = (x % mid) / mid; return Math.round(3 + 44 * t * (1 - t)); };
  for (let x = 0; x < W; x++) line.fill(x, dip(x), 1, x && dip(x) !== dip(x - 1) ? 2 : 1, "o");
  // the same both ways from a heart in the middle; the next two hearts hang clear of my head
  for (let k = -9; k <= 9; k++) { const x = mid + k * 11.8; line.art(x, dip(Math.round(x)) + 2, LINKS[[0, 1, 2, 3, 2, 1, 2, 3, 0, 1][Math.abs(k)]], "o"); }

  // ---- the front row, in from both edges ----
  const LEFT = [[12, 41, "sprig"], [3, 36, "tulip"], [19, 32, "daisy"], [9, 21, "rose"], [24, 13, "rose"], [3, 7, "daisy"], [14, 6, "bud"], [37, 7, "blue"], [47, 4, "tiny"], [57, 5, "bud"], [68, 7, "blue"], [78, 4, "tiny"], [88, 4, "bud"]];
  const RIGHT = [[86, 41, "sprig"], [96, 35, "daisy"], [76, 33, "tulip"], [67, 23, "blue"], [90, 21, "rose"], [74, 13, "rose"], [97, 7, "bud"], [85, 6, "daisy"], [62, 8, "tiny"], [52, 6, "bud"], [41, 7, "blue"], [31, 4, "tiny"], [20, 5, "tulip"], [9, 4, "tiny"]];
  const front = (list, tufts, sway) => { const s = sheet(100, 52); grass(s, 51, tufts); plant(s, 51, list, sway); return s.svg(sway ? "gd-b" : "gd-a"); };

  // ---- the jar and its stump ----
  const jar = sheet(28, 37), stump = sheet(40, 15);
  jar.art(14, 1, ["RRRRRRRRRRRRRRRR", "RwwwwwRRRRRRRRRR", "RRRRRRRRRRRRRRRR", "eeeeeeeeeeeeeeee"], "O");
  jar.art(14, 6, ["yyyyyyyyyyyyyyyyyy", "bbbbbbbbbbbbbbbbbb"], "O");
  jar.art(14, 9, ["..mmmmmmmmmmmmmmmmmmmm..", ".mmmmmmmmmmmmmmmmmmmmmm.", ...Array(22).fill("mmmmmmmmmmmmmmmmmmmmmmmm"), ".mmmmmmmmmmmmmmmmmmmmmm.", "..mmmmmmmmmmmmmmmmmmmm.."], "O");
  [[7, 30, "w"], [14, 31, "P"], [21, 30, "w"], [10, 26, "y"], [18, 26, "w"], [22, 23, "P"], [7, 22, "w"], [14, 22, "n"]].forEach(([x, y, c]) => jar.art(x + .5, y, Array(3).fill(c.repeat(6)), "o"));
  jar.fill(4, 13, 2, 8, "w"); jar.fill(4, 23, 2, 2, "w");
  jar.art(15, 11, Array(8).fill("w".repeat(11)), "O"); jar.art(15.5, 12, HEART.map(r => r.replace("w", "R")));
  stump.art(20, 1, ["....yyyyyyyyyyyyyyyyyyyyyyyyyyyy....", "..yyyyyybbbbbbbbbbbbbbbbbbbyyyyyyy..", "..yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy..", "..bbyyyyyyyyyyyyyyyyyyyyyyyyyyyybb..", "..bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb..", "..bbBbbbbbbbbbbbbbbbbbbbbbbbbbBbbb..", "..bbBbbbbbbbbbbbbbbbbbbbbbbbbbBbbb..", ".bbbBbbbbbbbbbbbbbbbbbbbbbbbbbBbbbb.", ".bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.", "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"], "O");

  const layer = (cls, i, art) => '<div class="gd-l ' + cls + '" style="--i:' + i + '">' + art + "</div>";
  document.getElementById("gd-back").innerHTML =
    layer("gd-sparks", 1, sparks([[20, 62], [58, 30, 1], [92, 12], [150, 20, 1], [190, 48], [222, 20, 1]]).svg("gd-a") + sparks([[10, 22, 1], [44, 50], [74, 58, 1], [160, 46], [204, 30], [228, 58, 1]]).svg("gd-b")) +
    layer("gd-clouds", 1, clouds.svg()) + layer("gd-hills", 2, hills.svg()) + layer("gd-lawn", 3, lawn.svg()) + layer("gd-love", 4, love.svg()) + layer("gd-beds", 4, beds(0) + beds(1)) + layer("gd-string", 5, line.svg());
  document.getElementById("gd-front").innerHTML =
    layer("gd-bed-l", 8, front(LEFT, [19, 34, 52, 73, 93], 0) + front(LEFT, [19, 34, 52, 73, 93], 1)) + layer("gd-bed-r", 9, front(RIGHT, [81, 57, 36, 15], 0) + front(RIGHT, [81, 57, 36, 15], 1));
  document.getElementById("gd-jar").innerHTML = jar.svg();
  document.getElementById("gd-stump").innerHTML = stump.svg();

  // the layers start folded down and stand up one after the other, like a pop-up book, the first time she gets there
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  box.classList.add("is-folded");
  const opened = performance.now() + 900;   // on a tall window it is in view at once: let the book finish opening first
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect();
    setTimeout(() => {
      box.classList.replace("is-folded", "is-rising");
      setTimeout(() => box.classList.remove("is-rising"), 1600);
    }, Math.max(0, opened - performance.now()));
  }, { threshold: .3 });
  io.observe(box);
})();
