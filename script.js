const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => window.innerWidth < 760;

/* ===================================================================
   LENIS — buttery smooth scroll (real scrollY, keeps position:sticky
   working, so the pinned intro/universe/final sections still pin correctly)
   =================================================================== */
let lenis = null;
if (!prefersReducedMotion && window.Lenis) {
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => 1 - Math.pow(1 - t, 4), // easeOutQuart — smooth, no overshoot
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.15,
  });
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // scroll progress bar
  const progressBar = document.getElementById('scrollProgressBar');
  lenis.on('scroll', ({ scroll, limit }) => {
    if (progressBar && limit > 0) {
      progressBar.style.transform = `scaleX(${scroll / limit})`;
    }
  });

  // route in-page anchor links (nav + menu) through Lenis for consistent easing
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.3, easing: (t) => 1 - Math.pow(1 - t, 4) });
    });
  });
}

/* ---- opening animation: fade out after the sequence completes ---- */
const preloader = document.getElementById('preloader');
if (preloader) {
  const delay = prefersReducedMotion ? 500 : 2700;
  setTimeout(() => {
    preloader.classList.add('is-done');
    document.body.style.overflow = '';
  }, delay);
  document.body.style.overflow = prefersReducedMotion ? '' : 'hidden';
  setTimeout(() => { document.body.style.overflow = ''; }, delay);
}

/* ===================================================================
   UNIVERSE — Three.js ambient background (core, orbit rings, nodes, particles)
   =================================================================== */
const canvas = document.getElementById('universe');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);

function makeGlowTexture(color) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

// central core: glow + logo billboard
const glowTex = makeGlowTexture('rgba(255,209,42,0.9)');
const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
coreGlow.scale.set(3.4, 3.4, 1);
scene.add(coreGlow);

const loader = new THREE.TextureLoader();
const coreLogoTex = loader.load('logo-7-ansizopart-ig.png');
const coreLogo = new THREE.Sprite(new THREE.SpriteMaterial({ map: coreLogoTex, transparent: true }));
coreLogo.scale.set(1.1, 1.1, 1);
scene.add(coreLogo);

// orbit rings
function makeRing(radius, tiltX, opacity) {
  const points = [];
  const segments = isMobile() ? 48 : 96;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: 0xffd12a, transparent: true, opacity });
  const line = new THREE.LineLoop(geo, mat);
  line.rotation.x = tiltX;
  scene.add(line);
  return line;
}
const ringA = makeRing(4, 0.35, 0.16);
const ringB = makeRing(5.4, -0.2, 0.09);

// world nodes: instagram / youtube / facebook / music
const nodeGlowTex = makeGlowTexture('rgba(255,209,42,0.85)');
const NODE_DEFS = [
  { key: 'instagram', angle: Math.PI * 0.75, radius: 4, y: 0.2 },
  { key: 'youtube', angle: Math.PI * 0.25, radius: 4.6, y: -0.3 },
  { key: 'facebook', angle: -Math.PI * 0.25, radius: 4, y: 0.4 },
  { key: 'music', angle: -Math.PI * 0.75, radius: 5, y: -0.15 },
];
const nodes = NODE_DEFS.map((def) => {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: nodeGlowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7 }));
  const base = new THREE.Vector3(Math.cos(def.angle) * def.radius, def.y, Math.sin(def.angle) * def.radius);
  sprite.position.copy(base);
  sprite.scale.set(0.5, 0.5, 1);
  scene.add(sprite);
  return { ...def, sprite, base, focus: 0 };
});

// particle field
const particleCount = prefersReducedMotion ? 0 : (isMobile() ? 140 : 320);
let particles = null;
if (particleCount > 0) {
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const r = 6 + Math.random() * 10;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos((Math.random() * 2) - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.5;
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.5 });
  particles = new THREE.Points(geo, mat);
  scene.add(particles);
}

camera.position.set(0, 1.2, 9);
camera.lookAt(0, 0, 0);

/* ---- focus / camera state ---- */
let activeNode = null;     // 'instagram' | 'youtube' | 'facebook' | null
let convergeTarget = 0;    // 0 normal, 1 = final scene (nodes collapse to core)
let convergeCurrent = 0;
let idleAzimuth = 0;
let targetAzimuth = 0;
let currentAzimuth = 0;
let targetRadius = 9;
let currentRadius = 9;

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);

const clock = new THREE.Clock();
function animate() {
  const t = clock.getElapsedTime();

  if (!prefersReducedMotion) {
    idleAzimuth += 0.0009;
    // find target azimuth from focused node (so camera drifts toward that world)
    let baseTarget = idleAzimuth;
    let baseRadius = 9;
    const focusedDef = NODE_DEFS.find((d) => d.key === activeNode);
    if (focusedDef) {
      baseTarget = -focusedDef.angle + Math.PI / 2;
      baseRadius = 6.5;
    }
    targetAzimuth = baseTarget;
    targetRadius = baseRadius;
    // slightly softer, slightly quicker-settling lerp so world-to-world
    // travel feels more like a deliberate glide than a slow drag
    currentAzimuth += (targetAzimuth - currentAzimuth) * 0.035;
    currentRadius += (targetRadius - currentRadius) * 0.045;
    convergeCurrent += (convergeTarget - convergeCurrent) * 0.04;

    camera.position.x = Math.sin(currentAzimuth) * currentRadius;
    camera.position.z = Math.cos(currentAzimuth) * currentRadius;
    camera.position.y = 1.2 + Math.sin(t * 0.15) * 0.15;
    camera.lookAt(0, 0, 0);

    coreGlow.scale.setScalar(3.4 + Math.sin(t * 0.8) * 0.15 + convergeCurrent * 1.2);
    ringA.rotation.z += 0.0006;
    ringB.rotation.z -= 0.0004;
    ringA.material.opacity = 0.16 * (1 - convergeCurrent);
    ringB.material.opacity = 0.09 * (1 - convergeCurrent);
    if (particles) particles.rotation.y += 0.0003;

    nodes.forEach((n) => {
      n.focus += ((n.key === activeNode ? 1 : 0) - n.focus) * 0.05;
      const scale = 0.5 + n.focus * 0.5;
      n.sprite.scale.set(scale, scale, 1);
      n.sprite.material.opacity = (0.5 + n.focus * 0.5) * (1 - convergeCurrent * 0.8);
      n.sprite.position.copy(n.base).multiplyScalar(1 - convergeCurrent);
    });
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

/* ---- section → focus mapping (IntersectionObserver, not per-pixel scroll) ---- */
const focusObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const id = entry.target.id;
    if (id === 'instagram') activeNode = 'instagram';
    else if (id === 'youtube') activeNode = 'youtube';
    else if (id === 'facebook') activeNode = 'facebook';
    else if (id === 'worlds') activeNode = 'music';
    else activeNode = null;

    convergeTarget = id === 'final' ? 1 : 0;

    document.querySelectorAll('.universe-labels span').forEach((el) => {
      el.classList.toggle('is-focus', el.dataset.node === activeNode);
    });
  });
}, { threshold: 0.45 });

['instagram', 'youtube', 'facebook', 'worlds', 'creator', 'contact', 'final', 'universe-section', 'intro']
  .forEach((id) => {
    const el = document.getElementById(id);
    if (el) focusObserver.observe(el);
  });

/* ===================================================================
   INTRO STAGE SEQUENCING (pinned block, progress-based)
   =================================================================== */
const introPin = document.querySelector('.intro-pin');
const introStages = document.querySelectorAll('.intro-stage');
function updateIntroStage() {
  if (!introPin) return;
  const rect = introPin.getBoundingClientRect();
  const total = rect.height - window.innerHeight;
  let progress = total > 0 ? (-rect.top) / total : 0;
  progress = Math.min(1, Math.max(0, progress));
  const stageIndex = Math.min(introStages.length - 1, Math.floor(progress * introStages.length));
  introStages.forEach((el, i) => el.classList.toggle('is-active', i === stageIndex));
}
let introTicking = false;
window.addEventListener('scroll', () => {
  if (!introTicking) {
    requestAnimationFrame(() => { updateIntroStage(); introTicking = false; });
    introTicking = true;
  }
}, { passive: true });
updateIntroStage();

/* ===================================================================
   MENU OVERLAY
   =================================================================== */
const menuBtn = document.getElementById('menuBtn');
const menuOverlay = document.getElementById('menuOverlay');
menuBtn.addEventListener('click', () => {
  const isOpen = menuOverlay.classList.toggle('is-open');
  menuBtn.setAttribute('aria-expanded', String(isOpen));
});
document.querySelectorAll('.menu-link').forEach((link) => {
  link.addEventListener('click', () => {
    menuOverlay.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  });
});

/* ===================================================================
   CURSOR — dot + expanding ring + label (desktop only)
   =================================================================== */
const cursorDot = document.getElementById('cursorDot');
const cursorRing = document.getElementById('cursorRing');
const cursorLabel = document.getElementById('cursorLabel');

if (!prefersReducedMotion && window.matchMedia('(hover:hover)').matches) {
  let mouseX = 0, mouseY = 0, ringX = 0, ringY = 0;
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%,-50%)`;
  });
  function animateRing() {
    // softer follow (was .18) — reads as a trailing ring rather than snapping to the dot
    ringX += (mouseX - ringX) * 0.14;
    ringY += (mouseY - ringY) * 0.14;
    cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%,-50%)`;
    requestAnimationFrame(animateRing);
  }
  animateRing();

  document.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => {
      cursorRing.classList.add('is-hover');
      cursorLabel.textContent = el.dataset.cursor || 'OPEN';
    });
    el.addEventListener('mouseleave', () => {
      cursorRing.classList.remove('is-hover');
      cursorLabel.textContent = '';
    });
  });
}

/* ===================================================================
   SCROLL REVEALS (worlds, cards, contact) — with stagger for orbit-arc
   =================================================================== */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const el = entry.target;
      const i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
      el.style.transitionDelay = prefersReducedMotion ? '0ms' : `${i * 90}ms`;
      el.classList.add('is-visible');
      revealObserver.unobserve(el);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach((el) => revealObserver.observe(el));

/* ===================================================================
   CREATOR — mouse parallax (desktop, motion-safe only)
   =================================================================== */
const creatorChar = document.getElementById('creatorChar');
if (creatorChar && !prefersReducedMotion && window.matchMedia('(hover:hover)').matches) {
  window.addEventListener('mousemove', (e) => {
    const px = (e.clientX / window.innerWidth - 0.5) * 2;
    const py = (e.clientY / window.innerHeight - 0.5) * 2;
    creatorChar.style.transform = `translate(${px * 10}px, ${py * 10}px)`;
  });
}

/* ===================================================================
   CONTACT CARDS — subtle 3D tilt (desktop, motion-safe only)
   =================================================================== */
if (!prefersReducedMotion && window.matchMedia('(hover:hover)').matches) {
  document.querySelectorAll('.contact-card').forEach((card) => {
    card.style.transformStyle = 'preserve-3d';
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(600px) rotateY(${px * 8}deg) rotateX(${-py * 8}deg) translateY(-6px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ===================================================================
   CHANNEL TILES — cursor-follow tilt (Instagram cards, YouTube screens, Facebook portal)
   =================================================================== */
function attachTilt(selector, { maxTilt = 10, liftScale = 1.04 } = {}) {
  if (prefersReducedMotion || !window.matchMedia('(hover:hover)').matches) return;
  document.querySelectorAll(selector).forEach((el) => {
    const baseZ = parseFloat(getComputedStyle(el).getPropertyValue('--z')) || 0;
    el.addEventListener('mouseenter', () => {
      el.style.transition = 'transform .12s ease-out';
    });
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const tiltX = (-py * maxTilt).toFixed(2);
      const tiltY = (px * maxTilt).toFixed(2);
      el.style.transform = `perspective(900px) translateZ(${baseZ + 24}px) scale(${liftScale}) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transition = '';
      el.style.transform = '';
    });
  });
}
attachTilt('.world-card', { maxTilt: 12, liftScale: 1.05 });
attachTilt('.yt-screen', { maxTilt: 10, liftScale: 1.03 });
attachTilt('.fb-portal', { maxTilt: 8, liftScale: 1.02 });
