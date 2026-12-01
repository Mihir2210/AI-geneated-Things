/* ────────────────────────────────────────────────────────────
   The Ink Atelier — app logic
   ──────────────────────────────────────────────────────────── */

const STYLES = {
  signature: { family: "Great Vibes", label: "Signature" },
  pointed: { family: "Mrs Saint Delafield", label: "Pointed pen" },
  copperplate: { family: "Pinyon Script", label: "Copperplate" },
  brush: { family: "Alex Brush", label: "Brush" },
};

const INKS = {
  noir: "#1a1712",
  sepia: "#4a3524",
  indigo: "#22305c",
  burgundy: "#5c2028",
  moss: "#2f4232",
};

const state = {
  name: "",
  style: "signature",
  ink: "noir",
};

const el = {
  home: document.getElementById("home"),
  studio: document.getElementById("studio"),
  form: document.getElementById("name-form"),
  input: document.getElementById("name"),
  paper: document.getElementById("paper"),
  svg: document.getElementById("name-svg"),
  text: document.getElementById("name-text"),
  captionName: document.getElementById("caption-name"),
  captionStyle: document.getElementById("caption-style"),
  again: document.getElementById("again"),
  download: document.getElementById("download"),
};

const MAX_LABEL_WIDTH = 1000; // in the 1200-wide viewBox
const MIN_FONT = 44;
const MAX_FONT = 250;

/* ───────────────────────── state helpers ───────────────────────── */

function setStyle(key, render = true) {
  if (!STYLES[key]) return;
  state.style = key;
  document.querySelectorAll("[data-style]").forEach((b) => {
    b.setAttribute("aria-checked", String(b.dataset.style === key));
  });
  if (render && state.name) {
    applyType();
    fitName();
    replay();
  }
}

function setInk(key, render = true) {
  if (!INKS[key]) return;
  state.ink = key;
  document.querySelectorAll("[data-ink]").forEach((b) => {
    b.setAttribute("aria-checked", String(b.dataset.ink === key));
  });
  document.documentElement.style.setProperty("--ink", INKS[key]);
  if (render && state.name) replay();
}

function applyType() {
  el.text.style.fontFamily = `"${STYLES[state.style].family}", "Segoe Script", cursive`;
}

/* ───────────────────────── name fitting ───────────────────────── */

function fitName() {
  const text = el.text;

  // Measure at a fixed size, then scale to the paper width.
  text.removeAttribute("textLength");
  text.removeAttribute("lengthAdjust");
  text.setAttribute("font-size", "200");
  text.setAttribute("y", "300");

  let width = text.getComputedTextLength();
  if (!width) return;

  let size = (200 * MAX_LABEL_WIDTH) / width;
  size = Math.max(MIN_FONT, Math.min(size, MAX_FONT));
  text.setAttribute("font-size", size.toFixed(2));

  // Extremely long names: squeeze gently rather than overflow.
  width = text.getComputedTextLength();
  if (width > MAX_LABEL_WIDTH * 1.06) {
    text.setAttribute("textLength", String(MAX_LABEL_WIDTH));
    text.setAttribute("lengthAdjust", "spacingAndGlyphs");
  }

  // Vertically centre the glyphs inside the card (visual centre ≈ 200).
  const box = text.getBBox();
  const y = 300 + (200 - (box.y + box.height / 2));
  text.setAttribute("y", y.toFixed(2));

  // Re-read: a text element's box moves with its y attribute.
  fitOrnament(text.getBBox());
}

// Let the swash follow the name: narrower names get a narrower flourish,
// and it tucks just below the descenders.
function fitOrnament(box) {
  const group = document.querySelector(".ornament");
  if (!group) return;
  const designWidth = 672; // drawn from x=262 to x=934
  const desired = Math.min(Math.max(box.width * 0.7, 380), 700);
  const scale = desired / designWidth;
  const y = Math.min(Math.max(box.y + box.height + 20, 288), 348);
  group.setAttribute(
    "transform",
    `translate(600 ${y}) scale(${scale.toFixed(3)} 1) translate(-600 -336)`
  );
}

/* ───────────────────────── render / reveal ───────────────────── */

async function ensureFont() {
  const family = STYLES[state.style].family;
  try {
    await document.fonts.load(`200px "${family}"`, state.name);
    await document.fonts.ready;
  } catch {
    /* offline — fall back to system script fonts */
  }
}

function replay() {
  el.paper.classList.remove("writing");
  // force a reflow so the animation restarts cleanly
  void el.paper.offsetWidth;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => el.paper.classList.add("writing"));
  });
}

async function compose(name) {
  state.name = name;
  el.text.textContent = name;
  el.captionName.textContent = name;
  el.captionStyle.textContent = STYLES[state.style].label;
  applyType();
  await ensureFont();

  el.home.hidden = true;
  el.studio.hidden = false;

  fitName();

  document.title = `${name} · The Ink Atelier`;
  el.studio.scrollIntoView({ behavior: "smooth", block: "center" });

  replay();
  saveToUrl();
  remember();
}

/* ───────────────────────── url / storage ───────────────────────────────── */

function saveToUrl() {
  const params = new URLSearchParams();
  params.set("name", state.name);
  if (state.style !== "signature") params.set("style", state.style);
  if (state.ink !== "noir") params.set("ink", state.ink);
  try {
    history.replaceState(null, "", `?${params.toString()}`);
  } catch {
    /* file:// in some browsers — ignore */
  }
}

function remember() {
  try {
    localStorage.setItem("ink-atelier", JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

function restore() {
  const params = new URLSearchParams(location.search);
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem("ink-atelier") || "null");
  } catch {
    saved = null;
  }

  setStyle(params.get("style") || saved?.style || "signature", false);
  setInk(params.get("ink") || saved?.ink || "noir", false);

  const name = (params.get("name") || saved?.name || "").trim().slice(0, 32);
  if (name) {
    el.input.value = name;
    compose(name);
  }
}

/* ───────────────────────── png export ───────────────────────── */

function slugify(value) {
  return (
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "calligraphy"
  );
}

async function downloadImage() {
  if (!state.name) return;
  const label = el.download.querySelector("span");
  const previous = label.textContent;
  el.download.disabled = true;
  label.textContent = "Saving…";

  try {
    await ensureFont();

    const W = 2400;
    const H = 1500;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // ── paper
    const base = ctx.createLinearGradient(0, 0, W, H);
    base.addColorStop(0, "#faf3e6");
    base.addColorStop(0.55, "#f2e7d2");
    base.addColorStop(1, "#e7d7bc");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);

    const halo = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.15, W / 2, H / 2, H);
    halo.addColorStop(0, "rgba(255,255,255,0.34)");
    halo.addColorStop(1, "rgba(120,90,45,0.16)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // ── grain
    for (let i = 0; i < 24000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const a = Math.random() * 0.05;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(90,64,30,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(x, y, 1.4, 1.4);
    }

    // ── frame
    ctx.strokeStyle = "rgba(150,118,64,0.55)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(96, 96, W - 192, H - 192);
    ctx.strokeStyle = "rgba(150,118,64,0.24)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(114, 114, W - 228, H - 228);

    // ── name
    const maxW = W - 560;
    let size = 470;
    ctx.font = `${size}px "${STYLES[state.style].family}"`;
    let metrics = ctx.measureText(state.name);
    if (metrics.width > maxW) {
      size *= maxW / metrics.width;
      ctx.font = `${size}px "${STYLES[state.style].family}"`;
      metrics = ctx.measureText(state.name);
    }

    const cx = W / 2;
    const cy = H / 2 - 30;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INKS[state.ink];
    ctx.fillText(state.name, cx, cy);

    // ── swash
    const half = Math.max(160, Math.min(metrics.width * 0.62, W * 0.4));
    const sy = Math.min(cy + size * 0.5, H - 330);
    ctx.strokeStyle = "rgba(169,133,68,0.9)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - half, sy);
    ctx.bezierCurveTo(cx - half * 0.42, sy + 74, cx + half * 0.42, sy + 74, cx + half, sy - 8);
    ctx.bezierCurveTo(cx + half + 44, sy - 30, cx + half + 26, sy + 6, cx + half - 20, sy + 12);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - half, sy);
    ctx.bezierCurveTo(cx - half - 34, sy - 10, cx - half - 40, sy + 22, cx - half + 6, sy + 22);
    ctx.stroke();

    ctx.fillStyle = "rgba(169,133,68,0.9)";
    ctx.beginPath();
    ctx.arc(cx, sy + 46, 5, 0, Math.PI * 2);
    ctx.fill();

    // ── footer caption
    ctx.textBaseline = "alphabetic";
    ctx.font = "500 26px 'Segoe UI', system-ui, sans-serif";
    try {
      ctx.letterSpacing = "9px";
    } catch {
      /* older browsers */
    }
    ctx.fillStyle = "rgba(154,131,88,0.95)";
    ctx.fillText(`${STYLES[state.style].label.toUpperCase()} · INK ON PAPER`, cx, H - 252);
    try {
      ctx.letterSpacing = "0px";
    } catch {
      /* ignore */
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not create image");

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugify(state.name)}-calligraphy.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (error) {
    console.error(error);
    alert("Sorry — the ink didn't dry. Please try saving again.");
  } finally {
    el.download.disabled = false;
    label.textContent = previous;
  }
}

/* ───────────────────────── events ───────────────────────── */

el.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = el.input.value.replace(/\s+/g, " ").trim().slice(0, 32);
  if (!name) {
    el.input.focus();
    el.input.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(6px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 260, iterations: 1 }
    );
    return;
  }
  compose(name);
});

document.querySelector(".styles").addEventListener("click", (event) => {
  const button = event.target.closest("[data-style]");
  if (button) setStyle(button.dataset.style, !el.studio.hidden);
});

document.querySelector(".inks").addEventListener("click", (event) => {
  const button = event.target.closest("[data-ink]");
  if (button) setInk(button.dataset.ink, !el.studio.hidden);
});

el.again.addEventListener("click", () => {
  el.studio.hidden = true;
  el.home.hidden = false;
  document.title = "The Ink Atelier — Your name in calligraphy";
  el.input.value = state.name;
  el.input.focus();
  el.input.select();
  el.home.scrollIntoView({ behavior: "smooth", block: "center" });
});

el.download.addEventListener("click", downloadImage);

/* reopen a saved composition on reload */
restore();
