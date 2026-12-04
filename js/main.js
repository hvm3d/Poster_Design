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
  const orb = document.querySelector("#orb");
  const spot = document.querySelector("#spot");
  const hero = document.querySelector(".hero");
  const dock = document.querySelector(".dock");
  const actions = document.querySelector(".stack");
  const progressBar = document.querySelector(".print-progress");
  const passLabel = document.querySelector("#print-pass");
  const passNames = ["زمینه", "تصویر", "عنوان", "جزئیات"];
  const printMeter = document.querySelector(".meter");
  const stage = document.querySelector("#stage");
  const sheet = document.querySelector(".sheet");
  const printLight = document.querySelector(".print-light");
  const phrases = ["پوستر را بگو.", "پرامپت را بخوان.", "حالا چاپش کن."];
  const meterSegments = document.querySelectorAll(".meter i");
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
  let sheetHeight = 0;
  let travel = 1;
  let openerTravel = 1;
  let viewportHeight = 1;
  let viewportWidth = 1;
  let stageStart = 0;
  let openerStart = 0;
  let revealProgress = null;
  let lastFrameTime = 0;
  let heroIndex = -1;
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
    orb.style.transform = "translate3d(" + ((0.2 - p) * 120 + tiltX * 46).toFixed(1) + "px," + (p * 70 + tiltY * 28).toFixed(1) + "px,0) scale(" + (0.7 + p * 0.8).toFixed(3) + ")";
  }

  function easePointer() {
    if (reduce) return false;
    tiltX += (aimX - tiltX) * 0.075;
    tiltY += (aimY - tiltY) * 0.075;
    return Math.abs(aimX - tiltX) + Math.abs(aimY - tiltY) > 0.003;
  }

  function paint(time = performance.now()) {
    frame = 0;
    const elapsed = Math.max(10, Math.min(42, time - lastFrameTime));
    lastFrameTime = time;
    const position = window.scrollY;
    const moving = easePointer();
    holdOpen(reduce ? 1 : unit(openerStart - position, openerTravel));
    const approach = smoother((position - stageStart + viewportHeight) / viewportHeight);
    hero.style.setProperty("--hero-light", 1 - approach);

    const target = reduce ? 1 : clamp01((position - stageStart) / (travel * 0.8));
    // Keep rapid wheel input smooth, then settle exactly at the scroll position.
    if (reduce || revealProgress === null) revealProgress = target;
    revealProgress += (target - revealProgress) * (1 - Math.exp(-elapsed / 47));
    if (Math.abs(target - revealProgress) < 0.0007) revealProgress = target;
    const progress = revealProgress;
    const { head, phase, pass, sections } = engine.render(progress);
    const beam = smoother(phase / 0.065) * (1 - smoother((phase - 0.9) / 0.1));
    printLight.style.transform = "translate3d(0," + (sheetHeight * head).toFixed(2) + "px,0)";
    printLight.style.opacity = beam.toFixed(3);
    const finish = smoother((progress - 0.91) / 0.09);
    sheet.style.setProperty("--paper-light", (0.14 + 0.22 * finish).toFixed(3));
    sheet.style.setProperty("--marks", (0.58 * finish).toFixed(3));

    const visibility = reduce ? 1 : smoother((position - stageStart + 130) / 130);
    dock.style.opacity = visibility.toFixed(3);
    actions.inert = progress < 0.995;
    actions.style.opacity = finish.toFixed(3);
    printMeter.style.opacity = visibility.toFixed(3);
    meterSegments.forEach((segment, index) => {
      segment.style.transform = "scaleX(" + sections[index].toFixed(4) + ")";
    });
    const label = passNames[pass] || (progress < 0.995 ? "تکمیل چاپ" : "آمادهٔ دریافت");
    if (passLabel.textContent !== label) passLabel.textContent = label;
    spot.style.transform = "translate3d(" + ((tiltX * 0.5 + 0.5) * viewportWidth).toFixed(1) + "px," + ((tiltY * 0.5 + 0.5) * viewportHeight).toFixed(1) + "px,0)";

    const nextPct = Math.floor(progress * 100);
    if (nextPct !== lastPct) {
      lastPct = nextPct;
      pct.firstChild.textContent = fa(nextPct);
      progressBar.setAttribute("aria-valuenow", nextPct);
    }
    if (moving || progress !== target) requestPaint();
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
    requestPaint();
    if (shouldScroll) {
      stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  function measure() {
    sheetHeight = document.querySelector(".sheet-inner").clientHeight;
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    const position = window.scrollY;
    openerStart = opener.getBoundingClientRect().top + position;
    stageStart = Math.round(stage.getBoundingClientRect().top + position);
    travel = Math.max(1, stage.offsetHeight - viewportHeight);
    openerTravel = Math.max(1, opener.offsetHeight - viewportHeight);
    revealProgress = null;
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
    apply(true, "پرامپت خوانده شد. اسکرول کن تا پوستر مرحله‌به‌مرحله چاپ شود.");
  });

  titleInput.addEventListener("input", () => titleInput.classList.remove("bad"));

  document.querySelectorAll(".chips button").forEach((button) => {
    button.addEventListener("click", () => {
      titleInput.value = button.dataset.title;
      dateInput.value = button.dataset.date;
      placeInput.value = button.dataset.place;
      promptInput.value = button.dataset.prompt;
      variant = 0;
      apply(true, "این پرامپت خوانده شد. اسکرول کن تا پوستر مرحله‌به‌مرحله چاپ شود.");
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
