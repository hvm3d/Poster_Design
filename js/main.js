(function () {
  const fa = (value) => String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[digit]);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const form = document.querySelector("#brief");
  const titleInput = document.querySelector("#title");
  const dateInput = document.querySelector("#date");
  const placeInput = document.querySelector("#place");
  const promptInput = document.querySelector("#prompt");
  const status = document.querySelector("#status");
  const reading = document.querySelector("#reading");
  const readMood = document.querySelector("#read-mood");
  const readColor = document.querySelector("#read-color");
  const readLayout = document.querySelector("#read-layout");
  const readKind = document.querySelector("#read-kind");
  const readNote = document.querySelector("#read-note");
  const opener = document.querySelector("#opener");
  const heroLine = document.querySelector("#hero-line");
  const kicker = document.querySelector("#kicker");
  const lead = document.querySelector("#lead");
  const hint = document.querySelector("#hint");
  const rule = document.querySelector("#rule");
  const orb = document.querySelector("#orb");
  const spot = document.querySelector("#spot");
  const curtain = document.querySelector("#curtain");
  const curtainWorld = document.querySelector("#curtain-world");
  const curtainReveal = document.querySelector("#curtain-reveal");
  const curtainShadow = document.querySelector("#curtain-shadow");
  const halfLeft = document.querySelector("#half-left");
  const halfRight = document.querySelector("#half-right");
  const curtainPoster = document.querySelector("#curtain-poster");
  const stage = document.querySelector("#stage");
  const rig = document.querySelector("#rig");
  const wash = document.querySelector("#wash");
  const pressWord = document.querySelector("#press-word");
  const sheet = document.querySelector(".sheet");
  const roller = document.querySelector(".roller");
  const phrases = ["پوستر را بگو.", "پرامپت را بخوان.", "حالا چاپش کن."];
  const pressWords = ["کاغذ", "مرکب", "تصویر", "حروف", "آماده"];
  const meter = document.querySelector(".meter span");
  const pct = document.querySelector("#pct");
  const metaTitle = document.querySelector("#meta-title");
  const metaSub = document.querySelector("#meta-sub");
  const metaSwatch = document.querySelector("#meta-swatch");
  const metaLayout = document.querySelector("#meta-layout");
  const canvas = document.querySelector("#poster");
  const engine = PosterEngine(canvas);

  let variant = 0;
  let frame = 0;
  let lastPct = -1;
  let lastStep = -1;
  let sheetHeight = 0;
  let travel = 1;
  let openerTravel = 1;
  let curtainTravel = 1;
  let heroIndex = -1;
  let wordIndex = -1;
  let aimX = 0;
  let aimY = 0;
  let tiltX = 0;
  let tiltY = 0;
  const wide = window.matchMedia("(min-width: 981px)");

  function spec() {
    return {
      title: titleInput.value.trim(),
      date: dateInput.value.trim(),
      place: placeInput.value.trim(),
      prompt: promptInput.value.trim(),
      variant
    };
  }

  function showMeta() {
    const meta = engine.getMeta();
    metaTitle.textContent = meta.title || "بدون عنوان";
    engine.paintStill(curtainPoster);
    metaSub.textContent = [meta.date, meta.place].filter(Boolean).join("  ·  ");
    metaSwatch.textContent = meta.swatch;
    metaLayout.textContent = meta.layout;
    canvas.setAttribute("aria-label", "پوستر " + (meta.title || ""));
    readMood.textContent = meta.mood;
    readColor.textContent = meta.swatch;
    readLayout.textContent = meta.layout;
    readKind.textContent = meta.kind;
    const kept = [meta.title, meta.date, meta.place].filter(Boolean).join("، ");
    readNote.textContent = kept
      ? "این‌ها دقیق ماندند: " + kept + "."
      : "نام، تاریخ و محل همان چیزی است که نوشته شده.";
    reading.hidden = false;
  }

  function unit(top, distance) {
    if (distance <= 1) return 1;
    return Math.min(Math.max(-top, 0), distance) / distance;
  }

  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }

  function smoother(value) {
    const t = clamp01(value);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function buildCurtain(half, side) {
    for (let i = 0; i < 18; i += 1) {
      const pleat = document.createElement("div");
      pleat.className = "pleat";
      const deep = 7 + (i % 4) * 2;
      const mid = 24 + (i % 5) * 3;
      const sheen = 46 - (i % 3) * 6;
      pleat.style.background =
        "linear-gradient(90deg, hsl(350, 42%, " + deep + "%) 0%, hsl(352, 58%, " + mid + "%) 20%, hsl(356, 52%, " + sheen + "%) 43%, hsl(348, 50%, " + (mid - 8) + "%) 72%, hsl(345, 36%, 6%) 100%), linear-gradient(180deg, rgba(255,220,190,.08), transparent 18%, rgba(0,0,0,.18) 78%, rgba(0,0,0,.45))";
      pleat.style.transform = "translateY(" + ((i % 3) - 1) * 5 + "px)";
      const stain = document.createElement("i");
      const top = 12 + ((i * 17) % 48);
      const sidePos = 18 + ((i * 13) % 40);
      stain.style.top = top + "%";
      stain.style.left = sidePos + "%";
      stain.style.width = 36 + (i % 4) * 10 + "%";
      stain.style.height = 18 + (i % 5) * 6 + "%";
      stain.style.background = "radial-gradient(circle, rgba(28,6,8,.5), transparent 70%)";
      pleat.appendChild(stain);
      const hem = document.createElement("b");
      hem.className = "hem";
      pleat.appendChild(hem);
      half.appendChild(pleat);
    }
  }

  buildCurtain(halfLeft, "left");
  buildCurtain(halfRight, "right");

  function nudge(p, at) {
    const distance = Math.abs(p - at);
    if (distance > 0.03) return 0;
    return Math.sin((1 - distance / 0.03) * Math.PI) * 22;
  }

  function writePhrase(text) {
    heroLine.replaceChildren();
    text.split(" ").forEach((part, index, all) => {
      const word = document.createElement("span");
      word.className = "word";
      word.textContent = part;
      heroLine.appendChild(word);
      if (index < all.length - 1) heroLine.appendChild(document.createTextNode(" "));
    });
  }

  function restOpen() {
    if (heroIndex !== 0) {
      heroIndex = 0;
      writePhrase(phrases[0]);
    }
    heroLine.querySelectorAll(".word").forEach((word) => {
      word.style.opacity = "1";
      word.style.transform = "none";
    });
    form.style.opacity = "1";
    form.style.transform = "none";
    lead.style.opacity = "1";
    lead.style.transform = "none";
    kicker.style.opacity = "1";
    kicker.style.transform = "none";
    hint.style.opacity = "1";
    rule.style.transform = "none";
    orb.style.transform = "none";
  }

  function holdOpen(p) {
    if (reduce || !wide.matches) {
      restOpen();
      return;
    }
    const index = Math.min(phrases.length - 1, Math.floor(p * phrases.length));
    const local = p * phrases.length - index;
    if (index !== heroIndex) {
      heroIndex = index;
      writePhrase(phrases[index]);
    }
    heroLine.querySelectorAll(".word").forEach((word, i) => {
      const boost = index === 0 && p < 0.18 ? 0.9 : 0.1;
      const shown = clamp01((local - i * 0.12 + boost) / 0.46);
      word.style.opacity = shown.toFixed(3);
      word.style.transform = "translate3d(" + (tiltX * 14).toFixed(1) + "px," + ((1 - shown) * 52 + tiltY * 10).toFixed(1) + "px,0)";
    });
    const enter = clamp01(p / 0.24);
    form.style.opacity = (0.9 + enter * 0.1).toFixed(3);
    form.style.transform = "translate3d(" + ((1 - enter) * -72 + tiltX * -18).toFixed(1) + "px," + ((1 - enter) * 26 + tiltY * 12).toFixed(1) + "px,0)";
    const leadT = clamp01(0.35 + p / 0.4);
    lead.style.opacity = leadT.toFixed(3);
    lead.style.transform = "translate3d(0," + ((1 - leadT) * 28).toFixed(1) + "px,0)";
    const kick = clamp01(0.4 + p / 0.25);
    kicker.style.opacity = kick.toFixed(3);
    kicker.style.transform = "translate3d(" + ((1 - kick) * 30).toFixed(1) + "px,0,0)";
    hint.style.opacity = clamp01(0.2 + p / 0.35).toFixed(3);
    rule.style.transform = "scaleX(" + clamp01(0.08 + p / 0.3).toFixed(3) + ")";
    orb.style.transform = "translate3d(" + ((0.2 - p) * 120 + tiltX * 46).toFixed(1) + "px," + (p * 70 + tiltY * 28).toFixed(1) + "px,0) scale(" + (0.7 + p * 0.8).toFixed(3) + ")";
  }

  function easePointer() {
    if (reduce) return false;
    tiltX += (aimX - tiltX) * 0.075;
    tiltY += (aimY - tiltY) * 0.075;
    return Math.abs(aimX - tiltX) + Math.abs(aimY - tiltY) > 0.003;
  }

  function paint() {
    frame = 0;
    const moving = easePointer();
    const openerBox = opener.getBoundingClientRect();
    holdOpen(reduce ? 1 : unit(openerBox.top, openerTravel));

    const curtainBox = curtain.getBoundingClientRect();
    const curtainP = reduce ? 1 : unit(curtainBox.top, curtainTravel);
    const approach = smoother(clamp01(curtainP / 0.5));
    const parted = smoother(clamp01((curtainP - 0.36) / 0.64));
    const depth = 0.36 + approach * 0.7;
    curtainWorld.style.transform = "translate3d(0," + ((1 - approach) * 36).toFixed(2) + "px,0) rotateX(" + ((1 - approach) * 12).toFixed(2) + "deg) scale(" + depth.toFixed(4) + ")";
    const gather = 1 - parted * 0.38;
    halfLeft.style.transform = "translate3d(" + (-parted * 58).toFixed(2) + "%,0,0) scaleX(" + gather.toFixed(4) + ")";
    halfRight.style.transform = "translate3d(" + (parted * 58).toFixed(2) + "%,0,0) scaleX(" + gather.toFixed(4) + ")";
    curtainReveal.style.opacity = (0.15 + parted * 0.85).toFixed(3);
    curtainReveal.style.transform = "scale(" + (0.9 + parted * 0.1).toFixed(4) + ")";
    curtainShadow.style.opacity = (0.15 + approach * 0.7).toFixed(3);
    curtainShadow.style.transform = "scaleX(" + (0.35 + approach * 0.9).toFixed(3) + ")";

    const stageBox = stage.getBoundingClientRect();
    const p = reduce ? 1 : unit(stageBox.top, travel);
    const state = engine.render(p);
    const enter = clamp01(p / 0.18);
    const ease = enter * enter * (3 - 2 * enter);
    const push = clamp01((p - 0.16) / 0.74);
    const rotX = (1 - ease) * 36;
    const scale = 0.62 + ease * 0.38 + push * 0.16;
    const shift = nudge(p, 0.34) - nudge(p, 0.66);
    rig.style.transform = "translate3d(" + (shift + tiltX * 22).toFixed(2) + "px," + ((1 - ease) * 48 + tiltY * 14).toFixed(1) + "px,0) rotateX(" + (rotX + tiltY * 9).toFixed(2) + "deg) rotateY(" + (tiltX * -12).toFixed(2) + "deg) scale(" + scale.toFixed(4) + ")";
    wash.style.transform = "scaleY(" + Math.max(0.05, state.head).toFixed(4) + ")";
    pressWord.style.transform = "translate3d(" + ((0.55 - p) * 28 + tiltX * -6).toFixed(2) + "vw," + (tiltY * 3).toFixed(2) + "vh,0)";
    spot.style.transform = "translate3d(" + ((tiltX * 0.5 + 0.5) * window.innerWidth).toFixed(1) + "px," + ((tiltY * 0.5 + 0.5) * window.innerHeight).toFixed(1) + "px,0)";

    const headPx = Math.round(sheetHeight * state.head);
    roller.style.transform = "translate3d(0," + headPx + "px,0)";
    roller.style.opacity = state.head > 0.02 && state.head < 0.985 ? "1" : "0";
    sheet.style.setProperty("--marks", state.p > 0.88 ? String((state.p - 0.88) / 0.12) : "0");
    meter.style.transform = "scaleX(" + state.p.toFixed(4) + ")";

    const nextPct = Math.round(state.p * 100);
    if (nextPct !== lastPct) {
      lastPct = nextPct;
      pct.firstChild.textContent = fa(nextPct);
    }
    const step = state.p >= 0.97 ? 4 : state.p >= 0.72 ? 3 : state.p >= 0.46 ? 2 : state.p >= 0.16 ? 1 : 0;
    if (step !== lastStep) lastStep = step;
    if (step !== wordIndex) {
      wordIndex = step;
      pressWord.textContent = pressWords[step];
    }
    if (moving) requestPaint();
  }

  function requestPaint() {
    if (frame) return;
    frame = requestAnimationFrame(paint);
  }

  function apply(shouldScroll, note) {
    engine.setSpec(spec());
    showMeta();
    status.textContent = note;
    lastPct = -1;
    lastStep = -1;
    paint();
    if (shouldScroll) {
      curtain.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  function measure() {
    sheetHeight = document.querySelector(".sheet-inner").clientHeight;
    travel = Math.max(1, stage.offsetHeight - window.innerHeight);
    openerTravel = Math.max(1, opener.offsetHeight - window.innerHeight);
    curtainTravel = Math.max(1, curtain.offsetHeight - window.innerHeight);
    requestPaint();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!titleInput.value.trim()) {
      titleInput.classList.add("bad");
      titleInput.focus();
      status.textContent = "نام رویداد لازم است.";
      return;
    }
    titleInput.classList.remove("bad");
    variant = 0;
    apply(true, "پرامپت خوانده شد. اسکرول کن تا پرده کنار برود.");
  });

  titleInput.addEventListener("input", () => titleInput.classList.remove("bad"));

  document.querySelectorAll(".chips button").forEach((button) => {
    button.addEventListener("click", () => {
      titleInput.value = button.dataset.title;
      dateInput.value = button.dataset.date;
      placeInput.value = button.dataset.place;
      promptInput.value = button.dataset.prompt;
      variant = 0;
      apply(true, "این پرامپت خوانده شد. اسکرول کن تا پرده کنار برود.");
    });
  });

  document.querySelector("#reflow").addEventListener("click", () => {
    variant = (variant + 1) % 3;
    apply(true, "چیدمان عوض شد. اسکرول، چاپ را از اول نشان می‌دهد.");
  });

  document.querySelector("#download").addEventListener("click", () => {
    const name = (titleInput.value.trim() || "poster").replace(/[\\/:*?"<>|]/g, "").slice(0, 40);
    engine.exportPNG("mehr-" + name + ".png");
  });

  window.addEventListener("pointermove", (event) => {
    aimX = (event.clientX / window.innerWidth) * 2 - 1;
    aimY = (event.clientY / window.innerHeight) * 2 - 1;
    requestPaint();
  }, { passive: true });

  window.addEventListener("scroll", requestPaint, { passive: true });
  window.addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.querySelector(".sheet-inner"));

  document.fonts.ready.then(() => {
    document.fonts.load("900 120px Vazirmatn").then(() => {
      apply(false, "پرامپت نمونه خوانده شد. عوضش کن، یا اسکرول کن.");
      measure();
    });
  });
})();
