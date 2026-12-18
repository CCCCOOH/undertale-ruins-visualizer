(() => {
  const canvas = document.getElementById("visualizer");
  const ctx = canvas.getContext("2d");

  const waveformCanvas = document.getElementById("waveformCanvas");
  const wfCtx = waveformCanvas.getContext("2d");

  const audioEl = document.getElementById("audioEl");
  const startOverlay = document.getElementById("startOverlay");
  const startBtn = document.getElementById("startBtn");
  const btnPlay = document.getElementById("btnPlay");
  const playIcon = document.getElementById("playIcon");
  const btnRestart = document.getElementById("btnRestart");
  const btnLoop = document.getElementById("btnLoop");
  const btnMute = document.getElementById("btnMute");
  const volumeSlider = document.getElementById("volumeSlider");
  const scrubber = document.getElementById("scrubber");
  const playhead = document.getElementById("playhead");
  const currentTimeEl = document.getElementById("currentTime");
  const durationTimeEl = document.getElementById("durationTime");
  const trackTitleEl = document.getElementById("trackTitle");
  const dialogueTextEl = document.getElementById("dialogueText");
  const fileInput = document.getElementById("fileInput");
  const btnScanlines = document.getElementById("btnScanlines");
  const scanlinesEl = document.getElementById("scanlines");
  const btnFullscreen = document.getElementById("btnFullscreen");

  const meterBass = document.getElementById("meterBass");
  const meterMid = document.getElementById("meterMid");
  const meterHigh = document.getElementById("meterHigh");

  // Themes
  const THEMES = {
    ruins: {
      bgTop: "#130820",
      bgBottom: "#23103b",
      primary: "#b784f7",
      secondary: "#7b3fe4",
      bright: "#ebd8ff",
      gold: "#ffe066",
      soul: "#ff2442",
      leaf: ["#e63946", "#f4a261", "#d97706", "#c084fc"]
    },
    buttercup: {
      bgTop: "#171105",
      bgBottom: "#2c2009",
      primary: "#ffd166",
      secondary: "#d97706",
      bright: "#fff6cc",
      gold: "#fff099",
      soul: "#ff2a4b",
      leaf: ["#fde047", "#f59e0b", "#fbbf24", "#fef08a"]
    },
    waterfall: {
      bgTop: "#041222",
      bgBottom: "#0a2a47",
      primary: "#38bdf8",
      secondary: "#0284c7",
      bright: "#e0f2fe",
      gold: "#7dd3fc",
      soul: "#ff2a4b",
      leaf: ["#38bdf8", "#818cf8", "#22d3ee", "#bae6fd"]
    },
    core: {
      bgTop: "#19070d",
      bgBottom: "#33101c",
      primary: "#fb7185",
      secondary: "#e11d48",
      bright: "#ffe4e6",
      gold: "#fbbf24",
      soul: "#ff1e42",
      leaf: ["#fb7185", "#f97316", "#fbbf24", "#fda4af"]
    }
  };

  const RUINS_QUOTES = [
    "The shadow of the ruins looms above, filling you with determination.",
    "Playfully crinkling through the leaves fills you with determination.",
    "Knowing the mouse might one day leave its hole and get the cheese... It fills you with determination.",
    "A faint, gentle melody echoes down the purple stone corridors.",
    "Golden flowers whisper softly in the subterranean breeze.",
    "Seeing such a cute, tidy house in the RUINS gives you determination."
  ];

  // State
  let audioCtx = null;
  let analyser = null;
  let sourceNode = null;
  let freqData = null;
  let timeData = null;
  let waveformPeaks = null;

  let currentMode = "soul";
  let currentThemeKey = "ruins";
  let isPlaying = false;
  let lastBeatTime = 0;
  let prevBass = 0;
  let smoothBass = 0;
  let smoothMid = 0;
  let smoothHigh = 0;
  let quoteIndex = 0;
  let lastQuoteSwitch = 0;

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Visual entities
  const leaves = [];
  const motes = [];
  const ripples = [];
  const stars = [];
  const pillarPeaks = new Float32Array(64);
  const battleBullets = [];

  // Classic 13x12 pixel-art Determination Soul bitmap
  const HEART_PIXELS = [
    "0011100011100",
    "0111110111110",
    "1111111111111",
    "1111111111111",
    "1111111111111",
    "1111111111111",
    "0111111111110",
    "0011111111100",
    "0001111111000",
    "0000111110000",
    "0000011100000",
    "0000001000000"
  ];

  function initEntities() {
    leaves.length = 0;
    for (let i = 0; i < 34; i++) {
      leaves.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 4 + Math.random() * 6,
        vx: -0.4 + Math.random() * 0.9,
        vy: 0.45 + Math.random() * 1.1,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.04,
        colorIdx: Math.floor(Math.random() * 4),
        alpha: 0.35 + Math.random() * 0.5
      });
    }

    motes.length = 0;
    for (let i = 0; i < 60; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
      });
    }

    stars.length = 0;
    for (let i = 0; i < 140; i++) {
      stars.push({
        x: (Math.random() - 0.5) * 2.2,
        y: (Math.random() - 0.5) * 2.2,
        z: Math.random() * 1.0 + 0.05,
        isSaveStar: i % 7 === 0
      });
    }

    battleBullets.length = 0;
    for (let i = 0; i < 28; i++) {
      battleBullets.push({
        angle: (i / 28) * Math.PI * 2,
        radius: 90 + (i % 3) * 32,
        speed: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 5) * 0.003),
        bin: Math.floor((i / 28) * 90) + 4
      });
    }
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rect = scrubber.getBoundingClientRect();
    waveformCanvas.width = Math.max(200, Math.floor(rect.width * dpr));
    waveformCanvas.height = Math.max(24, Math.floor(rect.height * dpr));
    wfCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (leaves.length === 0) {
      initEntities();
    }
    drawWaveformOverview();
  }

  window.addEventListener("resize", resize);

  // Audio Setup
  function ensureAudioGraph() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    sourceNode = audioCtx.createMediaElementSource(audioEl);
    sourceNode.connect(analyser);
    analyser.connect(audioCtx.destination);

    freqData = new Uint8Array(analyser.frequencyBinCount);
    timeData = new Uint8Array(analyser.fftSize);
  }

  // Pre-compute waveform overview for the scrub bar
  async function computeWaveformFromUrl(url) {
    try {
      const res = await fetch(url);
      const arrayBuf = await res.arrayBuffer();
      const tempCtx = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuffer = await tempCtx.decodeAudioData(arrayBuf);
      const channel = audioBuffer.getChannelData(0);
      const bars = 140;
      const blockSize = Math.floor(channel.length / bars);
      const peaks = new Float32Array(bars);
      let maxPeak = 0.001;

      for (let i = 0; i < bars; i++) {
        let sum = 0;
        const start = i * blockSize;
        for (let j = 0; j < blockSize; j += 8) {
          sum += Math.abs(channel[start + j] || 0);
        }
        peaks[i] = sum / (blockSize / 8);
        if (peaks[i] > maxPeak) maxPeak = peaks[i];
      }
      for (let i = 0; i < bars; i++) {
        peaks[i] /= maxPeak;
      }
      waveformPeaks = peaks;
      tempCtx.close();
      drawWaveformOverview();
    } catch (err) {
      // Fallback synthetic waveform if decode fails
      const bars = 140;
      waveformPeaks = new Float32Array(bars);
      for (let i = 0; i < bars; i++) {
        waveformPeaks[i] = 0.25 + 0.55 * Math.abs(Math.sin(i * 0.18) * Math.cos(i * 0.07));
      }
      drawWaveformOverview();
    }
  }

  function drawWaveformOverview() {
    const rect = scrubber.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (!w || !h) return;

    wfCtx.clearRect(0, 0, w, h);
    if (!waveformPeaks) return;

    const theme = THEMES[currentThemeKey];
    const progress = audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
    const count = waveformPeaks.length;
    const step = w / count;
    const barW = Math.max(1.5, step * 0.62);

    for (let i = 0; i < count; i++) {
      const amp = Math.max(0.1, waveformPeaks[i]);
      const barH = amp * (h - 8);
      const x = i * step + (step - barW) * 0.5;
      const y = (h - barH) * 0.5;
      const ratio = i / count;

      wfCtx.fillStyle = ratio <= progress ? theme.gold : "rgba(255, 255, 255, 0.22)";
      wfCtx.fillRect(x, y, barW, barH);
    }
  }

  // Helper drawing functions
  function drawPixelHeart(cx, cy, pixelSize, color, glowColor, glowBlur) {
    const rows = HEART_PIXELS.length;
    const cols = HEART_PIXELS[0].length;
    const startX = cx - (cols * pixelSize) / 2;
    const startY = cy - (rows * pixelSize) / 2;

    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = glowBlur;
    ctx.fillStyle = color;

    for (let r = 0; r < rows; r++) {
      const row = HEART_PIXELS[r];
      for (let c = 0; c < cols; c++) {
        if (row[c] === "1") {
          ctx.fillRect(
            Math.round(startX + c * pixelSize),
            Math.round(startY + r * pixelSize),
            Math.ceil(pixelSize),
            Math.ceil(pixelSize)
          );
        }
      }
    }
    ctx.restore();
  }

  function drawSaveStar(x, y, radius, rotation, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = radius * 1.4;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const nextA = a + Math.PI / 4;
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.lineTo(Math.cos(nextA) * (radius * 0.28), Math.sin(nextA) * (radius * 0.28));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRuinsBackdrop(theme, bass, mid, now) {
    // Soft radial aura
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      20,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, theme.bgBottom);
    grad.addColorStop(1, theme.bgTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle stone ruins columns silhouette in far background
    const colCount = 6;
    const colWidth = Math.min(82, width * 0.065);
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${0.025 + bass * 0.03})`;
    for (let i = 0; i < colCount; i++) {
      const x = ((i + 0.5) / colCount) * width - colWidth / 2;
      ctx.fillRect(x, 0, colWidth, height);
      // Brick joints
      ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
      for (let y = 40; y < height; y += 54) {
        ctx.fillRect(x, y, colWidth, 2);
      }
      ctx.fillStyle = `rgba(255, 255, 255, ${0.025 + bass * 0.03})`;
    }
    ctx.restore();

    // Floating golden dust motes
    ctx.save();
    for (const m of motes) {
      m.x += m.vx + Math.sin(now * 0.001 + m.phase) * 0.25;
      m.y += m.vy - bass * 0.8;
      if (m.y < -10) {
        m.y = height + 10;
        m.x = Math.random() * width;
      }
      if (m.x < -10) m.x = width + 10;
      if (m.x > width + 10) m.x = -10;

      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.002 + m.phase));
      ctx.fillStyle = theme.gold;
      ctx.globalAlpha = twinkle * (0.28 + mid * 0.45);
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.r * 1.4, m.r * 1.4);
    }
    ctx.restore();

    // Falling Ruins autumn leaves
    ctx.save();
    for (const leaf of leaves) {
      leaf.x += leaf.vx + Math.sin(now * 0.0015 + leaf.angle) * (0.6 + mid * 1.2);
      leaf.y += leaf.vy + bass * 1.4;
      leaf.angle += leaf.spin * (1 + mid * 2);

      if (leaf.y > height + 20) {
        leaf.y = -20;
        leaf.x = Math.random() * width;
      }
      if (leaf.x < -20) leaf.x = width + 20;
      if (leaf.x > width + 20) leaf.x = -20;

      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(leaf.angle);
      ctx.globalAlpha = leaf.alpha;
      ctx.fillStyle = theme.leaf[leaf.colorIdx % theme.leaf.length];
      // Pixelated diamond leaf
      const s = leaf.size;
      ctx.fillRect(-s * 0.5, -s * 0.3, s, s * 0.6);
      ctx.fillRect(-s * 0.25, -s * 0.55, s * 0.5, s * 1.1);
      ctx.restore();
    }
    ctx.restore();
  }

  // Mode 1: Determination Soul + Radial Spectrum + Save Point Halo
  function renderSoulMode(theme, bass, mid, high, now) {
    const cx = width * 0.5;
    const cy = height * 0.46;
    const minDim = Math.min(width, height);
    const baseRadius = minDim * 0.165;

    // Beat ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 3.2 + bass * 4;
      rp.alpha -= 0.016;
      if (rp.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = rp.alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer subtle geometric Ruins halo
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.00022);
    ctx.strokeStyle = theme.primary;
    ctx.globalAlpha = 0.22 + mid * 0.25;
    ctx.lineWidth = 1.5;
    const haloR = baseRadius * (1.72 + bass * 0.14);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * haloR;
      const y = Math.sin(a) * haloR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Small save stars on vertices
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * haloR;
      const y = Math.sin(a) * haloR;
      drawSaveStar(x, y, 5 + high * 7, -now * 0.001, theme.gold, 0.55 + high * 0.45);
    }
    ctx.restore();

    // Radial pixel-art frequency bars (mirrored symmetry)
    const barCount = 72;
    const maxBarLen = minDim * 0.21;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < barCount; i++) {
      const mirrorIdx = i < barCount / 2 ? i : barCount - 1 - i;
      const bin = Math.floor(2 + (mirrorIdx / (barCount / 2)) * 110);
      const val = freqData ? freqData[bin] / 255 : 0.08 + 0.06 * Math.sin(now * 0.003 + i * 0.3);
      const shaped = Math.pow(val, 1.25);
      const barLen = 8 + shaped * maxBarLen;
      const angle = (i / barCount) * Math.PI * 2 - Math.PI / 2;

      ctx.save();
      ctx.rotate(angle);
      const innerR = baseRadius * (1.0 + bass * 0.1);

      const barGrad = ctx.createLinearGradient(0, -innerR, 0, -(innerR + barLen));
      barGrad.addColorStop(0, theme.secondary);
      barGrad.addColorStop(0.65, theme.primary);
      barGrad.addColorStop(1, theme.gold);

      ctx.fillStyle = barGrad;
      ctx.fillRect(-2.5, -(innerR + barLen), 5, barLen);

      // Floating pixel cap
      ctx.fillStyle = theme.bright;
      ctx.fillRect(-2.5, -(innerR + barLen + 6), 5, 3);
      ctx.restore();
    }
    ctx.restore();

    // Inner waveform ring
    if (timeData) {
      ctx.save();
      ctx.beginPath();
      const samples = 128;
      for (let i = 0; i <= samples; i++) {
        const idx = Math.floor((i / samples) * (timeData.length - 1));
        const v = (timeData[idx] - 128) / 128;
        const a = (i / samples) * Math.PI * 2;
        const r = baseRadius * 0.84 + v * (26 + mid * 24);
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = theme.bright;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.72;
      ctx.stroke();
      ctx.restore();
    }

    // Center glowing aura behind heart
    const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseRadius * 0.95);
    aura.addColorStop(0, "rgba(255, 36, 66, 0.42)");
    aura.addColorStop(0.55, "rgba(183, 132, 247, 0.16)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Determination Soul (Pixel Heart)
    const heartScale = (minDim * 0.0052) * (1 + bass * 0.32);
    drawPixelHeart(cx, cy, Math.max(3, heartScale), theme.soul, theme.soul, 22 + bass * 26);
  }

  // Mode 2: Ruins Pillars & Stereo Waveform
  function renderPillarsMode(theme, bass, mid, high, now) {
    const padX = Math.max(36, width * 0.08);
    const usableW = width - padX * 2;
    const baseY = height * 0.72;
    const maxH = height * 0.44;
    const count = 48;
    const step = usableW / count;
    const barW = Math.max(5, step * 0.66);

    // Horizon stone line
    ctx.save();
    ctx.strokeStyle = theme.primary;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX - 16, baseY + 2);
    ctx.lineTo(width - padX + 16, baseY + 2);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < count; i++) {
      // Logarithmic-ish bin distribution for musical balance
      const t = i / (count - 1);
      const bin = Math.floor(2 + Math.pow(t, 1.55) * 200);
      const raw = freqData ? freqData[bin] / 255 : 0.1 + 0.08 * Math.sin(now * 0.004 + i * 0.35);
      const h = Math.max(8, Math.pow(raw, 1.15) * maxH);

      if (h > pillarPeaks[i]) pillarPeaks[i] = h;
      else pillarPeaks[i] = Math.max(h, pillarPeaks[i] - 1.6);

      const x = padX + i * step + (step - barW) * 0.5;
      const y = baseY - h;

      // Pillar gradient
      const g = ctx.createLinearGradient(x, baseY, x, y);
      g.addColorStop(0, theme.secondary);
      g.addColorStop(0.7, theme.primary);
      g.addColorStop(1, theme.bright);

      ctx.fillStyle = g;
      ctx.fillRect(x, y, barW, h);

      // Subtle stone brick segments on each pillar
      ctx.fillStyle = "rgba(10, 4, 18, 0.35)";
      for (let sy = baseY - 12; sy > y + 4; sy -= 14) {
        ctx.fillRect(x, sy, barW, 2);
      }

      // Reflection below horizon
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = theme.primary;
      ctx.fillRect(x, baseY + 5, barW, h * 0.28);
      ctx.restore();

      // Golden peak-hold cap
      const peakY = baseY - pillarPeaks[i] - 6;
      ctx.fillStyle = theme.gold;
      ctx.fillRect(x, peakY, barW, 3);
    }

    // Floating oscilloscope melody ribbon above pillars
    if (timeData) {
      ctx.save();
      ctx.beginPath();
      const waveY = height * 0.24;
      const slice = usableW / 180;
      for (let i = 0; i <= 180; i++) {
        const idx = Math.floor((i / 180) * (timeData.length - 1));
        const v = (timeData[idx] - 128) / 128;
        const x = padX + i * slice;
        const y = waveY + v * (56 + mid * 45);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = theme.gold;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = theme.gold;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Mode 3: Save Point Starfield
  function renderStarfieldMode(theme, bass, mid, high, now) {
    const cx = width * 0.5;
    const cy = height * 0.46;
    const speed = 0.0035 + bass * 0.018 + mid * 0.006;

    // Perspective starfield
    for (const s of stars) {
      s.z -= speed;
      if (s.z <= 0.02) {
        s.z = 1.05;
        s.x = (Math.random() - 0.5) * 2.2;
        s.y = (Math.random() - 0.5) * 2.2;
      }

      const sx = cx + (s.x / s.z) * (width * 0.42);
      const sy = cy + (s.y / s.z) * (height * 0.42);
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

      const depth = 1 - s.z;
      const size = Math.max(1.5, depth * 7);

      if (s.isSaveStar) {
        drawSaveStar(sx, sy, size * (1.8 + high * 1.4), now * 0.001 + s.x, theme.gold, Math.min(1, depth * 1.3));
      } else {
        ctx.fillStyle = depth > 0.65 ? theme.bright : theme.primary;
        ctx.globalAlpha = Math.min(1, depth * 1.2);
        ctx.fillRect(sx - size * 0.5, sy - size * 0.5, size, size);
      }
    }
    ctx.globalAlpha = 1;

    // Harmonic frequency rings
    const rings = 5;
    for (let r = 0; r < rings; r++) {
      const bin = 6 + r * 22;
      const val = freqData ? freqData[bin] / 255 : 0.15;
      const radius = 58 + r * 44 + val * 48;
      ctx.save();
      ctx.strokeStyle = r % 2 === 0 ? theme.gold : theme.primary;
      ctx.globalAlpha = 0.2 + val * 0.65;
      ctx.lineWidth = 1.5 + val * 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Center giant Save Point Star
    const mainR = 32 + bass * 38 + high * 14;
    drawSaveStar(cx, cy, mainR, now * 0.0007, theme.gold, 0.96);
    drawSaveStar(cx, cy, mainR * 0.52, -now * 0.0014, "#ffffff", 0.9);
  }

  // Mode 4: Classic Undertale Battle Box
  function renderBattleMode(theme, bass, mid, high, now) {
    const cx = width * 0.5;
    const cy = height * 0.40;
    const boxW = Math.min(540, width * 0.78);
    const boxH = Math.min(280, height * 0.36);
    const left = cx - boxW / 2;
    const top = cy - boxH / 2;

    // Solid black battle box with crisp white pixel border
    ctx.save();
    ctx.fillStyle = "#000000";
    ctx.fillRect(left, top, boxW, boxH);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.strokeRect(left, top, boxW, boxH);
    ctx.restore();

    // Clip inside battle box for bullet-pattern spectrum
    ctx.save();
    ctx.beginPath();
    ctx.rect(left + 4, top + 4, boxW - 8, boxH - 8);
    ctx.clip();

    // Subtle frequency bars along bottom of battle box
    const barCount = 36;
    const bw = (boxW - 24) / barCount;
    for (let i = 0; i < barCount; i++) {
      const bin = 4 + i * 4;
      const val = freqData ? freqData[bin] / 255 : 0.08;
      const bh = val * (boxH * 0.34);
      ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
      ctx.fillRect(left + 12 + i * bw, top + boxH - 8 - bh, bw - 3, bh);
    }

    // Orbiting musical "white bullets" (classic Undertale white attack patterns)
    for (const b of battleBullets) {
      const val = freqData ? freqData[b.bin] / 255 : 0.1;
      b.angle += b.speed * (1 + mid * 2.4);
      const r = b.radius + Math.sin(now * 0.002 + b.bin) * 18 + val * 36;
      const bx = cx + Math.cos(b.angle) * (r * 1.25);
      const by = cy + Math.sin(b.angle) * (r * 0.72);

      // Draw tiny white musical diamond / star
      ctx.fillStyle = val > 0.65 ? theme.gold : "#ffffff";
      const s = 4 + val * 5;
      ctx.fillRect(bx - s / 2, by - s / 2, s, s);
    }

    // Floating red Determination Soul in center, gently bobbing with melody
    const soulX = cx + Math.sin(now * 0.0022) * (18 + mid * 22);
    const soulY = cy + Math.cos(now * 0.0031) * (12 + bass * 16);
    drawPixelHeart(soulX, soulY, 2.4 + bass * 0.8, theme.soul, theme.soul, 14 + bass * 16);

    ctx.restore();

    // Retro HP bar below battle box
    const hpY = top + boxH + 22;
    ctx.save();
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.fillText("FRISK   LV 1", left, hpY);

    const hpBarX = cx - 40;
    ctx.fillStyle = "#ff2442";
    ctx.fillRect(hpBarX, hpY - 12, 90, 14);
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(hpBarX, hpY - 12, 90 * (0.72 + bass * 0.28), 14);

    ctx.fillStyle = "#ffffff";
    ctx.fillText("HP 20 / 20", hpBarX + 104, hpY);
    ctx.restore();
  }

  // Band analysis
  function getBandAverage(startBin, endBin) {
    if (!freqData) return 0;
    let sum = 0;
    const count = Math.max(1, endBin - startBin);
    for (let i = startBin; i < endBin; i++) {
      sum += freqData[i];
    }
    return sum / (count * 255);
  }

  // Main render loop
  function frame(now) {
    requestAnimationFrame(frame);

    let bass = 0;
    let mid = 0;
    let high = 0;

    if (analyser && isPlaying) {
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      // 44100 Hz / 2048 FFT ~= 21.5 Hz per bin
      bass = getBandAverage(1, 12);     // ~21 - 260 Hz
      mid = getBandAverage(12, 95);     // ~260 - 2050 Hz
      high = getBandAverage(95, 360);   // ~2050 - 7750 Hz
    } else {
      // Gentle idle breathing animation
      bass = 0.08 + 0.04 * Math.sin(now * 0.0025);
      mid = 0.07 + 0.03 * Math.cos(now * 0.002);
      high = 0.06 + 0.03 * Math.sin(now * 0.003);
    }

    smoothBass += (bass - smoothBass) * 0.28;
    smoothMid += (mid - smoothMid) * 0.24;
    smoothHigh += (high - smoothHigh) * 0.24;

    // Beat onset detection for ripples
    if (isPlaying && bass - prevBass > 0.11 && bass > 0.36 && now - lastBeatTime > 260) {
      lastBeatTime = now;
      const theme = THEMES[currentThemeKey];
      ripples.push({
        r: Math.min(width, height) * 0.17,
        alpha: 0.72,
        color: bass > 0.55 ? theme.gold : theme.primary
      });
    }
    prevBass = bass;

    // Update HUD telemetry bars
    meterBass.style.width = `${Math.min(100, Math.round(smoothBass * 115))}%`;
    meterMid.style.width = `${Math.min(100, Math.round(smoothMid * 135))}%`;
    meterHigh.style.width = `${Math.min(100, Math.round(smoothHigh * 165))}%`;

    // Rotate dialogue quotes gently during playback
    if (isPlaying && now - lastQuoteSwitch > 15000) {
      lastQuoteSwitch = now;
      quoteIndex = (quoteIndex + 1) % RUINS_QUOTES.length;
      dialogueTextEl.textContent = RUINS_QUOTES[quoteIndex];
    }

    // Update scrub bar
    if (audioEl.duration && !Number.isNaN(audioEl.duration)) {
      const pct = (audioEl.currentTime / audioEl.duration) * 100;
      playhead.style.left = `${pct}%`;
      currentTimeEl.textContent = formatTime(audioEl.currentTime);
      durationTimeEl.textContent = formatTime(audioEl.duration);
      if (isPlaying) {
        drawWaveformOverview();
      }
    }

    // Draw scene
    const theme = THEMES[currentThemeKey];
    drawRuinsBackdrop(theme, smoothBass, smoothMid, now);

    if (currentMode === "soul") {
      renderSoulMode(theme, smoothBass, smoothMid, smoothHigh, now);
    } else if (currentMode === "pillars") {
      renderPillarsMode(theme, smoothBass, smoothMid, smoothHigh, now);
    } else if (currentMode === "starfield") {
      renderStarfieldMode(theme, smoothBass, smoothMid, smoothHigh, now);
    } else if (currentMode === "battle") {
      renderBattleMode(theme, smoothBass, smoothMid, smoothHigh, now);
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec)) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  async function togglePlay() {
    ensureAudioGraph();
    startOverlay.classList.add("hidden");

    if (audioEl.paused) {
      try {
        await audioEl.play();
        isPlaying = true;
        playIcon.textContent = "❚❚";
        lastQuoteSwitch = performance.now();
      } catch (e) {
        console.error("Audio playback failed:", e);
      }
    } else {
      audioEl.pause();
      isPlaying = false;
      playIcon.textContent = "▶";
    }
  }

  // Event Listeners
  startBtn.addEventListener("click", togglePlay);
  btnPlay.addEventListener("click", togglePlay);

  btnRestart.addEventListener("click", () => {
    audioEl.currentTime = 0;
    drawWaveformOverview();
    if (audioEl.paused) togglePlay();
  });

  btnLoop.addEventListener("click", () => {
    audioEl.loop = !audioEl.loop;
    btnLoop.classList.toggle("active", audioEl.loop);
  });

  audioEl.loop = true;
  btnLoop.classList.add("active");

  audioEl.volume = parseFloat(volumeSlider.value);
  volumeSlider.addEventListener("input", () => {
    audioEl.volume = parseFloat(volumeSlider.value);
    audioEl.muted = audioEl.volume === 0;
    btnMute.textContent = audioEl.muted ? "🔇" : "🔊";
  });

  btnMute.addEventListener("click", () => {
    audioEl.muted = !audioEl.muted;
    btnMute.textContent = audioEl.muted ? "🔇" : "🔊";
  });

  audioEl.addEventListener("ended", () => {
    if (!audioEl.loop) {
      isPlaying = false;
      playIcon.textContent = "▶";
    }
  });

  // Scrubber seeking
  function seekAtClientX(clientX) {
    const rect = scrubber.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    if (audioEl.duration && !Number.isNaN(audioEl.duration)) {
      audioEl.currentTime = ratio * audioEl.duration;
      playhead.style.left = `${ratio * 100}%`;
      drawWaveformOverview();
    }
  }

  let isScrubbing = false;
  scrubber.addEventListener("pointerdown", (e) => {
    isScrubbing = true;
    scrubber.setPointerCapture(e.pointerId);
    seekAtClientX(e.clientX);
  });
  scrubber.addEventListener("pointermove", (e) => {
    if (isScrubbing) seekAtClientX(e.clientX);
  });
  scrubber.addEventListener("pointerup", () => {
    isScrubbing = false;
  });

  // Mode switcher
  const modeButtons = document.querySelectorAll(".mode-btn");
  function setMode(mode) {
    currentMode = mode;
    modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }
  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  // Theme switcher
  const themeDots = document.querySelectorAll(".theme-dot");
  function setTheme(themeKey) {
    currentThemeKey = themeKey;
    document.body.dataset.theme = themeKey;
    themeDots.forEach((dot) => {
      dot.classList.toggle("active", dot.dataset.theme === themeKey);
    });
    drawWaveformOverview();
  }
  themeDots.forEach((dot) => {
    dot.addEventListener("click", () => setTheme(dot.dataset.theme));
  });

  // Scanlines & Fullscreen
  btnScanlines.addEventListener("click", () => {
    const off = scanlinesEl.classList.toggle("off");
    btnScanlines.textContent = off ? "CRT: OFF" : "CRT: ON";
  });

  btnFullscreen.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  });

  // Load custom audio file
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    audioEl.src = url;
    trackTitleEl.textContent = file.name.replace(/\.[^.]+$/, "");
    dialogueTextEl.textContent = `Now playing: ${trackTitleEl.textContent}`;
    computeWaveformFromUrl(url);
    ensureAudioGraph();
    startOverlay.classList.add("hidden");
    audioEl.play().then(() => {
      isPlaying = true;
      playIcon.textContent = "❚❚";
    });
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "1") {
      setMode("soul");
    } else if (e.key === "2") {
      setMode("pillars");
    } else if (e.key === "3") {
      setMode("starfield");
    } else if (e.key === "4") {
      setMode("battle");
    } else if (e.key.toLowerCase() === "f") {
      btnFullscreen.click();
    }
  });

  // Initialize
  resize();
  computeWaveformFromUrl("audio/ruins.m4a");
  requestAnimationFrame(frame);
})();
