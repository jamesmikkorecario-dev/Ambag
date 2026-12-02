import { CanvasTexture, SRGBColorSpace } from "three";
import { STOPS, formatPeso, formatPesoCents, screens } from "@/lib/content";

/** Logical phone screen size (iPhone 15 points); the canvas is drawn at 2x (1.5x on low-tier devices) for a crisp texture. */
export const SCREEN_W = 393;
export const SCREEN_H = 852;

const TOKENS = [
  "screen",
  "foreground",
  "muted-foreground",
  "accent",
  "accent-solid-from",
  "accent-solid-to",
  "accent-solid-foreground",
  "success",
  "danger",
  "shade",
  "highlight",
  "device",
] as const;
export type Palette = Record<(typeof TOKENS)[number], string>;

/** Resolves light-dark() tokens to concrete colours for the active theme via a probe element. */
export function readPalette(): Palette {
  const probe = document.createElement("span");
  probe.style.display = "none";
  document.body.appendChild(probe);
  const out = {} as Palette;
  for (const t of TOKENS) {
    probe.style.color = `var(--${t})`;
    out[t] = getComputedStyle(probe).color;
  }
  probe.remove();
  return out;
}

export const fontFamily = () => getComputedStyle(document.body).fontFamily;

/** Loads the weights the screens use so the first draw never falls back to a system font. */
export const loadFonts = () =>
  Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 16px ${fontFamily()}`))).then(() => document.fonts.ready);

export function createScreenTextures(anisotropy: number, scale: number) {
  return STOPS.map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(SCREEN_W * scale);
    canvas.height = Math.round(SCREEN_H * scale);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  });
}

/** Draws one stop's screen; callers stagger these because each is a long task on weak CPUs. */
export function paintScreen(t: CanvasTexture, stop: number, p: Palette) {
  const canvas = t.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(canvas.width / SCREEN_W, 0, 0, canvas.height / SCREEN_H, 0, 0);
  ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, SCREEN_W, SCREEN_H, 54);
  ctx.clip();
  ctx.fillStyle = p.screen;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  DRAW[STOPS[stop]](new Pen(ctx, p, fontFamily()));
  ctx.restore();
  t.needsUpdate = true;
}

type Tone = "success" | "muted" | "accent" | "neutral";
type TextOpts = { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; alpha?: number };

class Pen {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly p: Palette,
    readonly font: string,
  ) {}

  text(s: string, x: number, y: number, { size = 15, weight = 400, color = this.p.foreground, align = "left", alpha = 1 }: TextOpts = {}) {
    const c = this.ctx;
    c.font = `${weight} ${size}px ${this.font}`;
    c.textAlign = align;
    c.textBaseline = "alphabetic";
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fillText(s, x, y);
    c.globalAlpha = 1;
  }

  /** Neumorphic raised card: dark shadow bottom-right, highlight top-left. */
  raised(x: number, y: number, w: number, h: number, r: number, fill = this.p.screen) {
    const c = this.ctx;
    c.save();
    c.fillStyle = fill;
    c.shadowBlur = 12;
    c.shadowOffsetX = c.shadowOffsetY = 5;
    c.shadowColor = this.p.shade;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
    c.shadowOffsetX = c.shadowOffsetY = -5;
    c.shadowColor = this.p.highlight;
    c.fill();
    c.restore();
  }

  /** Neumorphic inset well (flat tint + thin shade edge). */
  inset(x: number, y: number, w: number, h: number, r: number) {
    const c = this.ctx;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.globalAlpha = 0.14;
    c.fillStyle = this.p.shade;
    c.fill();
    c.globalAlpha = 1;
  }

  avatar(name: string, cx: number, cy: number, r = 20, tone: string = this.p.accent) {
    const c = this.ctx;
    c.globalAlpha = 0.16;
    c.fillStyle = tone;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    const initials = name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    this.text(initials, cx, cy + r * 0.3, { size: r * 0.8, weight: 700, color: tone, align: "center" });
  }

  tone(t: Tone) {
    return { success: this.p.success, accent: this.p.accent, muted: this.p["muted-foreground"], neutral: this.p.foreground }[t];
  }

  /** Dark pill primary action at the bottom of the screen. */
  action(label: string) {
    const c = this.ctx;
    c.fillStyle = this.p.foreground;
    c.beginPath();
    c.roundRect(24, 742, 345, 58, 29);
    c.fill();
    this.text(label, 196.5, 777, { size: 17, weight: 700, color: this.p.screen, align: "center" });
  }

  /** Words wrapped to maxW; returns the y after the last line. */
  wrap(s: string, x: number, y: number, maxW: number, lineH: number, o: TextOpts) {
    this.ctx.font = `${o.weight ?? 400} ${o.size ?? 15}px ${this.font}`;
    let line = "";
    for (const word of s.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.ctx.measureText(next).width > maxW) {
        this.text(line, x, y, o);
        line = word;
        y += lineH;
      } else line = next;
    }
    this.text(line, x, y, o);
    return y + lineH;
  }

  /** Status bar, dynamic island, home indicator, back link and title. */
  chrome(back: string, title: string, sub?: string) {
    const c = this.ctx;
    const { p } = this;
    this.text("9:41", 40, 36, { size: 16, weight: 700 });
    c.fillStyle = p.foreground;
    for (let i = 0; i < 4; i++) c.fillRect(300 + i * 5, 36 - 4 - i * 2.5, 3, 4 + i * 2.5);
    c.beginPath();
    c.roundRect(325, 24, 26, 12, 3.5);
    c.globalAlpha = 0.9;
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = "#0a0706";
    c.beginPath();
    c.roundRect(138, 14, 117, 34, 17);
    c.fill();
    c.globalAlpha = 0.35;
    c.fillStyle = p.foreground;
    c.beginPath();
    c.roundRect(131.5, 834, 130, 5, 2.5);
    c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = p["muted-foreground"];
    c.lineWidth = 2;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(34, 69);
    c.lineTo(28, 75);
    c.lineTo(34, 81);
    c.stroke();
    this.text(back, 42, 80, { size: 15, weight: 500, color: p["muted-foreground"] });
    this.text(title, 24, 124, { size: 30, weight: 700 });
    if (sub) this.text(sub, 24, 148, { size: 14, color: p["muted-foreground"] });
  }

  segmented(labels: readonly string[], active: number, y: number) {
    const c = this.ctx;
    this.inset(24, y, 345, 44, 22);
    const w = 345 / labels.length;
    this.raised(24 + active * w + 3, y + 3, w - 6, 38, 19);
    labels.forEach((l, i) =>
      this.text(l, 24 + i * w + w / 2, y + 28, {
        size: 14,
        weight: i === active ? 700 : 500,
        align: "center",
        color: i === active ? this.p.foreground : this.p["muted-foreground"],
      }),
    );
    c.globalAlpha = 1;
  }
}

const signed = (n: number) => (n < 0 ? `−${formatPeso(-n)}` : `+${formatPeso(n)}`);

const DRAW: Record<(typeof STOPS)[number], (d: Pen) => void> = {
  overview(d) {
    const s = screens.overview;
    const { ctx: c, p } = d;
    d.chrome(s.back, s.title, s.meta);
    const g = c.createLinearGradient(24, 172, 369, 292);
    g.addColorStop(0, p["accent-solid-from"]);
    g.addColorStop(1, p["accent-solid-to"]);
    d.raised(24, 172, 345, 124, 26, p["accent-solid-to"]);
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(24, 172, 345, 124, 26);
    c.fill();
    d.text(s.totalLabel, 48, 214, { size: 14, weight: 500, color: p["accent-solid-foreground"], alpha: 0.85 });
    d.text(formatPesoCents(s.total), 48, 264, { size: 40, weight: 700, color: p["accent-solid-foreground"] });
    s.rows.forEach((r, i) => {
      const y = 320 + i * 86;
      d.raised(24, y, 345, 70, 22);
      d.avatar(r.name, 62, y + 35, 20);
      d.text(r.name, 94, y + 31, { size: 16, weight: 700 });
      d.text(r.note, 94, y + 52, { size: 13, color: p["muted-foreground"] });
      if (r.amount === 0) {
        c.strokeStyle = p.success;
        c.lineWidth = 3;
        c.lineCap = c.lineJoin = "round";
        c.beginPath();
        c.moveTo(333, y + 36);
        c.lineTo(340, y + 43);
        c.lineTo(351, y + 28);
        c.stroke();
      } else
        d.text(r.tone === "neutral" ? formatPeso(r.amount) : signed(r.amount), 349, y + 41, {
          size: 17,
          weight: 700,
          color: d.tone(r.tone),
          align: "right",
        });
    });
    d.action(s.action);
  },

  add(d) {
    const s = screens.add;
    const { ctx: c, p } = d;
    d.chrome(s.back, s.title);
    d.raised(24, 164, 345, 112, 26);
    d.text(s.expense, 48, 204, { size: 15, weight: 500, color: p["muted-foreground"] });
    d.text(formatPeso(s.amount), 48, 254, { size: 42, weight: 700 });
    d.inset(262, 224, 83, 32, 16);
    d.text(s.paidBy, 303.5, 245, { size: 14, weight: 700, align: "center" });
    d.segmented(s.splitModes, s.activeSplit, 298);
    s.shares.forEach((r, i) => {
      const y = 366 + i * 74;
      d.raised(24, y, 345, 60, 20);
      d.avatar(r.name, 60, y + 30, 18);
      d.text(r.name, 90, y + 36, { size: 16, weight: 700 });
      d.text(formatPeso(r.amount), 349, y + 36, { size: 17, weight: 700, align: "right" });
    });
    c.globalAlpha = 1;
    d.action(s.action);
  },

  scan(d) {
    const s = screens.scan;
    const { ctx: c, p } = d;
    d.chrome(s.back, s.title);
    c.fillStyle = p.success;
    c.beginPath();
    c.arc(34, 160, 5, 0, Math.PI * 2);
    c.fill();
    d.text(s.status, 46, 165, { size: 14, weight: 500, color: p["muted-foreground"] });
    // Receipt paper
    d.raised(24, 184, 345, 480, 20, p.highlight);
    s.lines.forEach((l, i) => {
      const y = 232 + i * 56;
      d.text(l.item, 46, y, { size: 15, weight: 500 });
      d.text(`${l.qty}×`, 46, y + 20, { size: 13, color: p["muted-foreground"] });
      d.text(formatPesoCents(l.amount), 347, y, { size: 15, weight: 700, align: "right" });
      c.strokeStyle = p["muted-foreground"];
      c.globalAlpha = 0.4;
      c.setLineDash([4, 5]);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(46, y + 34);
      c.lineTo(347, y + 34);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
    });
    d.text(formatPesoCents(s.total), 347, 612, { size: 26, weight: 700, align: "right" });
    // Scan line
    const g = c.createLinearGradient(0, 380, 0, 420);
    g.addColorStop(0, "transparent");
    g.addColorStop(1, p.accent);
    c.globalAlpha = 0.28;
    c.fillStyle = g;
    c.fillRect(24, 380, 345, 40);
    c.globalAlpha = 1;
    c.fillStyle = p.accent;
    c.fillRect(24, 419, 345, 3);
    d.action(s.action);
  },

  settle(d) {
    const s = screens.settle;
    const { ctx: c, p } = d;
    d.chrome(s.back, s.title, s.note);
    s.transfers.forEach((t, i) => {
      const y = 176 + i * 96;
      d.raised(24, y, 345, 80, 24);
      d.avatar(t.from, 62, y + 40, 20);
      c.strokeStyle = p["muted-foreground"];
      c.lineWidth = 2;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      c.moveTo(94, y + 40);
      c.lineTo(122, y + 40);
      c.moveTo(115, y + 33);
      c.lineTo(122, y + 40);
      c.lineTo(115, y + 47);
      c.stroke();
      d.avatar(t.to, 154, y + 40, 20, p.success);
      d.text(`${t.from} → ${t.to}`, 188, y + 36, { size: 13, color: p["muted-foreground"] });
      d.text(formatPeso(t.amount), 349, y + 47, { size: 22, weight: 700, align: "right" });
    });
    d.segmented(s.methods, s.activeMethod, 480);
    d.action(s.action);
  },

  utang(d) {
    const s = screens.utang;
    const { ctx: c, p } = d;
    d.chrome(s.back, s.title);
    d.segmented(s.tabs, 0, 164);
    s.rows.forEach((r, i) => {
      const y = 232 + i * 86;
      d.raised(24, y, 345, 70, 22);
      d.avatar(r.name, 62, y + 35, 20);
      d.text(r.name, 94, y + 31, { size: 16, weight: 700 });
      d.text(`${r.group} · ${r.days}d`, 94, y + 52, { size: 13, color: p["muted-foreground"] });
      d.text(formatPeso(r.amount), 349, y + 41, { size: 17, weight: 700, color: p.success, align: "right" });
    });
    // Reminder bubble
    d.inset(24, 504, 345, 100, 22);
    d.wrap(s.reminder, 44, 540, 305, 24, { size: 15, weight: 500 });
    c.globalAlpha = 1;
    d.action(s.action);
  },
};
