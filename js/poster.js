(function () {
  const W = 900;
  const H = 1273;
  const LAYOUTS = ["بلوک رنگی", "نوار کناری", "قاب مرکزی"];

  const MOODS = [
    { keys: ["تاریک", "شب", "مه", "سینما", "فیلم"], name: "سینمایی", bg: "#10182a", accent: "#d7a15f" },
    { keys: ["گرم", "طلا", "پاییز", "خورشید"], name: "گرم", bg: "#2a140c", accent: "#ee9b45" },
    { keys: ["قرمز", "هیجان", "انرژی", "پرانرژی"], name: "پرانرژی", bg: "#1c0809", accent: "#ff3b30" },
    { keys: ["سبز", "طبیعت"], name: "طبیعی", bg: "#07140f", accent: "#b6f25c" },
    { keys: ["موسیقی", "کنسرت", "صدا"], name: "موسیقی", bg: "#14081c", accent: "#d6ff3c" },
    { keys: ["مینیمال", "ساده", "سفید"], name: "مینیمال", bg: "#f3efe6", accent: "#c45c26" },
    { keys: ["آبی", "دریا", "سرد"], name: "سرد", bg: "#071820", accent: "#3ee0d2" },
    { keys: ["بنفش", "رویا"], name: "رویا", bg: "#160a22", accent: "#c084fc" }
  ];

  const COLORS = [
    { keys: ["سرمه‌ای", "سرمه", "کبود"], name: "سرمه‌ای", hex: "#10203a" },
    { keys: ["مسی", "مس"], name: "مسی", hex: "#b87333" },
    { keys: ["طلایی", "طلا"], name: "طلایی", hex: "#e0b15a" },
    { keys: ["مشکی", "سیاه"], name: "مشکی", hex: "#141414" },
    { keys: ["سفید"], name: "سفید", hex: "#f4f0e6" },
    { keys: ["قرمز", "سرخ"], name: "قرمز", hex: "#e10600" },
    { keys: ["آبی"], name: "آبی", hex: "#165dff" },
    { keys: ["سبز"], name: "سبز", hex: "#1f8a4c" },
    { keys: ["بنفش"], name: "بنفش", hex: "#7c3aed" },
    { keys: ["نارنجی"], name: "نارنجی", hex: "#ff7a18" },
    { keys: ["صورتی"], name: "صورتی", hex: "#ff4f93" },
    { keys: ["زرد"], name: "زرد", hex: "#f5d90a" },
    { keys: ["فیروزه‌ای", "فیروزه"], name: "فیروزه‌ای", hex: "#1ec8c8" }
  ];

  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function themeFrom(prompt) {
    const text = prompt || "";
    let mood = MOODS[0];
    let best = 0;
    MOODS.forEach((item) => {
      const score = item.keys.reduce((sum, key) => sum + (text.includes(key) ? key.length : 0), 0);
      if (score > best) {
        best = score;
        mood = item;
      }
    });
    const found = COLORS.filter((item) => item.keys.some((key) => text.includes(key)));
    let bg = mood.bg;
    let accent = mood.accent;
    let swatch = mood.name;
    if (found.length >= 2) {
      const darker = lum(found[0].hex) <= lum(found[1].hex) ? found[0] : found[1];
      const lighter = darker === found[0] ? found[1] : found[0];
      bg = darker.hex;
      accent = lighter.hex;
      swatch = found[0].name + " و " + found[1].name;
    } else if (found.length === 1) {
      if (lum(found[0].hex) < 140) bg = found[0].hex;
      else accent = found[0].hex;
      swatch = found[0].name;
    }
    if (Math.abs(lum(bg) - lum(accent)) < 55) {
      accent = lum(bg) > 150 ? "#1a120b" : "#e7a15a";
    }
    const light = lum(bg) > 168;
    return {
      bg,
      accent,
      fg: light ? "#171411" : "#f4efe6",
      light,
      name: mood.name,
      swatch
    };
  }

  function kindOf(prompt) {
    const pairs = [
      ["نمایشگاه", "نمایشگاه"],
      ["کنسرت", "کنسرت"],
      ["موسیقی", "موسیقی"],
      ["فیلم", "فیلم"],
      ["سینما", "سینما"],
      ["نمایش", "نمایش"],
      ["همایش", "همایش"]
    ];
    for (const [key, label] of pairs) {
      if (prompt.includes(key)) return label;
    }
    return "رویداد";
  }

  function pickLayout(spec) {
    const prompt = spec.prompt || "";
    let base = hash((spec.title || "") + "|" + prompt) % 3;
    if (/مینیمال|ساده/.test(prompt)) base = 1;
    else if (/قاب|رسمی/.test(prompt)) base = 2;
    else if (/سینما|فیلم|مه/.test(prompt)) base = 0;
    return (base + (spec.variant || 0)) % 3;
  }

  function wrap(ctx, text, maxWidth) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    const pushWord = (word) => {
      if (ctx.measureText(word).width <= maxWidth) {
        const test = line ? line + " " + word : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
        return;
      }
      if (line) {
        lines.push(line);
        line = "";
      }
      let chunk = "";
      for (const ch of word) {
        const test = chunk + ch;
        if (ctx.measureText(test).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = test;
        }
      }
      line = chunk;
    };
    words.forEach(pushWord);
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }

  function drawLines(ctx, lines, x, top, size, align, color) {
    ctx.font = "900 " + size + "px Vazirmatn";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    ctx.direction = "rtl";
    const lh = size * 1.12;
    lines.forEach((line, index) => ctx.fillText(line, x, top + index * lh));
    return lines.length * lh;
  }

  function fitLines(ctx, text, maxWidth, maxHeight, maxSize) {
    let size = maxSize;
    let lines = [];
    while (size > 34) {
      ctx.font = "900 " + size + "px Vazirmatn";
      lines = wrap(ctx, text, maxWidth);
      if (lines.length * size * 1.12 <= maxHeight) break;
      size -= 2;
    }
    return { size, lines };
  }

  function hairline(ctx, color, margin) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(margin + 0.5, margin + 0.5, W - margin * 2, H - margin * 2);
    ctx.restore();
  }

  function drawCinema(layers, spec, theme) {
    const [ink, shape, type] = layers;
    ink.fillStyle = theme.bg;
    ink.fillRect(0, 0, W, H);
    ink.fillStyle = theme.accent;
    ink.beginPath();
    ink.arc(250, 300, 250, 0, Math.PI * 2);
    ink.fill();
    ink.globalAlpha = 1;
    if (!theme.light) {
      const fade = ink.createLinearGradient(0, H * 0.52, 0, H);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,0.55)");
      ink.fillStyle = fade;
      ink.fillRect(0, H * 0.52, W, H * 0.48);
    }

    shape.strokeStyle = theme.fg;
    shape.lineWidth = 2;
    shape.globalAlpha = 0.55;
    shape.beginPath();
    shape.arc(250, 300, 300, 0, Math.PI * 2);
    shape.stroke();
    shape.globalAlpha = 1;
    shape.strokeStyle = theme.accent;
    shape.lineWidth = 10;
    shape.beginPath();
    shape.arc(690, 230, 108, 0, Math.PI * 2);
    shape.stroke();
    shape.fillStyle = theme.fg;
    for (let i = 0; i < 9; i++) {
      shape.globalAlpha = 0.35;
      shape.fillRect(72, 620 + i * 16, 150 - i * 8, 3);
    }
    shape.globalAlpha = 1;
    hairline(shape, theme.fg, 36);

    const right = W - 72;
    type.direction = "rtl";
    type.textBaseline = "top";
    type.fillStyle = theme.fg;
    type.font = "500 22px Vazirmatn";
    type.textAlign = "right";
    type.fillText("مُهر  ·  " + kindOf(spec.prompt || ""), right, 78);
    const fitted = fitLines(type, spec.title || "بدون عنوان", W - 144, 420, 128);
    const blockH = fitted.lines.length * fitted.size * 1.12;
    drawLines(type, fitted.lines, right, H - 210 - blockH, fitted.size, "right", theme.fg);
    type.strokeStyle = theme.fg;
    type.globalAlpha = 0.4;
    type.beginPath();
    type.moveTo(72, H - 150);
    type.lineTo(W - 72, H - 150);
    type.stroke();
    type.globalAlpha = 1;
    type.font = "500 24px Vazirmatn";
    type.textAlign = "right";
    type.fillText(spec.date || "", right, H - 128);
    type.textAlign = "left";
    type.fillText(spec.place || "", 72, H - 128);
  }

  function drawSwiss(layers, spec, theme) {
    const [ink, shape, type] = layers;
    const barW = 280;
    const barX = W - barW;
    ink.fillStyle = theme.bg;
    ink.fillRect(0, 0, W, H);
    ink.fillStyle = theme.accent;
    ink.fillRect(barX, 0, barW, H);

    shape.strokeStyle = theme.fg;
    shape.lineWidth = 2;
    shape.globalAlpha = 0.75;
    shape.beginPath();
    shape.arc(210, 1040, 150, 0, Math.PI * 2);
    shape.stroke();
    shape.globalAlpha = 1;
    shape.fillStyle = theme.bg;
    shape.fillRect(barX + 78, 470, 110, 110);
    hairline(shape, theme.light ? "#171411" : "#f4efe6", 28);

    const onBar = lum(theme.accent) > 150 ? "#1a120b" : "#f4efe6";
    type.fillStyle = onBar;
    type.textAlign = "right";
    type.textBaseline = "top";
    type.direction = "rtl";
    type.font = "700 22px Vazirmatn";
    type.fillText("مُهر", W - 36, 48);
    type.font = "500 20px Vazirmatn";
    type.fillText(kindOf(spec.prompt || ""), W - 36, 84);
    type.font = "500 22px Vazirmatn";
    const dateLines = wrap(type, spec.date || "", barW - 64);
    dateLines.forEach((line, index) => {
      type.fillText(line, W - 36, H - 140 + index * 28);
    });

    const fitted = fitLines(type, spec.title || "بدون عنوان", barX - 130, 460, 104);
    const titleTop = 170;
    const block = drawLines(type, fitted.lines, barX - 48, titleTop, fitted.size, "right", theme.fg);
    type.font = "500 24px Vazirmatn";
    type.fillStyle = theme.fg;
    type.textAlign = "right";
    type.fillText(spec.place || "", barX - 48, titleTop + block + 36);
  }

  function drawFrame(layers, spec, theme) {
    const [ink, shape, type] = layers;
    ink.fillStyle = theme.bg;
    ink.fillRect(0, 0, W, H);
    const mark = (spec.title || "م").trim().charAt(0) || "م";
    ink.globalAlpha = theme.light ? 0.12 : 0.24;
    ink.fillStyle = theme.accent;
    ink.font = "900 860px Vazirmatn";
    ink.textAlign = "center";
    ink.textBaseline = "middle";
    ink.direction = "rtl";
    ink.fillText(mark, W / 2, H / 2 + 30);
    ink.globalAlpha = 1;

    shape.strokeStyle = theme.accent;
    shape.lineWidth = 3;
    shape.strokeRect(52.5, 52.5, W - 105, H - 105);
    shape.lineWidth = 1;
    shape.globalAlpha = 0.7;
    shape.strokeRect(70.5, 70.5, W - 141, H - 141);
    shape.globalAlpha = 1;
    shape.beginPath();
    shape.arc(W / 2, 168, 46, 0, Math.PI * 2);
    shape.stroke();

    type.fillStyle = theme.fg;
    type.textAlign = "center";
    type.textBaseline = "middle";
    type.direction = "rtl";
    type.font = "700 28px Vazirmatn";
    type.fillText("م", W / 2, 172);
    const fitted = fitLines(type, spec.title || "بدون عنوان", W - 220, 460, 120);
    const blockH = fitted.lines.length * fitted.size * 1.12;
    const top = H / 2 - blockH / 2 + 40;
    drawLines(type, fitted.lines, W / 2, top, fitted.size, "center", theme.fg);
    type.fillStyle = theme.accent;
    type.fillRect(W / 2 - 36, top + blockH + 16, 72, 6);
    type.fillStyle = theme.fg;
    type.font = "500 24px Vazirmatn";
    type.textAlign = "center";
    type.textBaseline = "top";
    const meta = [spec.date, spec.place].filter(Boolean).join("   ·   ");
    type.fillText(meta, W / 2, H - 150);
    type.font = "500 18px Vazirmatn";
    type.globalAlpha = 0.7;
    type.fillText(kindOf(spec.prompt || ""), W / 2, H - 112);
    type.globalAlpha = 1;
  }

  function ramp(p, a, b) {
    const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function PosterEngine(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const view = canvas.getContext("2d", { alpha: true });
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    view.setTransform(dpr, 0, 0, dpr, 0, 0);

    const layers = [0, 1, 2].map(() => {
      const c = document.createElement("canvas");
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
      const ctx = c.getContext("2d", { alpha: true });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { c, ctx };
    });

    let meta = { layout: "بلوک رنگی", swatch: "سینمایی", title: "", date: "", place: "" };
    let bucket = "";

    function paintView(cuts) {
      view.setTransform(dpr, 0, 0, dpr, 0, 0);
      view.clearRect(0, 0, W, H);
      cuts.forEach((amount, index) => {
        if (amount <= 0.001) return;
        const sh = Math.max(1, Math.round(H * dpr * amount));
        view.drawImage(layers[index].c, 0, 0, layers[index].c.width, sh, 0, 0, W, sh / dpr);
      });
    }

    function setSpec(spec) {
      layers.forEach((layer) => layer.ctx.clearRect(0, 0, W, H));
      const theme = themeFrom(spec.prompt || "");
      const layout = pickLayout(spec);
      const ctxs = layers.map((layer) => layer.ctx);
      if (layout === 1) drawSwiss(ctxs, spec, theme);
      else if (layout === 2) drawFrame(ctxs, spec, theme);
      else drawCinema(ctxs, spec, theme);
      meta = {
        layout: LAYOUTS[layout],
        swatch: theme.swatch,
        mood: theme.name,
        kind: kindOf(spec.prompt || ""),
        title: spec.title || "",
        date: spec.date || "",
        place: spec.place || ""
      };
      bucket = "";
    }

    function render(progress) {
      const p = Math.min(1, Math.max(0, progress));
      const cuts = [ramp(p, 0.02, 0.36), ramp(p, 0.24, 0.64), ramp(p, 0.5, 0.9)];
      const key = cuts.map((value) => (value * 420) | 0).join(".");
      if (key !== bucket) {
        bucket = key;
        paintView(cuts);
      }
      let head = 0;
      for (const amount of cuts) {
        if (amount <= 0.001) break;
        head = amount;
        if (amount < 0.995) break;
      }
      return { p, head };
    }

    function exportPNG(filename) {
      const margin = 64;
      const out = document.createElement("canvas");
      out.width = Math.round((W + margin * 2) * dpr);
      out.height = Math.round((H + margin * 2) * dpr);
      const ctx = out.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#e6dfd3";
      ctx.fillRect(0, 0, W + margin * 2, H + margin * 2);
      layers.forEach((layer) => ctx.drawImage(layer.c, margin, margin, W, H));
      ctx.strokeStyle = "#2a2622";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(margin - 34, margin);
      ctx.lineTo(margin - 10, margin);
      ctx.moveTo(margin, margin - 34);
      ctx.lineTo(margin, margin - 10);
      ctx.moveTo(margin + W + 10, margin);
      ctx.lineTo(margin + W + 34, margin);
      ctx.moveTo(margin + W, margin - 34);
      ctx.lineTo(margin + W, margin - 10);
      ctx.moveTo(margin - 34, margin + H);
      ctx.lineTo(margin - 10, margin + H);
      ctx.moveTo(margin, margin + H + 10);
      ctx.lineTo(margin, margin + H + 34);
      ctx.moveTo(margin + W + 10, margin + H);
      ctx.lineTo(margin + W + 34, margin + H);
      ctx.moveTo(margin + W, margin + H + 10);
      ctx.lineTo(margin + W, margin + H + 34);
      ctx.stroke();
      out.toBlob((blob) => {
        if (!blob) return;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }, "image/png");
    }

    function paintStill(target) {
      const ctx = target.getContext("2d");
      target.width = Math.round(W * dpr);
      target.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#e7e1d6";
      ctx.fillRect(0, 0, W, H);
      layers.forEach((layer) => ctx.drawImage(layer.c, 0, 0, W, H));
    }

    return {
      setSpec,
      render,
      paintStill,
      exportPNG,
      getMeta: () => meta
    };
  }

  window.PosterEngine = PosterEngine;
})();
