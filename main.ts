// Eight Arms, One Ramen Pot — a program-drawn square illustration.
// A focused octopus chef in a headband runs a busy ramen counter:
// one tentacle stirs the pot, one lifts noodles, one serves a bowl,
// one rings the bell, one shakes spice, one holds the order ticket,
// one wipes the counter, and one waves the next customer in.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8ClampedArray(W * H * 4);

type RGBA = [number, number, number, number];
const rgb = (r: number, g: number, b: number, a = 255): RGBA => [r, g, b, a];

function blend(x: number, y: number, c: RGBA): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  px[i] = c[0] * a + px[i] * (1 - a);
  px[i + 1] = c[1] * a + px[i + 1] * (1 - a);
  px[i + 2] = c[2] * a + px[i + 2] * (1 - a);
  px[i + 3] = 255;
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGBA): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) blend(x, y, c);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) blend(x, y, c);
    }
}
const circle = (cx: number, cy: number, r: number, c: RGBA) => ellipse(cx, cy, r, r, c);

function ring(cx: number, cy: number, r: number, wdt: number, c: RGBA): void {
  for (let y = Math.floor(cy - r - wdt); y <= cy + r + wdt; y++)
    for (let x = Math.floor(cx - r - wdt); x <= cx + r + wdt; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (Math.abs(d - r) <= wdt / 2) blend(x, y, c);
    }
}

// Thick tapering stroke along a quadratic bezier — used for tentacles.
function tentacle(
  x0: number, y0: number, cx: number, cy: number, x1: number, y1: number,
  r0: number, r1: number, c: RGBA, suckers = true,
): void {
  const steps = 90;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    circle(x, y, r0 + (r1 - r0) * t, c);
  }
  if (suckers) {
    for (let s = 8; s < steps; s += 11) {
      const t = s / steps, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      circle(x, y + (r0 + (r1 - r0) * t) * 0.45, 6, rgb(255, 214, 196, 200));
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, wdt: number, c: RGBA): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let s = 0; s <= steps; s++)
    circle(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, wdt / 2, c);
}

// A curl of steam: stacked fading rings drifting upward.
function steam(x: number, y: number, scale: number): void {
  for (let i = 0; i < 5; i++) {
    const yy = y - i * 34 * scale;
    const xx = x + Math.sin(i * 1.4) * 16 * scale;
    ring(xx, yy, (13 + i * 4) * scale, 7 * scale, rgb(255, 250, 240, 150 - i * 24));
  }
}

// A ramen bowl: body, rim, broth, noodle swirls, toppings, steam.
function bowl(cx: number, cy: number, s: number, body: RGBA): void {
  ellipse(cx, cy + 34 * s, 52 * s, 10 * s, rgb(60, 30, 20, 90)); // shadow
  for (let y = 0; y < 52 * s; y++) {
    const t = y / (52 * s);
    const half = 86 * s * Math.sqrt(1 - t * t * 0.82);
    rect(cx - half, cy + y, cx + half, cy + y + 1, body);
  }
  rect(cx - 34 * s, cy + 50 * s, cx + 34 * s, cy + 60 * s, body); // foot
  ellipse(cx, cy, 88 * s, 20 * s, rgb(255, 248, 235)); // rim
  ellipse(cx, cy, 76 * s, 15 * s, rgb(244, 164, 62)); // broth
  for (let i = 0; i < 4; i++)
    ring(cx - 42 * s + i * 27 * s, cy + (i % 2 ? 3 : -3) * s, 11 * s, 4.5 * s, rgb(255, 226, 150));
  circle(cx - 46 * s, cy - 2 * s, 13 * s, rgb(255, 252, 245)); // egg
  circle(cx - 46 * s, cy - 2 * s, 6.5 * s, rgb(250, 176, 44)); // yolk
  circle(cx + 48 * s, cy - 3 * s, 11 * s, rgb(255, 252, 245)); // narutomaki
  ring(cx + 48 * s, cy - 3 * s, 5 * s, 3.5 * s, rgb(244, 114, 182));
  ellipse(cx + 14 * s, cy - 6 * s, 16 * s, 7 * s, rgb(74, 160, 84)); // greens
  steam(cx - 26 * s, cy - 34 * s, s * 0.8);
  steam(cx + 30 * s, cy - 30 * s, s * 0.65);
}

// ---------- scene ----------
const CORAL = rgb(242, 116, 92);
const CORAL_D = rgb(214, 84, 66);
const CREAM = rgb(255, 243, 222);

// Warm kitchen wall, glowing toward the middle.
for (let y = 0; y < H; y++) {
  const t = y / H;
  rect(0, y, W, y + 1, rgb(122 + 70 * (1 - t), 52 + 44 * (1 - t), 44 + 20 * (1 - t)));
}
ellipse(512, 430, 560, 420, rgb(255, 186, 96, 70)); // lamp glow
ellipse(512, 430, 380, 300, rgb(255, 205, 120, 60));

// Back shelf with jars and stacked bowls.
rect(56, 300, 968, 316, rgb(96, 54, 34));
for (let i = 0; i < 6; i++) {
  const x = 96 + i * 52;
  rect(x, 252, x + 36, 300, rgb(196, 84, 60));
  rect(x - 3, 242, x + 39, 254, rgb(120, 66, 40));
  rect(x + 6, 266, x + 30, 288, CREAM);
}
for (let i = 0; i < 3; i++) bowl(830, 268 - i * 26, 0.42, rgb(46, 110, 128));
for (let i = 0; i < 2; i++) bowl(716, 272 - i * 26, 0.42, rgb(178, 52, 52));

// Noren curtain across the top.
for (let i = 0; i < 5; i++) {
  const x = 40 + i * 196;
  rect(x, 0, x + 176, 168, rgb(38, 102, 116));
  rect(x, 150, x + 176, 168, rgb(30, 84, 96));
  ring(x + 88, 78, 40, 9, rgb(255, 243, 222, 225));
  circle(x + 88, 78, 13, rgb(242, 116, 92));
}
rect(0, 168, W, 180, rgb(84, 46, 30)); // curtain rod shadow line

// Paper lanterns.
for (const [lx, ly] of [[120, 232], [904, 232]] as const) {
  line(lx, 180, lx, ly - 44, 4, rgb(60, 34, 24));
  ellipse(lx, ly, 46, 52, rgb(255, 176, 84));
  ellipse(lx, ly, 34, 52, rgb(255, 196, 110));
  for (const dy of [-32, -12, 8, 28]) ellipse(lx, ly + dy, 44, 3, rgb(214, 120, 56, 160));
  rect(lx - 14, ly - 58, lx + 14, ly - 46, rgb(120, 66, 40));
  rect(lx - 14, ly + 46, lx + 14, ly + 58, rgb(120, 66, 40));
  circle(lx, ly, 10, rgb(200, 52, 44));
}

// Menu board.
rect(742, 336, 968, 486, rgb(70, 44, 30));
rect(756, 350, 954, 472, rgb(255, 240, 214));
for (let i = 0; i < 4; i++) {
  rect(776, 372 + i * 26, 876, 380 + i * 26, rgb(120, 80, 56));
  circle(916, 376 + i * 26, 9, i % 2 ? rgb(242, 116, 92) : rgb(74, 160, 84));
}

// Big stock pot on the right burner.
rect(700, 742, 946, 762, rgb(52, 40, 40));
for (let i = 0; i < 5; i++) circle(726 + i * 48, 736, 13, rgb(255, 122, 48, 210)); // flames
rect(688, 612, 958, 748, rgb(150, 158, 168));
rect(688, 612, 958, 640, rgb(178, 186, 196));
ellipse(823, 612, 135, 26, rgb(196, 204, 214));
ellipse(823, 612, 118, 20, rgb(244, 164, 62)); // broth surface
for (let i = 0; i < 5; i++)
  ring(752 + i * 36, 610 + (i % 2 ? 5 : -4), 13, 5, rgb(255, 226, 150));
rect(672, 648, 694, 668, rgb(110, 116, 126));
rect(952, 648, 974, 668, rgb(110, 116, 126));
steam(768, 560, 1.15);
steam(852, 548, 1.3);

// Counter across the bottom.
rect(0, 800, W, 1024, rgb(122, 72, 42));
rect(0, 800, W, 830, rgb(158, 96, 54));
for (let i = 0; i < 9; i++) rect(40 + i * 116, 852, 46 + i * 116, 1024, rgb(104, 60, 34));
rect(0, 788, W, 802, rgb(84, 48, 28));

// ---------- the octopus chef ----------
const HX = 408, HY = 512; // head centre

// Eight tentacles first, so the head sits on top of their roots.
// 1. Stirring the pot with a ladle.
tentacle(HX + 120, HY + 60, 660, 470, 806, 566, 34, 17, CORAL);
line(806, 566, 770, 622, 9, rgb(90, 58, 36));
ellipse(764, 632, 24, 13, rgb(150, 96, 54));
// 2. Lifting noodles high with chopsticks.
tentacle(HX + 96, HY - 96, 640, 300, 742, 356, 32, 16, CORAL);
line(742, 356, 812, 300, 7, rgb(90, 58, 36));
line(750, 368, 822, 322, 7, rgb(90, 58, 36));
for (let i = 0; i < 6; i++) {
  const x = 786 + i * 7;
  line(x, 316 + (i % 2) * 8, x - 6, 452 + (i % 3) * 22, 5, rgb(255, 226, 150));
}
bowl(806, 486, 0.72, rgb(178, 52, 52));
// 3. Serving a finished bowl toward the viewer.
tentacle(HX + 60, HY + 150, 560, 800, 618, 736, 36, 18, CORAL);
bowl(640, 712, 0.95, rgb(46, 110, 128));
// 4. Ringing the service bell.
tentacle(HX - 150, HY + 90, 150, 700, 168, 772, 34, 17, CORAL);
ellipse(168, 792, 44, 26, rgb(232, 184, 74));
rect(116, 806, 220, 818, rgb(196, 148, 52));
circle(168, 760, 9, rgb(196, 148, 52));
for (const [sx, sy] of [[108, 742], [228, 742], [168, 716]] as const)
  circle(sx, sy, 6, rgb(255, 226, 150));
// 5. Shaking spice over the counter bowl.
tentacle(HX - 170, HY - 40, 120, 470, 214, 560, 32, 16, CORAL);
rect(196, 512, 234, 566, rgb(200, 52, 44));
rect(192, 500, 238, 516, rgb(240, 240, 240));
for (let i = 0; i < 14; i++)
  circle(196 + ((i * 37) % 44), 580 + ((i * 23) % 60), 3.5, rgb(200, 52, 44, 220));
bowl(216, 692, 0.8, rgb(240, 166, 60));
// 6. Holding the order ticket up to read.
tentacle(HX - 110, HY - 150, 196, 300, 268, 352, 30, 15, CORAL);
rect(238, 262, 322, 368, rgb(255, 252, 244));
rect(252, 282, 308, 290, rgb(150, 130, 110));
rect(252, 302, 292, 310, rgb(150, 130, 110));
rect(252, 322, 302, 330, rgb(200, 52, 44));
circle(280, 262, 8, rgb(232, 184, 74));
// 7. Wiping the counter with a towel.
tentacle(HX - 40, HY + 180, 330, 860, 428, 824, 36, 18, CORAL);
ellipse(452, 820, 52, 20, rgb(240, 248, 252));
ellipse(452, 814, 52, 16, rgb(196, 226, 240));
// 8. Waving the next customer in, curled at the tip.
tentacle(HX + 150, HY - 30, 640, 560, 668, 448, 30, 15, CORAL);
ring(676, 428, 22, 26, CORAL);

// Head: big, round, determined.
ellipse(HX, HY, 196, 188, CORAL);
ellipse(HX, HY + 96, 150, 92, CORAL); // jaw blend into tentacles
ellipse(HX - 66, HY - 66, 84, 60, rgb(255, 158, 132, 130)); // sheen
for (const [sx, sy, sr] of [[300, 430, 12], [520, 452, 10], [452, 392, 8], [338, 612, 9]] as const)
  circle(sx, sy, sr, CORAL_D); // spots

// Chef headband (hachimaki) with knot and tails.
for (let y = HY - 168; y < HY - 104; y++) {
  const t = (y - (HY - 168)) / 64;
  const half = 196 * Math.sqrt(Math.max(0, 1 - Math.pow((y - HY) / 188, 2)));
  rect(HX - half, y, HX + half, y + 1, t > 0.82 ? rgb(226, 222, 210) : rgb(255, 252, 246));
}
circle(HX, HY - 136, 30, rgb(214, 48, 44)); // rising-sun disc
circle(HX + 196, HY - 136, 24, rgb(255, 252, 246)); // knot
tentacle(HX + 206, HY - 124, 668, 420, 652, 512, 15, 9, rgb(255, 252, 246), false);
tentacle(HX + 198, HY - 112, 636, 452, 606, 536, 13, 8, rgb(240, 236, 224), false);

// Focused face: angled brows, eyes locked on the pot, small open mouth.
line(HX - 108, HY - 58, HX - 34, HY - 34, 13, rgb(120, 44, 36));
line(HX + 108, HY - 58, HX + 34, HY - 34, 13, rgb(120, 44, 36));
for (const ex of [HX - 70, HX + 70]) {
  ellipse(ex, HY + 2, 34, 40, rgb(255, 255, 255));
  circle(ex + 12, HY + 4, 17, rgb(40, 28, 28)); // pupils toward the pot
  circle(ex + 18, HY - 4, 6, rgb(255, 255, 255));
}
ellipse(HX - 128, HY + 66, 30, 17, rgb(244, 130, 110, 170)); // blush
ellipse(HX + 128, HY + 66, 30, 17, rgb(244, 130, 110, 170));
ellipse(HX + 6, HY + 84, 26, 19, rgb(122, 44, 38)); // mouth, mid-call
ellipse(HX + 6, HY + 92, 15, 9, rgb(214, 96, 92)); // tongue
circle(HX + 168, HY - 66, 8, rgb(190, 226, 250)); // sweat drop of effort
ellipse(HX + 168, HY - 52, 7, 11, rgb(190, 226, 250));

// Extra bowls waiting on the counter + chopstick rest.
bowl(112, 884, 0.62, rgb(178, 52, 52));
bowl(918, 884, 0.62, rgb(46, 110, 128));
line(872, 838, 946, 806, 6, rgb(90, 58, 36));
line(878, 850, 952, 822, 6, rgb(90, 58, 36));

// Warm vignette.
for (let y = 0; y < H; y += 4)
  for (let x = 0; x < W; x += 4) {
    const d = Math.hypot(x - 512, y - 500) / 720;
    if (d > 0.72) rect(x, y, x + 4, y + 4, rgb(40, 16, 12, Math.min(120, (d - 0.72) * 260)));
  }

// ---------- PNG encoding (no dependencies) ----------
const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function validate(png: Buffer): void {
  if (W !== 1024 || H !== 1024) throw new Error("canvas must be 1024x1024");
  if (px.length !== W * H * 4) throw new Error("pixel buffer size mismatch");
  if (png.length === 0 || png.length > 1_048_576)
    throw new Error(`PNG must be 1..1048576 bytes, got ${png.length}`);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!sig.every((b, i) => png[i] === b)) throw new Error("missing PNG signature");
  // IHDR must declare exactly 1024x1024, and every sampled pixel opaque:
  if (png.readUInt32BE(16) !== 1024 || png.readUInt32BE(20) !== 1024)
    throw new Error("IHDR dimensions are not 1024x1024");
  for (let i = 3; i < px.length; i += 4 * 613)
    if (px[i] !== 255) throw new Error("found a non-opaque pixel");
  // The picture must actually be painted, not a blank fill:
  const colours = new Set<number>();
  for (let i = 0; i < px.length; i += 4 * 997) colours.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
  if (colours.size < 24) throw new Error(`scene looks blank: only ${colours.size} sampled colours`);
}

const png = encodePng();
validate(png);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`Eight Arms, One Ramen Pot: wrote /output/entry.png (${W}x${H}, ${png.length} bytes)`);
