// The desk her pages lie on: a faint flower print, drawn bouquets growing in from the corners, and scraps of paper,
// stamps and postmarks round the sides. Decoration only: it sits behind everything, takes no taps, and is the same on
// every page, so when a page turns the desk stays put. Colours, sizes and places are in style.css ("the desk").
// First thing in <body>, without defer, so the desk is already there when the page first shows (a page turn would land
// on a bare one otherwise). It needs nothing from the other scripts. Constant markup only - nothing she typed goes in.
(function () {
  const r1 = n => Math.round(n * 10) / 10;
  const p = (cls, d, turn) => '<path class="' + cls + '" d="' + d + '"' + (turn ? ' transform="rotate(' + r1(turn) + ')"' : "") + "/>";
  const ring = (n, cls, d, from) => Array.from({ length: n }, (_, i) => p(cls, d, (from || 0) + i * 360 / n)).join("");

  // flower heads, drawn round 0,0 and facing up
  const HEADS = {
    daisy: ring(12, "dk-a", "M0 -4C-4.6 -10 -5 -23 0 -27C5 -23 4.6 -10 0 -4Z", 4) + '<circle class="dk-eye" r="6.6"/><path class="dk-ln" d="M-2.6 -1.6H-2.5M1.8 -2.6H1.9M2.4 1.8H2.5M-1.2 2.6H-1.1"/>',
    rose: ring(5, "dk-c", "M0 3C-19 0 -21 -23 0 -27C21 -23 19 0 0 3Z") + ring(4, "dk-d", "M0 3C-12 0 -13 -15 0 -18C13 -15 12 0 0 3Z", 30) +
      p("dk-ln", "M-7 1C-7 -8 6 -9 7 -1C7.6 6 -4 7 -4 1C-4 -4 3 -4 3 0"),
    tulip: p("dk-c", "M0 4C-15 2 -17 -16 -12 -27C-6 -21 -2 -13 0 4Z") + p("dk-c", "M0 4C15 2 17 -16 12 -27C6 -21 2 -13 0 4Z") + p("dk-d", "M0 5C-11 -1 -10 -20 0 -30C10 -20 11 -1 0 5Z"),
    bell: ring(5, "dk-b", "M0 0C-8 -5 -10 -15 -4 -18L0 -14L4 -18C10 -15 8 -5 0 0Z") + '<circle class="dk-eye" r="3.4"/>',
    sprig: ""
  };
  const LEAF = p("dk-leaf", "M0 0C-9 -8 -10 -22 0 -34C10 -22 9 -8 0 0Z") + p("dk-vein", "M0 -3V-27");
  const ROUND = p("dk-leaf dk-leaf-2", "M0 0C-9 -3 -12 -14 0 -21C12 -14 9 -3 0 0Z") + p("dk-vein", "M0 -2V-14");
  const BUD = '<circle class="dk-berry" cy="-13" r="4.2"/>' + p("dk-ln", "M0 0V-9");

  // one stem: from the corner [x0,y0], bending by [cx,cy], to its tip [x1,y1]; leaves in pairs up its length
  function stem(at, head, size, n, leaf, big) {
    const [x0, y0, cx, cy, x1, y1] = at, q = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
    const turn = t => Math.atan2((1 - t) * (cy - y0) + t * (y1 - cy), (1 - t) * (cx - x0) + t * (x1 - cx)) * 180 / Math.PI + 90;
    let s = p("dk-stem", "M" + x0 + " " + y0 + "Q" + cx + " " + cy + " " + x1 + " " + y1);
    for (let i = 0; i < n; i++) {
      const t = .3 + i * .62 / n, side = i % 2 ? 1 : -1;
      s += '<g transform="translate(' + r1(q(x0, cx, x1, t)) + " " + r1(q(y0, cy, y1, t)) + ") rotate(" + r1(turn(t) + side * 54) + ") scale(" + r1((big || 1) * (1.15 - t * .45)) + ')">' + leaf + "</g>";
    }
    return s + '<g transform="translate(' + x1 + " " + y1 + ") rotate(" + r1(turn(1)) + ") scale(" + size + ')">' + (head === "sprig" ? leaf : HEADS[head]) + "</g>";
  }
  // two bouquets, both growing out of a bottom-left corner; the other corners are these, mirrored in style.css
  const FULL = [
    stem([0, 400, 30, 200, 26, 62], "sprig", 1, 9, ROUND, 1.25), stem([0, 400, 210, 372, 352, 318], "sprig", 1, 9, ROUND, 1.25),
    stem([0, 400, 120, 230, 176, 92], "sprig", .9, 8, LEAF, 1), stem([0, 400, 200, 300, 292, 208], "sprig", .9, 7, LEAF, 1),
    stem([0, 400, 70, 230, 88, 128], "tulip", 1.25, 2, LEAF, 1.1), stem([0, 400, 190, 330, 268, 282], "tulip", 1.15, 1, LEAF, 1),
    stem([0, 400, 150, 250, 232, 146], "bell", 1.35, 5, BUD, 1.1), stem([0, 400, 40, 250, 40, 176], "bell", 1.3, 3, BUD, 1.1),
    stem([0, 400, 100, 270, 152, 190], "daisy", 1.45, 2, LEAF, 1.1), stem([0, 400, 150, 350, 206, 344], "daisy", 1.3, 1, LEAF, 1),
    stem([0, 400, 40, 320, 76, 254], "rose", 1.65, 1, LEAF, 1.3), stem([0, 400, 90, 330, 150, 284], "rose", 1.5, 1, LEAF, 1.2), stem([0, 400, 30, 370, 62, 346], "daisy", 1.7, 0, LEAF)
  ].join("");
  const LIGHT = [
    stem([0, 400, 40, 260, 22, 150], "sprig", 1, 7, ROUND, 1.2), stem([0, 400, 170, 380, 262, 340], "sprig", 1, 7, ROUND, 1.2),
    stem([0, 400, 110, 290, 168, 214], "sprig", .9, 6, LEAF, 1), stem([0, 400, 70, 290, 92, 224], "daisy", 1.3, 2, LEAF, 1),
    stem([0, 400, 130, 340, 184, 294], "bell", 1.35, 3, BUD, 1.1), stem([0, 400, 50, 350, 98, 312], "rose", 1.4, 1, LEAF, 1.1), stem([0, 400, 20, 350, 34, 292], "tulip", 1.1, 1, LEAF, 1)
  ].join("");
  const bunch = (cls, art) => '<div class="dk dk-bunch ' + cls + '"><svg viewBox="0 0 400 400">' + art + "</svg></div>";
  const bit = (cls, box, art) => '<svg class="dk dk-bit ' + cls + '" viewBox="0 0 ' + box + '">' + art + "</svg>";

  const HEART = "M0 11C-13 2 -13 -8 -6.5 -9.5C-3 -10 -1 -8 0 -5C1 -8 3 -10 6.5 -9.5C13 -8 13 2 0 11Z";
  const stamp = art => '<rect class="dk-perf" x="6" y="6" width="68" height="84"/><rect class="dk-paper" x="6" y="6" width="68" height="84"/><rect class="dk-frame" x="13" y="13" width="54" height="70"/>' + art;
  const postmark = '<circle class="dk-mark" cx="40" cy="40" r="35"/><circle class="dk-mark" cx="40" cy="40" r="25"/><path class="dk-mark" d="M78 22C92 14 106 30 120 22S148 14 160 22M80 36C94 28 108 44 122 36S148 28 162 36M80 50C94 42 108 58 122 50S148 42 162 50"/>' +
    '<g transform="translate(40 40)"><path class="dk-mark dk-mark-in" d="' + HEART + '"/></g>';
  const slip = '<path class="dk-paper" d="M4 6L176 2L180 96L168 91L158 97L146 92L133 98L120 92L108 97L96 91L84 98L70 92L58 98L44 92L30 97L18 92L6 96Z"/><path class="dk-rule" d="M18 28H160M18 46H162M18 64H132"/><g transform="translate(150 66) rotate(10) scale(.8)"><path class="dk-red" d="' + HEART + '"/></g>';
  const envelope = '<rect class="dk-env" x="2" y="2" width="146" height="96" rx="3"/><path class="dk-env-2" d="M2 98L60 48M148 98L90 48"/><path class="dk-env" d="M2 3L75 60L148 3Z"/><g transform="translate(75 56)"><circle class="dk-seal" r="12"/><g transform="scale(.55)"><path class="dk-seal-in" d="' + HEART + '"/></g></g>';
  const print = '<path class="dk-paper" d="M2 2H98V118H2Z"/><rect class="dk-pic" x="10" y="10" width="80" height="78"/><g transform="translate(50 62) scale(1.05)">' + p("dk-stem", "M0 26V0") + HEADS.daisy + "</g>";

  const desk = document.createElement("div");
  desk.className = "desk"; desk.setAttribute("aria-hidden", "true");
  desk.innerHTML =
    bit("dk-b1", "180 100", slip) + bit("dk-b2", "80 96", stamp('<g transform="translate(40 52) scale(.95)">' + HEADS.rose + "</g>")) + bit("dk-b3", "164 80", postmark) +
    bit("dk-b4", "150 100", envelope) + bit("dk-b5", "100 120", print) + bit("dk-b6", "80 96", stamp('<g transform="translate(40 48) scale(1.7)"><path class="dk-red" d="' + HEART + '"/></g>')) + bit("dk-b7", "164 80", postmark) +
    bunch("dk-bl", FULL) + bunch("dk-br", FULL) + bunch("dk-tl", LIGHT) + bunch("dk-tr", LIGHT);
  document.body.prepend(desk);
})();
