// Starfall Wing public launch site: animated comic reader, character dossier,
// world atlas, and scroll reveals. Uses only pre-rendered PNG art — no game code.

function loadImg(src) {
  const img = new Image();
  img.src = src;
  return img;
}

const CHARACTERS = {
  kael: {
    name: 'KAEL',
    role: 'STARFALL PILOT',
    color: '#38e8ff',
    voice: { wave: 'square', base: 255, glide: 1.04 },
    frames: [loadImg('./assets/img/portrait-kael-0.png'), loadImg('./assets/img/portrait-kael-1.png')],
  },
  nova: {
    name: 'NOVA',
    role: 'CHIEF ENGINEER',
    color: '#ffd447',
    voice: { wave: 'triangle', base: 430, glide: 1.12 },
    frames: [loadImg('./assets/img/portrait-nova-0.png'), loadImg('./assets/img/portrait-nova-1.png')],
  },
  bip: {
    name: 'BIP',
    role: 'SHIP AI',
    color: '#4dff9e',
    voice: { wave: 'square', base: 680, glide: 1.22 },
    frames: [loadImg('./assets/img/portrait-bip-0.png'), loadImg('./assets/img/portrait-bip-1.png')],
  },
  mandible: {
    name: 'CMDR. KRAG',
    role: 'IRON MANDIBLE',
    color: '#ff4f6d',
    voice: { wave: 'sawtooth', base: 118, glide: 0.82 },
    frames: [loadImg('./assets/img/portrait-mandible-0.png'), loadImg('./assets/img/portrait-mandible-1.png')],
  },
  magma: {
    name: 'PYRA-9',
    role: 'MAGMA CORE',
    color: '#ff9633',
    voice: { wave: 'sawtooth', base: 152, glide: 0.9 },
    frames: [loadImg('./assets/img/portrait-magma-0.png'), loadImg('./assets/img/portrait-magma-1.png')],
  },
  prism: {
    name: 'MIRAGE',
    role: 'PRISM WEAVER',
    color: '#d45eff',
    voice: { wave: 'square', base: 470, glide: 1.18 },
    frames: [loadImg('./assets/img/portrait-prism-0.png'), loadImg('./assets/img/portrait-prism-1.png')],
  },
  cryo: {
    name: 'SUB-ZERO',
    role: 'CRYO VANGUARD',
    color: '#66ecff',
    voice: { wave: 'triangle', base: 330, glide: 0.96 },
    frames: [loadImg('./assets/img/portrait-cryo-0.png'), loadImg('./assets/img/portrait-cryo-1.png')],
  },
  omega: {
    name: 'OVERLORD VEXUS',
    role: 'OMEGA NEXUS',
    color: '#ff3668',
    voice: { wave: 'sawtooth', base: 86, glide: 0.78 },
    frames: [loadImg('./assets/img/portrait-omega-0.png'), loadImg('./assets/img/portrait-omega-1.png')],
  },
};

const CREW_BIOS = [
  { key: 'kael', bio: 'Brave ace pilot flying the last Starfall Wing to save his home.' },
  { key: 'nova', bio: 'Smart engineer who keeps your ship tuned up in the Hangar.' },
  { key: 'bip', bio: 'Cheerful ship AI who warns you of danger and cheers your wins.' },
  { key: 'mandible', bio: 'Scrap-ship captain guarding the Orbital Relay with twin lasers.' },
  { key: 'magma', bio: 'Fiery robot AI overheating the Magma Belt with molten rocks.' },
  { key: 'prism', bio: 'Clever trickster hiding behind glowing prism shield balls.' },
  { key: 'cryo', bio: 'Cold warship captain freezing the sky with slowing waves.' },
  { key: 'omega', bio: 'Leader of the Void Empire who stole the Starlight Core.' },
];

const sprites = {
  bosses: {
    mandible: { normal: loadImg('./assets/img/boss-mandible.png') },
    magma: { normal: loadImg('./assets/img/boss-magma.png') },
    prism: { normal: loadImg('./assets/img/boss-prism.png') },
    cryo: { normal: loadImg('./assets/img/boss-cryo.png') },
    omega: { normal: loadImg('./assets/img/boss-omega.png') },
  },
};

const SHIP_IMGS = {
  1: loadImg('./assets/img/ship-1.png'),
  2: loadImg('./assets/img/ship-2.png'),
  3: loadImg('./assets/img/ship-3.png'),
};

function getShipSpriteForTier(tier) {
  return SHIP_IMGS[tier] || SHIP_IMGS[1];
}

function imgReady(img) {
  return img && img.complete && img.naturalWidth > 0;
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Soft warm retro synth matching the game's low-pass filtered voice blips
let audioCtx = null;
let audioInput = null;
let comicSoundOn = false;

function ensureAudioChain() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    const warmth = audioCtx.createBiquadFilter();
    warmth.type = 'lowpass';
    warmth.frequency.value = 1800;
    warmth.Q.value = 0.5;

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.14;

    const master = audioCtx.createGain();
    master.gain.value = 0.65;

    audioInput = audioCtx.createGain();
    audioInput.gain.value = 1;
    audioInput.connect(warmth);
    warmth.connect(compressor);
    compressor.connect(master);
    master.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioInput;
}

function playBlip(profile = {}, seed = 1) {
  if (!comicSoundOn) return;
  const dest = ensureAudioChain();
  if (!dest) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const ratios = [0.92, 1.0, 1.08, 1.14, 1.22];
  const base = (profile.base || 280) * ratios[(seed * 13) % ratios.length];
  // Soften harsh square/sawtooth waves so blips feel warm and ear-friendly
  const rawWave = profile.wave || 'triangle';
  osc.type = rawWave === 'sawtooth' ? 'triangle' : rawWave === 'square' ? 'triangle' : rawWave;
  const dur = rawWave === 'sawtooth' ? 0.068 : 0.056;
  const peak = base > 520 ? 0.045 : 0.065;
  osc.frequency.setValueAtTime(Math.max(55, base), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(48, base * (profile.glide || 1.02)), now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.012);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

// ---------------------------------------------------------------------------
// 1. Mobile Navigation & Trailer Play Button
// ---------------------------------------------------------------------------
const trailerVideo = document.getElementById('trailer-video');
const trailerPlayBtn = document.getElementById('trailer-play-btn');
if (trailerVideo && trailerPlayBtn) {
  const startTrailer = () => {
    trailerPlayBtn.classList.add('hidden');
    trailerVideo.setAttribute('controls', 'controls');
    trailerVideo.play().catch(() => {});
  };
  trailerPlayBtn.addEventListener('click', startTrailer);
  trailerVideo.addEventListener('play', () => {
    trailerPlayBtn.classList.add('hidden');
    trailerVideo.setAttribute('controls', 'controls');
  });
  trailerVideo.addEventListener('ended', () => {
    trailerVideo.removeAttribute('controls');
    trailerPlayBtn.classList.remove('hidden');
  });
}
const navToggle = document.getElementById('nav-toggle');
const mobileMenu = document.getElementById('mobile-menu');

function setMenuOpen(open) {
  navToggle.setAttribute('aria-expanded', String(open));
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
}

navToggle.addEventListener('click', () => {
  setMenuOpen(navToggle.getAttribute('aria-expanded') !== 'true');
});
mobileMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

// ---------------------------------------------------------------------------
// 2. Ambient Hero Starfield Canvas
// ---------------------------------------------------------------------------
const heroBg = document.getElementById('hero-canvas');
const heroBgCtx = heroBg.getContext('2d');
const stars = Array.from({ length: 110 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  s: i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1,
  v: 0.015 + Math.random() * 0.055,
  c: i % 9 === 0 ? '#ffd447' : i % 4 === 0 ? '#38e8ff' : '#d6e9ff',
}));

function resizeHeroBg() {
  const rect = heroBg.parentElement.getBoundingClientRect();
  heroBg.width = Math.max(320, Math.floor(rect.width));
  heroBg.height = Math.max(420, Math.floor(rect.height));
}
resizeHeroBg();
window.addEventListener('resize', resizeHeroBg);

// Hero Showcase Canvas: Starfall Wing flying over Aether Colony with 5 Relays
const heroShipCanvas = document.getElementById('hero-ship-canvas');
const heroShipCtx = heroShipCanvas.getContext('2d');
heroShipCtx.imageSmoothingEnabled = false;

function drawHeroShowcase(t) {
  const ctx = heroShipCtx;
  const W = heroShipCanvas.width;
  const H = heroShipCanvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#070f28';
  ctx.fillRect(0, 0, W, H);

  // Parallax twinkling stars
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 73 + t * (12 + (i % 4) * 9)) % (W + 10)) - 5;
    const sy = (i * 29) % (H - 22);
    ctx.fillStyle = i % 6 === 0 ? '#ffd447' : '#8edfff';
    ctx.fillRect(Math.floor(W - sx), sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
  }

  // Horizon planet band
  ctx.fillStyle = '#112c5c';
  ctx.beginPath();
  ctx.arc(W * 0.5, H + 96, 178, Math.PI, 0);
  ctx.fill();

  // Aether Colony dome
  ctx.fillStyle = '#38e8ff';
  ctx.beginPath();
  ctx.arc(W * 0.5, H + 8, 42, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#0c2345';
  ctx.beginPath();
  ctx.arc(W * 0.5, H + 8, 37, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd447';
  for (let wx = W * 0.5 - 24; wx <= W * 0.5 + 22; wx += 8) {
    ctx.fillRect(Math.round(wx), H - 18, 4, 18);
  }

  // Five glowing Starlight Relays arcing across the sky
  for (let i = 0; i < 5; i++) {
    const rx = W * 0.24 + i * (W * 0.13);
    const ry = 42 - Math.abs(i - 2) * 8 + Math.sin(t * 2.2 + i) * 3;
    ctx.fillStyle = 'rgba(255, 212, 71, 0.24)';
    ctx.fillRect(Math.round(rx - 7), Math.round(ry - 7), 14, 14);
    ctx.fillStyle = '#ffd447';
    ctx.fillRect(Math.round(rx - 4), Math.round(ry - 4), 8, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(rx - 2), Math.round(ry - 2), 4, 4);
  }

  // Starfall Wing ship patrolling with animated thruster
  const ship = getShipSpriteForTier(3);
  if (imgReady(ship)) {
    const sw = ship.naturalWidth;
    const sh = ship.naturalHeight;
    const shipX = W * 0.5 + Math.sin(t * 1.15) * 62;
    const shipY = 74 + Math.cos(t * 2.3) * 6;
    const flame = 6 + (Math.floor(t * 18) % 6);
    ctx.save();
    ctx.translate(Math.round(shipX), Math.round(shipY));
    ctx.fillStyle = '#ff9633';
    ctx.fillRect(-5, sh / 2 - 2, 10, flame);
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(-2, sh / 2 - 2, 4, Math.max(2, flame - 3));
    ctx.drawImage(ship, -sw / 2, -sh / 2);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// 3. Animated 5-Panel Comic Story Reader ("Issue #1: The Stolen Light")
// ---------------------------------------------------------------------------
const COMIC_PANELS = [
  {
    caption: '01 • THE GOLDEN AGE',
    sfx: '',
    sfxClass: '',
    speaker: 'nova',
    speakerName: 'NOVA',
    speakerRole: 'CHIEF ENGINEER',
    duration: 5.4,
    text: 'For 100 years, Aether Colony lived in peace. Five glowing Starlight Relays gave us warm light, clean air, and a sky shield.',
    draw(ctx, W, H, t, p) {
      ctx.fillStyle = '#0c234f';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1b4b8a';
      ctx.fillRect(0, H * 0.48, W, H * 0.52);

      // Twinkling stars
      for (let i = 0; i < 28; i++) {
        const twinkle = Math.sin(t * 3 + i * 1.7) > -0.2 ? 2 : 1;
        ctx.fillStyle = i % 5 === 0 ? '#ffd447' : '#d8f4ff';
        ctx.fillRect((i * 41) % W, (i * 23) % (H * 0.5), twinkle, twinkle);
      }

      // Soft pulsing light beams down to Aether Dome
      const domeX = W / 2;
      const domeY = H + 8;
      for (let i = 0; i < 5; i++) {
        const rx = 56 + i * 62;
        const ry = 82 - Math.abs(i - 2) * 14 + Math.sin(t * 2.4 + i) * 5;
        ctx.strokeStyle = `rgba(255, 224, 102, ${0.18 + Math.sin(t * 3 + i) * 0.08})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(domeX, domeY - 40);
        ctx.stroke();

        // Pixel relay icon
        ctx.fillStyle = '#050812';
        ctx.fillRect(Math.round(rx - 9), Math.round(ry - 9), 18, 18);
        ctx.fillStyle = '#38e8ff';
        ctx.fillRect(Math.round(rx - 13), Math.round(ry - 2), 4, 4);
        ctx.fillRect(Math.round(rx + 9), Math.round(ry - 2), 4, 4);
        ctx.fillStyle = '#ffd447';
        ctx.fillRect(Math.round(rx - 6), Math.round(ry - 6), 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(rx - 3), Math.round(ry - 3), 6, 6);
      }

      // Aether Colony dome
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath();
      ctx.arc(domeX, domeY, 82, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#0e2d52';
      ctx.beginPath();
      ctx.arc(domeX, domeY, 72, Math.PI, 0);
      ctx.fill();
      // City lights glowing warmly
      ctx.fillStyle = '#ffd447';
      for (let wx = domeX - 48; wx <= domeX + 44; wx += 14) {
        const h = 24 + ((wx * 3) % 24);
        ctx.fillRect(wx, H - h, 8, h);
      }
      // Subtle floating Starfall patrol ship
      const ship = getShipSpriteForTier(1);
      if (imgReady(ship)) ctx.drawImage(ship, Math.round(W * 0.15 + p * W * 0.65), Math.round(36 + Math.sin(t * 4) * 3));
    },
  },
  {
    caption: '02 • THE GREAT HEIST',
    sfx: 'ZAP!',
    sfxClass: 'zap',
    speaker: 'omega',
    speakerName: 'OVERLORD VEXUS',
    speakerRole: 'VOID CITADEL',
    duration: 5.8,
    text: 'One dark night, Overlord Vexus attacked from the Void Citadel! He zapped down lightning beams and stole all 5 Relays.',
    draw(ctx, W, H, t, p) {
      const shakeX = Math.sin(t * 42) * 2.5;
      const shakeY = Math.cos(t * 38) * 1.5;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      ctx.fillStyle = '#24081d';
      ctx.fillRect(-6, -6, W + 12, H + 12);

      // Action speed rays flashing behind Vexus
      ctx.strokeStyle = '#ff4769';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2, 42);
        ctx.lineTo(i * 72 + Math.sin(t * 6 + i) * 12, H + 10);
        ctx.stroke();
      }

      // 5 Relays being pulled UP into Vexus's ship!
      const pull = Math.min(1, p * 1.25);
      for (let i = 0; i < 5; i++) {
        const sx = 54 + i * 62;
        const rx = sx + (W / 2 - sx) * pull;
        const ry = 166 - pull * 108;

        // Jagged tractor lightning
        ctx.strokeStyle = Math.floor(t * 16 + i) % 2 === 0 ? '#ffd447' : '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W / 2, 64);
        ctx.lineTo((W / 2 + rx) / 2 + Math.sin(t * 32 + i) * 10, (64 + ry) / 2);
        ctx.lineTo(rx, ry);
        ctx.stroke();

        ctx.fillStyle = '#ffd447';
        ctx.fillRect(Math.round(rx - 6), Math.round(ry - 6), 12, 12);
        ctx.fillStyle = '#fff';
        ctx.fillRect(Math.round(rx - 2), Math.round(ry - 2), 4, 4);
      }

      // Vexus Omega Nexus descending slightly
      const boss = sprites.bosses.omega.normal;
      const bw = Math.round((boss.naturalWidth || 81) * 1.35);
      const bh = Math.round((boss.naturalHeight || 54) * 1.35);
      const by = 18 + Math.sin(t * 5) * 4;
      if (imgReady(boss)) {
        ctx.drawImage(boss, Math.round(W / 2 - bw / 2), Math.round(by), bw, bh);
      }
      ctx.restore();
    },
  },
  {
    caption: '03 • THE LAST SHIP',
    sfx: 'WHOOSH!',
    sfxClass: 'whoosh',
    speaker: 'kael',
    speakerName: 'KAEL',
    speakerRole: 'STARFALL PILOT',
    duration: 5.5,
    text: 'The colony lights went dark one by one. Only one fast prototype ship escaped the attack... Starfall Wing!',
    draw(ctx, W, H, t, p) {
      ctx.fillStyle = '#090b1a';
      ctx.fillRect(0, 0, W, H);

      // Stars rushing backward diagonally
      for (let i = 0; i < 30; i++) {
        const sx = (i * 53 - t * 90) % W;
        const sy = (i * 31 + t * 48) % H;
        ctx.fillStyle = '#89a7e0';
        ctx.fillRect((sx + W) % W, (sy + H) % H, 2, 2);
      }

      // Fading dark dome left behind
      ctx.fillStyle = '#1b243d';
      ctx.beginPath();
      ctx.arc(76, H + 8, 68, Math.PI, 0);
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const lit = p < (0.8 - i * 0.14);
        ctx.fillStyle = lit ? '#ffd447' : '#2a344f';
        ctx.fillRect(36 + i * 16, H - 22, 10, 22);
      }

      // Launching ship flying diagonally up-right!
      const prog = Math.min(1, p * 1.15);
      const x = 90 + prog * 195;
      const y = 176 - prog * 120;

      // Blazing exhaust trail
      ctx.fillStyle = '#ff9633';
      ctx.beginPath();
      ctx.moveTo(76, H);
      ctx.lineTo(x - 8, y + 6);
      ctx.lineTo(x + 10, y + 20);
      ctx.lineTo(124, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.moveTo(88, H);
      ctx.lineTo(x - 2, y + 10);
      ctx.lineTo(x + 5, y + 15);
      ctx.lineTo(110, H);
      ctx.closePath();
      ctx.fill();

      const ship = getShipSpriteForTier(2);
      if (imgReady(ship)) {
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y));
        ctx.rotate(0.75);
        ctx.drawImage(ship, -ship.naturalWidth, -ship.naturalHeight, ship.naturalWidth * 2, ship.naturalHeight * 2);
        ctx.restore();
      }
    },
  },
  {
    caption: '04 • WHY WE FIGHT',
    sfx: 'GO!',
    sfxClass: 'go',
    speaker: 'bip',
    speakerName: 'BIP',
    speakerRole: 'SHIP AI',
    duration: 5.5,
    text: 'Kael flies the ship. Nova upgrades the blasters. Bip watches the radar. Together, they will bring every light back home!',
    draw(ctx, W, H, t) {
      ctx.fillStyle = '#0d2e3d';
      ctx.fillRect(0, 0, W, H);
      // Animated racing stripe
      ctx.fillStyle = '#144d63';
      ctx.fillRect(0, 56, W, 94);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(0, 54, W, 4);
      ctx.fillRect(0, 150, W, 4);

      const frame = Math.floor(t * 5) % 2;
      const bounce = (offset) => Math.round(Math.sin(t * 4.5 + offset) * 4);
      const trio = [
        { key: 'kael', x: 34, y: 66 + bounce(0), size: 78 },
        { key: 'nova', x: 138, y: 58 + bounce(1.4), size: 84 },
        { key: 'bip', x: 248, y: 68 + bounce(2.8), size: 76 },
      ];
      for (const item of trio) {
        const ch = CHARACTERS[item.key];
        ctx.fillStyle = '#050812';
        ctx.fillRect(item.x - 4, item.y - 4, item.size + 8, item.size + 8);
        ctx.fillStyle = '#0b1730';
        ctx.fillRect(item.x, item.y, item.size, item.size);
        if (imgReady(ch.frames[frame])) ctx.drawImage(ch.frames[frame], item.x + 2, item.y + 2, item.size - 4, item.size - 4);
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(item.x, item.y, item.size, item.size);
      }
    },
  },
  {
    caption: '05 • FIVE SECTORS AHEAD',
    sfx: 'PING!',
    sfxClass: 'ping',
    speaker: 'nova',
    speakerName: 'NOVA',
    speakerRole: 'CHIEF ENGINEER',
    duration: 5.8,
    text: 'Orbit, Magma, Nebula, Ice, and the Void Citadel. Clear all 13 stages... and watch out for the Deep Space signal after Victory!',
    draw(ctx, W, H, t, p) {
      ctx.fillStyle = '#080e24';
      ctx.fillRect(0, 0, W, H);
      const nodes = [
        { x: 46, y: 124, c: '#38e8ff', name: 'S1' },
        { x: 112, y: 78, c: '#ff9633', name: 'S4' },
        { x: 180, y: 130, c: '#d45eff', name: 'S7' },
        { x: 248, y: 78, c: '#66ecff', name: 'S10' },
        { x: 314, y: 112, c: '#ff3668', name: 'S13' },
      ];
      // Route dashed line
      ctx.strokeStyle = '#3b569c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      nodes.forEach((n, i) => (i === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
      ctx.stroke();

      // Animated flying ship traversing the route!
      const seg = Math.min(3.99, p * 4.4);
      const idx = Math.floor(seg);
      const f = seg - idx;
      const a = nodes[idx];
      const b = nodes[Math.min(4, idx + 1)];
      const sx = a.x + (b.x - a.x) * f;
      const sy = a.y + (b.y - a.y) * f;

      nodes.forEach((n, i) => {
        const pulse = Math.sin(t * 5 + i) * 3;
        ctx.fillStyle = '#050812';
        ctx.fillRect(n.x - 16, n.y - 16, 32, 32);
        ctx.fillStyle = i <= idx ? n.c : '#1b284d';
        ctx.fillRect(n.x - 12, n.y - 12, 24, 24);
        ctx.fillStyle = '#fff';
        ctx.font = '10px "StarfallPixel", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(n.name, n.x, n.y + 4);
        if (i === 4) {
          ctx.strokeStyle = '#ff3668';
          ctx.lineWidth = 2;
          ctx.strokeRect(n.x - 20 - pulse, n.y - 20 - pulse, 40 + pulse * 2, 40 + pulse * 2);
        }
      });

      const ship = getShipSpriteForTier(3);
      if (imgReady(ship)) ctx.drawImage(ship, Math.round(sx - ship.naturalWidth / 2), Math.round(sy - ship.naturalHeight - 8));
    },
  },
];

let comicIdx = 0;
let comicElapsed = 0;
let comicPlaying = !reducedMotion;
let lastTypedLen = 0;

const mainComicCanvas = document.getElementById('comic-main-canvas');
const mainComicCtx = mainComicCanvas.getContext('2d');
const comicThumbs = document.getElementById('comic-thumbs');
const comicPrev = document.getElementById('comic-prev');
const comicNext = document.getElementById('comic-next');
const comicPlayBtn = document.getElementById('comic-play');
const comicSoundBtn = document.getElementById('comic-sound');
const comicCounter = document.getElementById('comic-counter');
const comicCaption = document.getElementById('comic-caption-badge');
const comicSfx = document.getElementById('comic-sfx-badge');
const comicProg = document.getElementById('comic-progress-fill');
const comicBubbleText = document.getElementById('comic-bubble-text');
const comicSpeakerName = document.getElementById('comic-speaker-name');
const comicSpeakerRole = document.getElementById('comic-speaker-role');
const comicSpeakerCanvas = document.getElementById('comic-speaker-portrait');
const comicSpeakerCtx = comicSpeakerCanvas.getContext('2d');

const thumbCanvases = COMIC_PANELS.map((panel, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'comic-thumb';
  btn.setAttribute('role', 'tab');
  btn.innerHTML = `<canvas width="120" height="68"></canvas><span>${panel.caption.split('•')[0].trim()}</span>`;
  btn.addEventListener('click', () => goToPanel(idx));
  comicThumbs.appendChild(btn);
  return { btn, canvas: btn.querySelector('canvas') };
});

function renderComicMeta() {
  const panel = COMIC_PANELS[comicIdx];
  const ch = CHARACTERS[panel.speaker] || CHARACTERS.nova;
  comicCounter.textContent = `PANEL ${comicIdx + 1} / ${COMIC_PANELS.length}`;
  comicCaption.textContent = panel.caption;
  comicSpeakerName.textContent = panel.speakerName;
  comicSpeakerName.style.color = ch.color === '#ffd447' ? '#9e6500' : ch.color;
  comicSpeakerRole.textContent = panel.speakerRole;
  if (panel.sfx) {
    comicSfx.textContent = panel.sfx;
    comicSfx.className = `comic-sfx ${panel.sfxClass}`;
  } else {
    comicSfx.className = 'comic-sfx hidden';
  }
  thumbCanvases.forEach(({ btn }, i) => {
    btn.classList.toggle('active', i === comicIdx);
    btn.setAttribute('aria-selected', String(i === comicIdx));
  });
}

function goToPanel(idx) {
  comicIdx = (idx + COMIC_PANELS.length) % COMIC_PANELS.length;
  comicElapsed = 0;
  lastTypedLen = 0;
  comicBubbleText.textContent = reducedMotion ? COMIC_PANELS[comicIdx].text : '';
  renderComicMeta();
}

comicPrev.addEventListener('click', () => goToPanel(comicIdx - 1));
comicNext.addEventListener('click', () => goToPanel(comicIdx + 1));
comicPlayBtn.addEventListener('click', () => {
  comicPlaying = !comicPlaying;
  comicPlayBtn.textContent = comicPlaying ? 'Pause' : 'Play';
});
comicSoundBtn.addEventListener('click', () => {
  comicSoundOn = !comicSoundOn;
  comicSoundBtn.textContent = comicSoundOn ? 'SFX: ON' : 'SFX: OFF';
  comicSoundBtn.setAttribute('aria-pressed', String(comicSoundOn));
  if (comicSoundOn) playBlip(CHARACTERS.bip.voice, 3);
});
comicPlayBtn.textContent = comicPlaying ? 'Pause' : 'Play';
goToPanel(0);

// Draw static preview thumbnails once artwork finishes loading
function renderThumbs() {
  thumbCanvases.forEach(({ canvas }, i) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 120, 68);
    ctx.save();
    ctx.scale(120 / 360, 68 / 204);
    ctx.imageSmoothingEnabled = false;
    COMIC_PANELS[i].draw(ctx, 360, 204, 1.2 + i, 0.55);
    ctx.restore();
  });
}
renderThumbs();
window.addEventListener('load', renderThumbs);

// ---------------------------------------------------------------------------
// 4. Worlds & Places Pixel Atlas
// ---------------------------------------------------------------------------
const WORLDS = [
  {
    tag: 'HOMEWORLD • SAFE HAVEN',
    name: 'Aether Colony',
    bg: '#0e2854',
    accent: '#38e8ff',
    glow: '#ffd447',
    desc: 'A peaceful domed city powered for 100 years by five golden Starlight Relays hovering overhead.',
    kind: 'colony',
  },
  {
    tag: 'SECTOR 1 • STAGES 1–3',
    name: 'Orbital Drift',
    bg: '#091836',
    accent: '#56a3ff',
    glow: '#38e8ff',
    desc: 'Debris lanes and patrol trenches right above Aether Colony. Guarded by Cmdr. Krag and his Iron Mandible.',
    kind: 'orbit',
  },
  {
    tag: 'SECTOR 2 • STAGES 4–6',
    name: 'Magma Belt',
    bg: '#2b1014',
    accent: '#ff7d33',
    glow: '#ffd447',
    desc: 'Molten asteroids and volcanic ash storms superheated by Pyra-9 to protect the stolen Magma Relay.',
    kind: 'magma',
  },
  {
    tag: 'SECTOR 3 • STAGES 7–9',
    name: 'Neon Nebula',
    bg: '#1b0d38',
    accent: '#d45eff',
    glow: '#38e8ff',
    desc: 'Shimmering violet clouds where Mirage bends light through orbiting prism shield nodes.',
    kind: 'nebula',
  },
  {
    tag: 'SECTOR 4 • STAGES 10–12',
    name: 'Frozen Fleet',
    bg: '#082438',
    accent: '#66ecff',
    glow: '#ffffff',
    desc: 'Drifting ice shards and slowing frost storms led by Sub-Zero along the outer glacier gate.',
    kind: 'ice',
  },
  {
    tag: 'SECTOR 5 • STAGE 13',
    name: 'Void Citadel',
    bg: '#170826',
    accent: '#ff3668',
    glow: '#a84dff',
    desc: 'Overlord Vexus&apos;s dark fortress holding the Starlight Core — and the gateway to Deep Space.',
    kind: 'void',
  },
];

const worldGrid = document.getElementById('world-grid');
const worldCanvases = WORLDS.map((w) => {
  const card = document.createElement('article');
  card.className = 'world-card';
  card.innerHTML = `
    <canvas width="180" height="92"></canvas>
    <div class="world-body">
      <div class="world-tag">${w.tag}</div>
      <h3>${w.name}</h3>
      <p>${w.desc}</p>
    </div>
  `;
  worldGrid.appendChild(card);
  return { w, canvas: card.querySelector('canvas') };
});

function drawWorldMini(w, canvas, t) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = w.bg;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 4 === 0 ? w.glow : '#dbeaff';
    ctx.fillRect((i * 29) % W, (i * 17) % H, 2, 2);
  }
  if (w.kind === 'colony') {
    ctx.fillStyle = w.accent;
    ctx.beginPath(); ctx.arc(90, H + 6, 40, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#0c2142';
    ctx.beginPath(); ctx.arc(90, H + 6, 35, Math.PI, 0); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = w.glow;
      ctx.fillRect(46 + i * 20, Math.round(28 - Math.abs(i - 2) * 5 + Math.sin(t * 2 + i) * 2), 6, 6);
    }
  } else if (w.kind === 'magma') {
    ctx.fillStyle = '#701b0e';
    ctx.beginPath(); ctx.arc(90, 52, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.accent;
    ctx.fillRect(74, 46, 32, 6);
    ctx.fillRect(82, 58, 18, 4);
    const boss = sprites.bosses.magma.normal;
    if (imgReady(boss)) ctx.drawImage(boss, Math.round(90 - boss.naturalWidth * 0.45), Math.round(26 + Math.sin(t * 2) * 3), boss.naturalWidth * 0.9, boss.naturalHeight * 0.9);
  } else if (w.kind === 'nebula') {
    const boss = sprites.bosses.prism.normal;
    if (imgReady(boss)) ctx.drawImage(boss, Math.round(90 - boss.naturalWidth * 0.45), Math.round(28 + Math.sin(t * 2.5) * 3), boss.naturalWidth * 0.9, boss.naturalHeight * 0.9);
    for (let i = 0; i < 3; i++) {
      const a = t * 1.4 + i * 2.1;
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(Math.round(90 + Math.cos(a) * 36 - 4), Math.round(48 + Math.sin(a) * 18 - 4), 8, 8);
    }
  } else if (w.kind === 'ice') {
    const boss = sprites.bosses.cryo.normal;
    if (imgReady(boss)) ctx.drawImage(boss, Math.round(90 - boss.naturalWidth * 0.45), Math.round(24 + Math.sin(t * 2) * 3), boss.naturalWidth * 0.9, boss.naturalHeight * 0.9);
    ctx.fillStyle = '#b8f7ff';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(18 + i * 28, Math.round((t * 24 + i * 19) % H), 4, 8);
    }
  } else if (w.kind === 'void') {
    ctx.strokeStyle = w.accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(90, 48, 28 + Math.sin(t * 3) * 4, 0, Math.PI * 2); ctx.stroke();
    const boss = sprites.bosses.omega.normal;
    if (imgReady(boss)) ctx.drawImage(boss, Math.round(90 - boss.naturalWidth * 0.45), Math.round(22 + Math.sin(t * 2.2) * 2), boss.naturalWidth * 0.9, boss.naturalHeight * 0.9);
  } else {
    const boss = sprites.bosses.mandible.normal;
    if (imgReady(boss)) ctx.drawImage(boss, Math.round(90 - boss.naturalWidth * 0.45), Math.round(26 + Math.sin(t * 2.1) * 3), boss.naturalWidth * 0.9, boss.naturalHeight * 0.9);
  }
}

// ---------------------------------------------------------------------------
// 5. Character Roster (Crew + Bosses) with Live Talking Portraits
// ---------------------------------------------------------------------------
const EXTRA_META = {
  kael: { place: 'Aether Colony', quote: 'Starfall Wing locked in. Bringing our power back!' },
  nova: { place: 'Hangar Bay 01', quote: 'Every coin gets us closer to Vexus!' },
  bip: { place: 'Starfall Wing AI', quote: 'Beep-boop! Radar online, danger ahead!' },
  mandible: { place: 'Orbital Drift • S1', quote: 'Turn back before my jaws crush your hull!' },
  magma: { place: 'Magma Belt • S4', quote: 'INTRUDER DETECTED. MELTDOWN READY.' },
  prism: { place: 'Neon Nebula • S7', quote: 'Catch me if you can, little spark!' },
  cryo: { place: 'Frozen Fleet • S10', quote: 'You will be frozen in orbit.' },
  omega: { place: 'Void Citadel • S13', quote: 'One tiny ship against the Void Empire?' },
};

const heroCastGrid = document.getElementById('hero-cast-grid');
const bossCastGrid = document.getElementById('boss-cast-grid');
const portraitRefs = [];

CREW_BIOS.forEach((item) => {
  const ch = CHARACTERS[item.key];
  const meta = EXTRA_META[item.key];
  const isHero = item.key === 'kael' || item.key === 'nova' || item.key === 'bip';
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'cast-card';
  card.setAttribute('aria-label', `${ch.name}, ${ch.role}. Tap to hear voice blip.`);
  card.innerHTML = `
    <div class="cast-portrait-box"><canvas width="64" height="64"></canvas></div>
    <div class="cast-name" style="color:${ch.color}">${ch.name}</div>
    <div class="cast-role">${ch.role}</div>
    <div class="cast-place">${meta.place}</div>
    <p class="cast-bio">${item.bio}</p>
    <div class="cast-quote">&ldquo;${meta.quote}&rdquo;</div>
  `;
  const cv = card.querySelector('canvas');
  const ref = { key: item.key, canvas: cv, talking: 0 };
  portraitRefs.push(ref);

  card.addEventListener('click', () => {
    ref.talking = 14;
    if (!comicSoundOn) {
      comicSoundOn = true;
      comicSoundBtn.textContent = 'SFX: ON';
      comicSoundBtn.setAttribute('aria-pressed', 'true');
    }
    for (let i = 0; i < 4; i++) {
      setTimeout(() => playBlip(ch.voice, i + item.key.length), i * 65);
    }
  });

  (isHero ? heroCastGrid : bossCastGrid).appendChild(card);
});

// ---------------------------------------------------------------------------
// 6. Scroll Reveals & Word-by-Word Tagline Reveal
// ---------------------------------------------------------------------------
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        revealObserver.unobserve(e.target);
      }
    }
  },
  { threshold: 0.14 }
);
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// Build word spans for tagline reveal
const taglineEl = document.getElementById('tagline-reveal');
const words = taglineEl.textContent.trim().split(/\s+/);
taglineEl.innerHTML = words.map((w) => `<span class="tagline-word">${w}</span>`).join(' ');
const wordSpans = Array.from(taglineEl.querySelectorAll('.tagline-word'));

let taglineTicking = false;
function updateTaglineReveal() {
  taglineTicking = false;
  if (reducedMotion) {
    wordSpans.forEach((w) => w.classList.add('lit'));
    return;
  }
  const rect = taglineEl.getBoundingClientRect();
  const vh = window.innerHeight || 800;
  const start = vh * 0.88;
  const end = vh * 0.36;
  const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
  const count = Math.round(progress * wordSpans.length);
  wordSpans.forEach((w, i) => w.classList.toggle('lit', i < count));
}
window.addEventListener('scroll', () => {
  if (!taglineTicking) {
    taglineTicking = true;
    requestAnimationFrame(updateTaglineReveal);
  }
}, { passive: true });
updateTaglineReveal();

// ---------------------------------------------------------------------------
// 7. Single Smooth Animation Loop
// ---------------------------------------------------------------------------
let lastT = performance.now();
let animT = 0;

function tick(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  animT += dt;

  // Ambient hero starfield
  const bw = heroBg.width;
  const bh = heroBg.height;
  heroBgCtx.fillStyle = '#060916';
  heroBgCtx.fillRect(0, 0, bw, bh);
  for (const st of stars) {
    if (!reducedMotion) {
      st.y += st.v * dt;
      if (st.y > 1) st.y -= 1;
    }
    heroBgCtx.fillStyle = st.c;
    heroBgCtx.fillRect(Math.floor(st.x * bw), Math.floor(st.y * bh), st.s, st.s);
  }

  // Hero showcase canvas
  drawHeroShowcase(reducedMotion ? 0 : animT);

  // Active comic panel animation + typewriter
  const panel = COMIC_PANELS[comicIdx];
  if (comicPlaying && !reducedMotion) {
    comicElapsed += dt;
    if (comicElapsed >= panel.duration) {
      goToPanel(comicIdx + 1);
    }
  }
  const activePanel = COMIC_PANELS[comicIdx];
  const progress = Math.max(0, Math.min(1, comicElapsed / activePanel.duration));
  comicProg.style.width = `${Math.round(progress * 100)}%`;

  mainComicCtx.imageSmoothingEnabled = false;
  activePanel.draw(mainComicCtx, 360, 204, reducedMotion ? 1.2 : animT, reducedMotion ? 0.55 : progress);

  if (!reducedMotion) {
    const typedLen = Math.min(activePanel.text.length, Math.floor(comicElapsed * 36));
    if (typedLen !== lastTypedLen) {
      lastTypedLen = typedLen;
      comicBubbleText.textContent = activePanel.text.slice(0, typedLen);
      const ch = CHARACTERS[activePanel.speaker] || CHARACTERS.nova;
      if (typedLen % 4 === 1 && /[a-zA-Z0-9]/.test(activePanel.text[typedLen - 1] || '')) {
        playBlip(ch.voice, typedLen);
      }
    }
  }

  const spCh = CHARACTERS[activePanel.speaker] || CHARACTERS.nova;
  const spTalking = !reducedMotion && lastTypedLen < activePanel.text.length;
  comicSpeakerCtx.imageSmoothingEnabled = false;
  comicSpeakerCtx.clearRect(0, 0, 44, 44);
  const spImg = spCh.frames[spTalking ? Math.floor(animT * 7) % 2 : 0];
  if (imgReady(spImg)) comicSpeakerCtx.drawImage(spImg, 0, 0, 44, 44);

  // World cards subtle animation
  for (const item of worldCanvases) {
    drawWorldMini(item.w, item.canvas, reducedMotion ? 0.6 : animT);
  }

  // Character portraits idle / talk animation
  for (const ref of portraitRefs) {
    const pctx = ref.canvas.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, 64, 64);
    let f = 0;
    if (ref.talking > 0) {
      ref.talking -= dt * 18;
      f = Math.floor(animT * 10) % 2;
    } else if (!reducedMotion && Math.sin(animT * 1.4 + ref.key.length) > 0.88) {
      f = 1;
    }
    const pImg = CHARACTERS[ref.key].frames[f];
    if (imgReady(pImg)) pctx.drawImage(pImg, 0, 0, 64, 64);
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
