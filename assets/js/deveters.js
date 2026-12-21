/* =========================================================
   DEVETERS — site interactions + 3D scene
   ========================================================= */

/* ---------- CONFIG ----------
   Forms post to /api/contact.php (PHP, included with the site): each lead is emailed
   to you, saved to your private inbox at /api/leads.php, and the customer gets a
   confirmation email. Without JavaScript the form posts straight to the same handler,
   which then answers with a plain HTML confirmation page. */
const DEVETERS = {
  endpoint: 'https://formsubmit.co/ajax/info@deveters.com',
  email: 'info@deveters.com',
  phone: '+1 (786) 963-5002'
};

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch = matchMedia('(hover: none)').matches;
document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

/* ---------- Loader (only first visit per session) ---------- */
(function loader(){
  const el = document.getElementById('loader');
  const finish = () => { el && el.classList.add('done'); document.body.classList.add('ready'); };
  let seen = false; try { seen = sessionStorage.getItem('hx-seen'); sessionStorage.setItem('hx-seen', 1); } catch(e){}
  if (!el || seen) { if (el) el.style.display = 'none'; requestAnimationFrame(finish); return; }
  const bar = document.getElementById('ldBar'), pct = document.getElementById('ldPct');
  let p = 0, loaded = document.readyState === 'complete';
  addEventListener('load', () => loaded = true);
  setTimeout(() => loaded = true, 3500);
  (function tick(){
    p += loaded ? (100 - p) * .2 + 1 : Math.random() * 7 * (1 - p / 100);
    p = Math.min(p, loaded ? 100 : 90);
    bar.style.width = p + '%'; pct.textContent = Math.round(p) + '%';
    if (p >= 100) setTimeout(finish, 200); else setTimeout(tick, 45);
  })();
})();

/* ---------- Split headline into animated characters ---------- */
document.querySelectorAll('.split').forEach(h => {
  let i = 0;
  h.querySelectorAll('.line').forEach(line => {
    const isHl = line.classList.contains('hl');
    const words = line.textContent.trim().split(/\s+/);
    line.textContent = ''; line.classList.remove('hl');
    words.forEach((w, wi) => {
      const ws = document.createElement('span'); ws.style.cssText = 'display:inline-block;white-space:nowrap';
      [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch' + (isHl ? ' hl' : ''); s.textContent = c; s.style.setProperty('--i', i++); ws.appendChild(s); });
      line.appendChild(ws); if (wi < words.length - 1) line.appendChild(document.createTextNode(' '));
    });
  });
});

/* ============================================================
   3D SCENE — extruded Deveters mark, orbit rings, network, grid
   ============================================================ */
const scrollState = { p: 0, v: 0, last: 0 };
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

function scene3D(){
  const canvas = document.getElementById('webgl');
  if (!canvas || !window.THREE) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  const DPR = Math.min(devicePixelRatio || 1, isTouch ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07090d);
  scene.fog = new THREE.FogExp2(0x07090d, .03);
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 200);
  camera.position.set(0, 0, 10);

  const COL = { red: new THREE.Color(0x0fa871), orange: new THREE.Color(0x1cd894), taupe: new THREE.Color(0x9aa7c4), cream: new THREE.Color(0xf4f4fa) };

  const sprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  scene.add(new THREE.AmbientLight(0xffffff, .22));
  const key = new THREE.PointLight(0x3ee6a6, 1.3, 30); key.position.set(4, 4, 6); scene.add(key);
  const rim = new THREE.PointLight(0xffffff, .7, 30); rim.position.set(-5, -2, 4); scene.add(rim);
  const back = new THREE.PointLight(0x0fa871, 1.2, 20); back.position.set(0, 0, -4); scene.add(back);

  const world = new THREE.Group(); scene.add(world);
  const core = new THREE.Group(); world.add(core);

  /* --- The Deveters mark, extruded --- */
  const mark = new THREE.Group(); core.add(mark);
  const s = .75, w = .42, gap = .08, off = -.2;
  const para = (bl, br, tr, tl) => { const sh = new THREE.Shape(); sh.moveTo(...bl); sh.lineTo(...br); sh.lineTo(...tr); sh.lineTo(...tl); sh.lineTo(...bl); return sh; };
  /* Deveters "D" mark with chevron cut-out + accent tick */
  const D = new THREE.Shape();
  D.moveTo(-1.1,-1.15); D.lineTo(0,-1.15); D.absarc(0,0,1.15,-Math.PI/2,Math.PI/2,false); D.lineTo(-1.1,1.15); D.lineTo(-1.1,-1.15);
  const hole = new THREE.Path(); hole.moveTo(-.45,-.5); hole.lineTo(.35,0); hole.lineTo(-.45,.5); hole.lineTo(-.45,.2); hole.lineTo(-.05,0); hole.lineTo(-.45,-.2); hole.lineTo(-.45,-.5);
  D.holes.push(hole);
  const tick = new THREE.Shape(); tick.moveTo(.75,1.75); tick.lineTo(.35,1.45); tick.lineTo(.75,1.15); tick.lineTo(.9,1.25); tick.lineTo(.62,1.45); tick.lineTo(.9,1.65); tick.lineTo(.75,1.75);
  const shapes = [ { sh: D, col: COL.orange, em: .25 }, { sh: tick, col: new THREE.Color(0x5ff0b8), em: .35 } ];
  const extrude = { depth: .34, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 3, curveSegments: 32 };
  const stripeMeshes = [];
  shapes.forEach(({ sh, col, em }, i) => {
    const geo = new THREE.ExtrudeGeometry(sh, extrude); geo.translate(0, 0, -.17);
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: em, metalness: .35, roughness: .42 });
    const m = new THREE.Mesh(geo, mat); mark.add(m); stripeMeshes.push(m);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30),
      new THREE.LineBasicMaterial({ color: i === 0 ? 0xffffff : 0x9ff7d4, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.add(edges);
  });
  mark.scale.setScalar(1.15);

  // glow halo behind the mark
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprite, color: 0x1cd894, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(5.5, 5.5, 1); halo.position.z = -1.6; core.add(halo);

  // hexagonal frame ("hash" cell) around the mark
  const hex = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(2.25, 2.25, .02, 6, 1, true)),
    new THREE.LineBasicMaterial({ color: 0x1cd894, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
  hex.rotation.x = Math.PI / 2; core.add(hex);

  /* --- Orbit rings carrying data packets --- */
  const rings = [];
  [[2.7, .4, 0, 0x0fa871], [3.15, 1.2, .5, 0x1cd894], [3.6, -.7, 1.1, 0x9aa7c4]].forEach(([r, rx, ry, col], idx) => {
    const g = new THREE.Group(); g.rotation.set(rx, ry, 0);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(r, .008, 8, 240),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })));
    const packets = [];
    for (let k = 0; k < 3; k++) {
      const pk = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprite, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.scale.set(.55, .55, 1); pk.add(glow);
      pk.userData = { a: k / 3 * Math.PI * 2, r, s: .35 + idx * .12 };
      g.add(pk); packets.push(pk);
    }
    core.add(g); rings.push({ g, packets, speed: (idx % 2 ? -1 : 1) * (.08 + idx * .03) });
  });

  /* --- Network sphere: connected leads / CRM graph --- */
  const net = new THREE.Group(); world.add(net);
  const N = isTouch ? 110 : 170, pts = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - i / (N - 1) * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963, R = 5 + (Math.random() - .5) * 1.3;
    pts.push(new THREE.Vector3(Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R));
  }
  const np = new Float32Array(N * 3); pts.forEach((p, i) => p.toArray(np, i * 3));
  const nGeo = new THREE.BufferGeometry(); nGeo.setAttribute('position', new THREE.BufferAttribute(np, 3));
  const nodeMat = new THREE.PointsMaterial({ size: .14, map: sprite, color: 0x9ff7d4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  net.add(new THREE.Points(nGeo, nodeMat));
  const lp = [], lc = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (pts[i].distanceTo(pts[j]) < 1.4) {
    lp.push(...pts[i].toArray(), ...pts[j].toArray());
    const c1 = COL.orange.clone().lerp(COL.taupe, (pts[i].y + 5) / 10), c2 = COL.red.clone().lerp(COL.orange, (pts[j].y + 5) / 10);
    lc.push(c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
  }
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lGeo.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false });
  net.add(new THREE.LineSegments(lGeo, lineMat));

  /* --- Starfield --- */
  const S = isTouch ? 1400 : 2800, sp = new Float32Array(S * 3), sc = new Float32Array(S * 3);
  const palette = [COL.orange, COL.taupe, COL.cream, COL.cream, COL.red];
  for (let i = 0; i < S; i++) {
    const r = 15 + Math.random() * 50, t = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    sp[i*3] = r * Math.sin(ph) * Math.cos(t); sp[i*3+1] = r * Math.sin(ph) * Math.sin(t); sp[i*3+2] = r * Math.cos(ph);
    const c = palette[i % palette.length]; sc[i*3] = c.r; sc[i*3+1] = c.g; sc[i*3+2] = c.b;
  }
  const stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); stGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(stGeo, new THREE.PointsMaterial({ size: .15, map: sprite, vertexColors: true, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(stars);

  /* --- Holographic grid floor --- */
  const gridMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, extensions: { derivatives: true },
    uniforms: { uTime: { value: 0 }, uA: { value: COL.red }, uB: { value: COL.orange } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; varying vec2 vUv;
      void main(){ vec2 g = vUv * 60.0; g.y += uTime * .6;
        vec2 a = abs(fract(g) - .5) / fwidth(g); float line = 1.0 - min(min(a.x, a.y), 1.0);
        float fade = 1.0 - smoothstep(.05, .5, length(vUv - .5));
        gl_FragColor = vec4(mix(uA, uB, vUv.x) * line * fade * .5, 1.0); }`
  });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), gridMat);
  grid.rotation.x = -Math.PI / 2; grid.position.y = -4.4; scene.add(grid);

  /* --- Bloom --- */
  let composer = null;
  if (THREE.EffectComposer && THREE.UnrealBloomPass) {
    try {
      composer = new THREE.EffectComposer(renderer); composer.setPixelRatio(DPR);
      composer.addPass(new THREE.RenderPass(scene, camera));
      composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .62, .5, .55));
    } catch (e) { composer = null; }
  }

  /* --- Scroll choreography anchored to real sections --- */
  let keys = [];
  function buildKeys(){
    const max = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
    const secs = [...document.querySelectorAll('main > section, main > .marquee')].filter(s => s.tagName === 'SECTION');
    keys = secs.map((sec, i) => {
      const top = sec.getBoundingClientRect().top + scrollY;
      let x = i === 0 ? 2.8 : 4.1, y = i === 0 ? 0 : .5, sc = i === 0 ? 1 : .62, z = i === 0 ? 0 : -2.5;
      if (sec.dataset.core === 'center') { x = 0; y = 2.6; sc = .55; z = -7; }
      if (sec.dataset.core === 'left') x = -4.1;
      return [Math.min(Math.max(top / max, 0), 1), x, y, sc, z];
    }).sort((a, b) => a[0] - b[0]);
    if (keys.length) keys[0][0] = 0; else keys = [[0, 2.8, 0, 1, 0]];
  }
  buildKeys(); addEventListener('load', buildKeys); setTimeout(buildKeys, 1500);
  const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
  function keyAt(p){
    for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i+1];
      if (p >= a[0] && p <= b[0]) { const t = b[0] > a[0] ? ease((p - a[0]) / (b[0] - a[0])) : 1;
        return [a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t, a[3] + (b[3]-a[3])*t, a[4] + (b[4]-a[4])*t]; } }
    return keys[keys.length-1].slice(1);
  }

  let spin = 0;
  addEventListener('pointerdown', e => { if (!e.target.closest('a,button,input,select,textarea,summary,label,iframe')) spin = Math.PI * 2; });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight); if (composer) composer.setSize(innerWidth, innerHeight); buildKeys();
  });

  const clock = new THREE.Clock(), cur = { x: 2.8, y: 0, s: 1, z: 0 }, speed = reduceMotion ? .25 : 1;
  let visible = true; document.addEventListener('visibilitychange', () => visible = !document.hidden);
  // the core shows through dark sections and hides behind light ones (owner, 29 Nov 2026)
  let onLight = false;
  setInterval(() => { const el = document.elementFromPoint(innerWidth * .75, innerHeight * .5); const s = el && el.closest('main > section');
    onLight = !!(s && s.classList.contains('t-light')); }, 250);

  (function frame(){
    requestAnimationFrame(frame);
    if (!visible || onLight) return;   // keeps running over dark sections; light sections hide the canvas anyway
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime * speed, narrow = innerWidth < 920;
    mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
    scrollState.v *= .92;

    const [kx, ky, ks, kz] = keyAt(scrollState.p);
    const tx = narrow ? kx * .12 : kx, ty = narrow ? ky * .3 + 3.6 : ky, ts = narrow ? ks * .55 : ks;
    cur.x += (tx - cur.x) * .06; cur.y += (ty - cur.y) * .06; cur.s += (ts - cur.s) * .06; cur.z += ((narrow ? kz - 4 : kz) - cur.z) * .06;
    core.position.set(cur.x, cur.y + Math.sin(t * .8) * .12, cur.z); core.scale.setScalar(cur.s);

    const sd = spin * .06; spin -= sd;
    mark.rotation.y = Math.sin(t * .5) * .45 + mouse.x * .5 + (Math.PI * 2 - spin) % (Math.PI * 2) * (spin > .01 ? 1 : 0);
    mark.rotation.x = Math.sin(t * .37) * .15 - mouse.y * .3;
    stripeMeshes.forEach((m, i) => { m.position.z = Math.sin(t * 1.4 + i * .8) * .12; });
    halo.material.opacity = .18 + Math.sin(t * 1.6) * .05;
    hex.rotation.y = t * .15;

    rings.forEach(r => {
      r.g.rotation.z += r.speed * dt * speed;
      r.packets.forEach(pk => {
        pk.userData.a += pk.userData.s * dt * speed * (1 + Math.abs(scrollState.v) * 4);
        pk.position.set(Math.cos(pk.userData.a) * pk.userData.r, Math.sin(pk.userData.a) * pk.userData.r, 0);
      });
    });
    net.rotation.y += (.04 + Math.abs(scrollState.v) * 2) * dt * speed;
    net.rotation.x = Math.sin(t * .1) * .15;
    lineMat.opacity = .16 + Math.sin(t * 1.5) * .05 + Math.min(Math.abs(scrollState.v) * 3, .3);
    stars.rotation.y = t * .01; stars.rotation.x = scrollState.p * .6;
    gridMat.uniforms.uTime.value = t + scrollState.p * 20;

    world.rotation.y += (mouse.x * .25 - world.rotation.y) * .05;
    world.rotation.x += (mouse.y * .12 - world.rotation.x) * .05;
    camera.position.x = mouse.x * .4;
    camera.position.y = -mouse.y * .3 - scrollState.p * .8;
    camera.position.z = 10 + Math.sin(scrollState.p * Math.PI) * 1.5;
    camera.lookAt(0, -scrollState.p * .5, 0);
    composer ? composer.render() : renderer.render(scene, camera);
  })();
}

/* ---------- Scroll + pointer ---------- */
const header = document.querySelector('.site-header');
function onScroll(){
  const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0;
  scrollState.v += (p - scrollState.last) * 2; scrollState.last = p; scrollState.p = p;
  header && header.classList.toggle('scrolled', scrollY > 30);
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();
addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

/* ---------- Menus ---------- */
document.querySelectorAll('.menu .has-mega').forEach(li => {
  const btn = li.querySelector('button');
  const set = o => { li.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); };
  btn.addEventListener('click', e => { e.stopPropagation(); const o = isTouch ? !li.classList.contains('open') : true; document.querySelectorAll('.menu .open').forEach(x => x !== li && x.classList.remove('open')); set(o); });
  if (!isTouch) { let to; li.addEventListener('pointerenter', () => { clearTimeout(to); set(true); }); li.addEventListener('pointerleave', () => { to = setTimeout(() => set(false), 180); }); }
});
document.addEventListener('click', () => document.querySelectorAll('.menu .open').forEach(x => x.classList.remove('open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.querySelectorAll('.menu .open').forEach(x => x.classList.remove('open')); header && header.classList.remove('open'); closeLightbox(); } });
const burger = document.querySelector('.burger');
burger && burger.addEventListener('click', () => { const o = header.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });

/* ---------- Cursor, magnetic buttons, tilt ---------- */
if (!isTouch && !reduceMotion) {
  const c = document.querySelector('.cursor'), d = document.querySelector('.cursor-dot');
  let cx = innerWidth / 2, cy = innerHeight / 2, x = cx, y = cy;
  addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; d.style.transform = `translate(${cx}px,${cy}px)`; });
  (function loop(){ x += (cx - x) * .18; y += (cy - y) * .18; c.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(loop); })();
  document.querySelectorAll('a,button,.card,summary').forEach(el => {
    el.addEventListener('pointerenter', () => c.classList.add('hover'));
    el.addEventListener('pointerleave', () => c.classList.remove('hover'));
  });
  document.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width/2) * .2}px,${(e.clientY - r.top - r.height/2) * .3}px)`; });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });
  document.querySelectorAll('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', px * 100 + '%'); card.style.setProperty('--my', py * 100 + '%');
      card.style.transform = `perspective(900px) rotateY(${(px - .5) * 10}deg) rotateX(${(.5 - py) * 10}deg)`;
    });
    card.addEventListener('pointerleave', () => card.style.transform = '');
  });
}

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0, rootMargin: '0px 0px -40px 0px' });   // threshold 0: very tall articles (over 10 screens) must still reveal
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* ---------- Animated journey flow ---------- */
document.querySelectorAll('.flow').forEach(flow => {
  const nodes = flow.querySelectorAll('.node'); let i = 0;
  if (nodes.length) setInterval(() => { nodes.forEach((n, k) => n.classList.toggle('lit', k === i)); i = (i + 1) % nodes.length; }, 1100);
});
document.querySelectorAll('.hud-steps').forEach(h => {
  const s = h.querySelectorAll('i'); let i = 0;
  setInterval(() => { s.forEach((x, k) => x.classList.toggle('on', k <= i)); i = (i + 1) % (s.length + 1); }, 900);
});

/* ---------- Lightbox ---------- */
const lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Image preview');
lb.innerHTML = '<img alt="">'; document.body.appendChild(lb);
function closeLightbox(){ lb.classList.remove('open'); }
lb.addEventListener('click', closeLightbox);
document.querySelectorAll('.shot button').forEach(b => b.addEventListener('click', () => {
  const img = b.querySelector('img'); lb.querySelector('img').src = img.currentSrc || img.src; lb.querySelector('img').alt = img.alt; lb.classList.add('open');
}));

/* ---------- Work filters ---------- */
document.querySelectorAll('.filters').forEach(f => {
  const items = document.querySelectorAll(f.dataset.target + ' [data-cat]');
  f.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    f.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    items.forEach(it => it.style.display = (b.dataset.f === 'all' || it.dataset.cat.includes(b.dataset.f)) ? '' : 'none');
  }));
});

/* ---------- Meta Pixel 1181814473894996 (Deveters website) ----------
   Events: PageView (every page) · ViewContent (service/landing pages) · Lead (form saved by the server)
           Schedule (Calendly booking confirmed) · Contact (phone / WhatsApp / email click) · BookingStart (custom).
   Every event carries an eventID so a later Conversions API (server) feed can be de-duplicated by Meta.
   Consent: visitors on a European time zone (EU/EEA/UK GDPR) get a banner and the pixel only loads after "Accept".
   Speed: the pixel script loads on the first scroll/tap/key, or 5 s after load; events made earlier are queued and sent then. */
window.HXMeta = (function () {
  var ID = '1181814473894996', KEY = 'hx_consent', loaded = false, queue = [];
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var needsConsent = /^Europe\//.test(tz) || /^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)$/.test(tz);
  var consent = null; try { consent = localStorage.getItem(KEY); } catch (e) {}
  var allowed = function () { return !needsConsent || consent === 'granted'; };
  var eid = function (n) { return n + '.' + Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 8); };

  function stub() {   // Meta's standard queue stub; the real library is fetched by boot()
    if (window.fbq) return;
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
  }
  function boot() {
    if (loaded || !allowed()) return; loaded = true;
    stub(); fbq('init', ID); fbq('track', 'PageView', {}, {eventID: eid('pv')});
    var path = location.pathname;
    if (document.querySelector('.tiers, #offer, .hero-landing')) {
      var cat = (path.match(/roofing|hvac|plumbing|social|seo|crm|ghl|gohighlevel|lead|fire|paid|white-label/) || ['service'])[0];
      fbq('track', 'ViewContent', {content_name: document.title.split('|')[0].trim(), content_category: cat, content_type: 'service'}, {eventID: eid('vc')});
    }
    queue.forEach(function (a) { fbq.apply(null, a); }); queue = [];
    var go = function () { if (document.getElementById('fb-js')) return; var t = document.createElement('script'); t.id = 'fb-js'; t.async = true;
      t.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(t); };
    var later = function () { setTimeout(go, 5000); };   // 5 s after load (or first interaction, below): keeps the pixel off the busy start-up window
    if (document.readyState === 'complete') later(); else addEventListener('load', later);
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(function (e) { addEventListener(e, go, {once: true, passive: true}); });
  }
  function send(type, name, params) {
    var args = [type, name, params || {}, {eventID: eid(name.toLowerCase())}];
    if (loaded) fbq.apply(null, args); else if (allowed()) { queue.push(args); boot(); }
  }
  function banner() {
    if (!needsConsent || consent) return;
    var b = document.createElement('div'); b.className = 'consent-bar'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookie consent');
    b.innerHTML = '<p>We use cookies (Google Analytics, Google Ads and the Meta Pixel) to measure our ads and improve this site. <a href="/privacy-policy/">Privacy policy</a></p>' +
                  '<div><button type="button" class="btn btn-ghost" data-c="denied">Decline</button><button type="button" class="btn btn-primary" data-c="granted">Accept</button></div>';
    b.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-c'); if (!v) return;
      consent = v; try { localStorage.setItem(KEY, v); } catch (err) {}
      b.remove();
      if (typeof window.gtag === 'function') window.gtag('consent', 'update', {ad_storage: v, analytics_storage: v, ad_user_data: v, ad_personalization: v});   // Consent Mode v2
      if (v === 'granted') boot();
    });
    document.body.appendChild(b);
  }
  if (allowed()) boot(); else if (document.body) banner(); else addEventListener('DOMContentLoaded', banner);
  return {
    needsConsent: needsConsent,
    pending: function () { return needsConsent && !consent; },
    lead: function (d) {   // advanced matching: Meta's library normalises and SHA-256 hashes these fields in the browser
      if (!allowed()) return;
      var name = (d.name || '').trim().split(/\s+/), um = {};
      if (d.email) um.em = d.email.trim().toLowerCase();
      if (d.phone) um.ph = d.phone.replace(/[^\d]/g, '');
      if (name[0]) um.fn = name[0].toLowerCase(); if (name.length > 1) um.ln = name[name.length - 1].toLowerCase();
      if (loaded) fbq('init', ID, um); else queue.push(['init', ID, um]);
      send('track', 'Lead', {content_name: document.title.split('|')[0].trim(), content_category: (d.service || 'website form')});
    },
    fromEvent: function (name, extra) {   // mirrors the GTM/GA4 conversion events
      if (name === 'click_to_call') send('track', 'Contact', {contact_method: 'phone', link_location: extra && extra.link_location});
      else if (name === 'click_whatsapp') send('track', 'Contact', {contact_method: 'whatsapp', link_location: extra && extra.link_location});
      else if (name === 'click_email') send('track', 'Contact', {contact_method: 'email', link_location: extra && extra.link_location});
      else if (name === 'booking_start') send('trackCustom', 'BookingStart', {source: extra && extra.source});
      else if (name === 'ha_calendly_booking_confirmed') send('track', 'Schedule', {content_name: 'Free 25-minute review'});
    }
  };
})();

/* ---------- Lead source: how the visitor found the site (first and latest visit) ----------
   Kept in this browser only (localStorage) and sent with an enquiry, so each lead email
   shows where it came from even when GA4 reports "(direct) / (none)". */
const HXSource = (function(){
  const KEY = 'hx-src', q = new URLSearchParams(location.search), p = k => (q.get(k) || '').slice(0, 80);
  let ref = ''; try { const u = new URL(document.referrer); if (u.hostname !== location.hostname) ref = u.hostname.replace(/^(www|m|l|lm)\./, ''); } catch(e){}
  let src = '', med = '';
  if (p('utm_source')) { src = p('utm_source'); med = p('utm_medium') || '(not set)'; }
  else if (q.get('gclid') || q.get('gbraid') || q.get('wbraid')) { src = 'google'; med = 'cpc'; }
  else if (q.get('msclkid')) { src = 'bing'; med = 'cpc'; }
  else if (ref) {
    if (/(^|\.)(google|bing|yahoo|duckduckgo|ecosia|brave|yandex|baidu)\./.test(ref)) { src = ref.match(/(google|bing|yahoo|duckduckgo|ecosia|brave|yandex|baidu)/)[1]; med = 'organic'; }
    else if (/facebook|instagram|linkedin|lnkd\.in|t\.co$|twitter|x\.com|tiktok|youtube|pinterest|reddit/.test(ref)) { src = ref; med = 'social'; }
    else if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(ref)) { src = ref; med = 'ai assistant'; }
    else { src = ref; med = 'referral'; }
  } else if (q.get('fbclid')) { src = 'facebook'; med = 'social'; }
  const now = { s: src || '(direct)', m: med || '(none)', c: p('utm_campaign'), l: location.pathname.slice(0, 120), d: new Date().toISOString().slice(0, 10) };
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){}
  if (!st.first) st.first = now;
  if (src || !st.last) st.last = now;          // a direct return visit keeps the last real source
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e){}
  const fmt = t => t ? `${t.s} / ${t.m}${t.c ? ' (campaign: ' + t.c + ')' : ''}, landed on ${t.l} on ${t.d}` : '';
  return { summary(){ const f = fmt(st.first), l = fmt(st.last); return (f === l ? 'First and latest visit: ' + f : 'First visit: ' + f + ' | Latest visit: ' + l).slice(0, 400); } };
})();

/* ---------- Phone number: required on every lead form, checked against the country's real format ----------
   The same rules run on the server (api/contact.php). The number is sent in one format, e.g. +17869635002. */
const HXPhone = (() => {
  const C = {
    US: { cc: '1', label: 'US/CA +1', ph: '(305) 214-7788' },
    AU: { cc: '61', label: 'AU +61', ph: '0412 586 931' },
    IE: { cc: '353', label: 'IE +353', ph: '085 216 7743' },
    GB: { cc: '44', label: 'UK +44', ph: '07911 483520' },
    PK: { cc: '92', label: 'PK +92', ph: '0301 4627815' },
    XX: { cc: '', label: 'Other +', ph: '+49 1512 7748392' }
  };
  const junk = d => /^(\d)\1+$/.test(d) || new Set(d).size < 3 || /01234567|12345678|23456789|98765432|87654321|76543210/.test(d);
  function check(country, raw) {
    raw = String(raw || '').trim();
    let d = raw.replace(/[^\d+]/g, '');
    if (!d.replace('+', '')) return { ok: false, error: 'Please add your phone number.' };
    let cc = (C[country] || C.XX).cc;
    if (d.startsWith('+') || d.startsWith('00')) {            // the visitor typed a full international number
      d = d.replace(/^\+|^00/, '');
      const hit = ['353', '61', '44', '92', '1'].find(k => d.startsWith(k));
      if (hit) { cc = hit; d = d.slice(hit.length); }
      else { if (d.length < 8 || d.length > 15 || junk(d)) return { ok: false, error: 'Please check the phone number, including the country code.' }; return { ok: true, e164: '+' + d }; }
    } else {
      d = d.replace(/\D/g, '');
      if (!cc) return { ok: false, error: 'Please start the number with + and the country code, e.g. +49 1512 7748392.' };
    }
    if (cc === '1') {
      if (d.length === 11 && d[0] === '1') d = d.slice(1);
      if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d) || /^[2-9]11/.test(d) || /^\d{3}[2-9]11/.test(d) || /^555/.test(d) || /^\d{3}55501\d\d$/.test(d))
        return { ok: false, error: 'Please enter a real 10-digit US or Canadian number, e.g. (305) 214-7788.' };
    } else {
      d = d.replace(/^0/, '');
      const rules = { '61': [/^4\d{8}$/, /^[2378]\d{8}$/], '353': [/^8[35679]\d{7}$/, /^1\d{7,8}$/, /^[2-9]\d{7,8}$/],
                      '44': [/^7\d{9}$/, /^[123]\d{8,9}$/], '92': [/^3\d{9}$/, /^[2-9]\d{8,9}$/] };
      const names = { '61': 'Australian', '353': 'Irish', '44': 'UK', '92': 'Pakistani' };
      if (!(rules[cc] || []).some(r => r.test(d))) return { ok: false, error: `Please enter a real ${names[cc] || ''} phone number.`.replace('  ', ' ') };
    }
    if (junk(d)) return { ok: false, error: 'That number does not look real. Please check it.' };
    return { ok: true, e164: '+' + cc + d };
  }
  function guess() {
    const fx = window.HX_FX && window.HX_FX.cc; if (fx && C[fx]) return fx;
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (/^Australia\//.test(tz)) return 'AU'; if (tz === 'Europe/Dublin') return 'IE'; if (tz === 'Europe/London') return 'GB';
    if (tz === 'Asia/Karachi') return 'PK'; if (/^America\//.test(tz)) return 'US'; return 'US';
  }
  function enhance(form) {
    let input = form.querySelector('[name="your-phone"]');
    if (!input) {                                             // forms without a phone field get one after the email field
      const email = form.querySelector('[name="your-email"]'), after = email && email.closest('.field');
      const f = document.createElement('div'); f.className = 'field';
      f.innerHTML = '<label for="' + (form.id || 'f') + '-phone">Phone</label><input type="tel" name="your-phone" autocomplete="tel">';
      input = f.querySelector('input'); input.id = (form.id || 'f') + '-phone';
      if (after) after.after(f); else form.prepend(f);
    }
    const field = input.closest('.field') || input.parentNode;
    const lab = field.querySelector('label'); if (lab && !/\*/.test(lab.textContent)) lab.innerHTML += ' <span class="req" aria-hidden="true">*</span>';
    input.required = true; input.setAttribute('inputmode', 'tel'); input.setAttribute('aria-required', 'true'); input.setAttribute('maxlength', '22');
    const wrap = document.createElement('div'); wrap.className = 'phone-row';
    const sel = document.createElement('select'); sel.name = 'phone-country'; sel.setAttribute('aria-label', 'Phone country code');
    sel.innerHTML = Object.keys(C).map(k => `<option value="${k}">${C[k].label}</option>`).join('');
    sel.value = guess(); input.placeholder = C[sel.value].ph;
    input.parentNode.insertBefore(wrap, input); wrap.append(sel, input);
    const err = document.createElement('small'); err.className = 'field-err'; err.id = input.id + '-err'; err.setAttribute('aria-live', 'polite');
    field.appendChild(err); input.setAttribute('aria-describedby', err.id);
    const show = r => { err.textContent = r.ok ? '' : r.error; input.setAttribute('aria-invalid', r.ok ? 'false' : 'true'); field.classList.toggle('has-err', !r.ok); };
    sel.addEventListener('change', () => { input.placeholder = C[sel.value].ph; if (input.value) show(check(sel.value, input.value)); });
    input.addEventListener('blur', e => { if (e.relatedTarget && e.relatedTarget.type === 'submit') return; if (input.value) show(check(sel.value, input.value)); });
    input.addEventListener('input', () => { if (field.classList.contains('has-err')) show(check(sel.value, input.value)); });
    return { validate() { const r = check(sel.value, input.value); show(r); if (!r.ok) input.focus(); return r; } };
  }
  return { check, enhance };
})();

/* ---------- Lead forms ---------- */
document.querySelectorAll('form.lead-form').forEach(form => {
  const ts = form.querySelector('[name="ts"]'); if (ts) ts.value = Date.now();
  const phone = HXPhone.enhance(form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = form.querySelector('.form-msg'), button = form.querySelector('button[type="submit"]');
    const fd = new FormData(form), data = Object.fromEntries(fd.entries());
    const bad = t => { msg.style.color = '#7af5c8'; msg.textContent = t; button.disabled = false; };
    if (!data['your-name'] || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data['your-email'] || '')) return bad('Please add your name and a valid email.');
    const ph = phone.validate();
    if (!ph.ok) return bad(ph.error);
    fd.set('your-phone', ph.e164); data['your-phone'] = ph.e164;
    if (!form.querySelector('[name="consent"]').checked) return bad('Please confirm we may use your information to respond.');
    fd.set('page', location.pathname);
    fd.set('lead_source', HXSource.summary());
    msg.style.color = ''; msg.textContent = 'Sending…'; button.disabled = true;
    const done = () => {
      msg.style.color = ''; msg.textContent = `Thanks, ${data['your-name'].split(' ')[0]}! We received your request and will reply within one business day.`;
      form.reset(); if (ts) ts.value = Date.now(); button.disabled = false;
      // Google Tag Manager listens for this event name: it fires the GA4 "generate_lead" tag and the
      // Google Ads lead conversion. Pushed once, only after the handler confirms the lead was saved.
      window.dataLayer = window.dataLayer || [];
      dataLayer.push({ event: 'ha_cf7_lead_confirmed', form_page: location.pathname });
      window.HXMeta && HXMeta.lead({ email: data['your-email'], phone: data['your-phone'] || data['phone'] || '', name: data['your-name'], service: data['service'] || data['your-service'] || '' });
    };
    // the site's own PHP handler (no third-party fallback: lead details never leave this server)
    try {
      const r = await fetch(DEVETERS.endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      const j = await r.json();
      if (j.ok || j.success === true || j.success === 'true') return done();
      return bad(j.error || 'Something went wrong. Please try again.');
    } catch (err) { /* network or server problem: fall through to the clear message below */ }
    bad(`Sorry, the form could not be sent. Please email ${DEVETERS.email} or call ${DEVETERS.phone || '+1 (786) 963-5002'}.`);
  });
});

/* ---------- Package tabs (pricing details) ---------- */
document.querySelectorAll('.package-tabs').forEach(box => {
  const tabs = box.querySelectorAll('[data-tab]'), panes = box.querySelectorAll('[data-pane]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    panes.forEach(p => p.classList.toggle('on', p.dataset.pane === t.dataset.tab));
  }));
});

/* ---------- Article table of contents: highlight the section in view ---------- */
(function(){
  const links = [...document.querySelectorAll('.toc a[href^="#"]')]; if (!links.length) return;
  const map = new Map(links.map(a => [decodeURIComponent(a.getAttribute('href').slice(1)), a]));
  const tio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { links.forEach(l => l.classList.remove('on')); const a = map.get(e.target.id); a && a.classList.add('on'); }
  }), { rootMargin: '-20% 0px -70% 0px' });
  map.forEach((a, id) => { const h = document.getElementById(id); h && tio.observe(h); });
})();

/* ---------------------------------------------------------------- conversion events
   Pushes to dataLayer only. Create the matching tags in GTM (Google Tag Manager) and mark
   the key events in GA4 — this file cannot do that part.
   Events: click_to_call · click_whatsapp · click_email · booking_start · ha_calendly_booking_confirmed
   (ha_cf7_lead_confirmed is pushed by the form handler above; GTM sends it to GA4 as generate_lead.)                                  */
(function () {
  var push = function (name, extra) {
    window.dataLayer = window.dataLayer || [];
    var d = { event: name, page_path: location.pathname };
    if (extra) for (var k in extra) d[k] = extra[k];
    dataLayer.push(d);
    window.HXMeta && HXMeta.fromEvent(name, extra);
  };

  // where in the page the link sat, so GTM can tell a header call from a footer one
  var where = function (el) {
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    if (el.closest('.hero')) return 'hero';
    return 'body';
  };

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0)            push('click_to_call',  { link_location: where(a), phone: href.slice(4) });
    else if (href.indexOf('mailto:') === 0)    push('click_email',    { link_location: where(a) });
    else if (/(^https?:)?\/\/(wa\.me|api\.whatsapp\.com)/.test(href)) push('click_whatsapp', { link_location: where(a) });
    else if (/calendly\.com/.test(href))       push('booking_start',  { link_location: where(a), source: 'link' });
  }, { passive: true });

  // Calendly runs in an iframe: only its own messages confirm a booking completed
  window.addEventListener('message', function (e) {
    var host;
    try { host = new URL(e.origin).hostname; } catch (err) { return; }
    if (!/(^|\.)calendly\.com$/.test(host)) return;
    var t = e.data && e.data.event;
    // Google Tag Manager maps this to GA4 "book_appointment" + the Google Ads booking conversion (one event per booking)
    if (t === 'calendly.event_scheduled')            push('ha_calendly_booking_confirmed', { source: 'calendly' });
    else if (t === 'calendly.date_and_time_selected') push('booking_start',   { source: 'calendly_widget' });
  });
})();

/* ---------- 3D hero: load Three.js only where the scene will actually run ----------
   Seven CDN files (~600 KB) used to load on all 88 pages regardless of device.
   Now they are fetched only on a pointer-capable screen >= 920px with motion allowed. */
(function boot3D(){
  var canvas = document.getElementById('webgl');
  if (!canvas) return;
  var wants = !reduceMotion && !isTouch && innerWidth >= 920;
  if (!wants) { canvas.remove(); return; }          // no canvas, no compositing cost
  var base = 'https://cdn.jsdelivr.net/npm/three@0.128.0/';
  var files = ['build/three.min.js',
               'examples/js/shaders/CopyShader.js',
               'examples/js/shaders/LuminosityHighPassShader.js',
               'examples/js/postprocessing/EffectComposer.js',
               'examples/js/postprocessing/RenderPass.js',
               'examples/js/postprocessing/ShaderPass.js',
               'examples/js/postprocessing/UnrealBloomPass.js'];
  var i = 0;
  (function next(){
    if (i >= files.length) { try { scene3D(); } catch (e) {} return; }
    var s = document.createElement('script');
    s.src = base + files[i++];
    s.onload = next;
    s.onerror = function(){};                       // CDN blocked: leave the canvas, as before
    document.head.appendChild(s);
  })();
})();

/* ---------- pause looping text gradients while they are off-screen ---------- */
(function pauseOffscreen(){
  if (!('IntersectionObserver' in window)) return;
  var els = document.querySelectorAll('.hl');
  if (!els.length) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('is-offscreen', !e.isIntersecting); });
  }, { rootMargin: '120px 0px' });
  els.forEach(function (el) { io.observe(el); });
})();

/* Social media budget calculator (#smm-calc). Figures: Buffer Essentials $5/channel/month billed yearly;
   WebFX spend bands by company size; Deveters Nova Social tiers. */
(function () {
  var root = document.getElementById('smm-calc'); if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var TIERS = [
    {n: 'Nova Social Foundation', p: 327, posts: 8, vid: 0, d: '8 feed posts, 4 story frames, 2 SEO blog posts and Google Business Profile optimisation.'},
    {n: 'Nova Social Growth', p: 518, posts: 12, vid: 2, d: '12 feed posts, 2 reels, 4 SEO blog posts and Google Business Profile posts.'},
    {n: 'Nova Social Scale', p: 783, posts: 16, vid: 4, d: '16 feed posts, 4 reels, 4 SEO blog posts with on-page optimisation and Google Business Profile management.'},
    {n: 'Nova Social Elite', p: 1108, posts: 20, vid: 8, d: '20 feed posts, 8 reels, 6 SEO blog posts and full Google Business Profile work.'}
  ];
  var BANDS = {s: '$100 – $1,000 / month', m: '$1,001 – $5,000 / month', l: '$5,000 – $10,000+ / month'};
  function run() {
    var ch = +$('smm-ch').value, posts = +$('smm-posts').value, vid = +$('smm-video').value;
    var fx0 = window.HX_FX, L0 = fx0 && fx0.fixed && fx0.mkt ? fx0 : null;
    $('smm-diy').textContent = fx0 ? '≈ ' + fx0.sym + (Math.round(5 * ch * fx0.rate / fx0.round) * fx0.round).toLocaleString('en-US') + ' / month' : '$' + (5 * ch) + ' / month';
    $('smm-diy-n').textContent = 'Buffer Essentials for ' + ch + ' channel' + (ch > 1 ? 's' : '') + ', billed yearly ($' + (60 * ch) + ' a year). You still create every post.';
    $('smm-mkt').textContent = L0 ? L0.mkt : BANDS[$('smm-size').value];
    var srcEl = $('smm-mkt').nextElementSibling; if (srcEl) srcEl.textContent = L0 ? L0.src : 'WebFX survey of 620 marketers';
    var t = TIERS.filter(function (x) { return x.posts >= posts && x.vid >= vid; })[0];
    var fx = window.HX_FX, money = function (usd) { return fx ? fx.fmt(usd) : '$' + usd.toLocaleString('en-US'); };
    if (t) { $('smm-pkg').textContent = t.n + ' · ' + money(t.p) + ' / month'; $('smm-pkg-n').textContent = t.d; }
    else { $('smm-pkg').textContent = 'Custom scope'; $('smm-pkg-n').textContent = 'More than our largest published package covers. Ask for a scoped quote.'; }
  }
  ['smm-ch', 'smm-posts', 'smm-video', 'smm-size'].forEach(function (id) { $(id).addEventListener('change', run); });
  document.addEventListener('hx:fx', run);
  run();
})();

/* Market hint: visitors whose browser time zone is in Australia or Ireland see a small, dismissible link to
   that market's page. No redirect, no IP lookup, page content unchanged (crawlers see the same HTML). */
(function () {
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return; }
  var m = /^Australia\//.test(tz) ? {k: 'au', href: '/australia/', t: 'Visiting from Australia?', l: 'See how we work with Australian businesses'}
        : tz === 'Europe/Dublin' ? {k: 'ie', href: '/ireland/', t: 'Visiting from Ireland?', l: 'See how we work with Irish businesses'} : null;
  if (!m) return;
  var path = location.pathname;
  if (path.indexOf('/' + (m.k === 'au' ? 'australia' : 'ireland')) === 0 || /^\/(contact|privacy-policy|terms-and-conditions)\//.test(path)) return;
  try { if (localStorage.getItem('ha_market_hint') === m.k) return; } catch (e) {}
  if (window.HXMeta && HXMeta.pending()) return;   // do not stack it on top of the consent banner
  var bar = document.createElement('div');
  bar.className = 'market-hint'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Market suggestion');
  bar.innerHTML = '<span>' + m.t + '</span> <a href="' + m.href + '">' + m.l + ' →</a><button type="button" aria-label="Dismiss">×</button>';
  function close() { bar.classList.remove('on'); try { localStorage.setItem('ha_market_hint', m.k); } catch (e) {} setTimeout(function () { bar.remove(); }, 400); }
  bar.querySelector('button').addEventListener('click', close);
  bar.querySelector('a').addEventListener('click', function () {
    try { localStorage.setItem('ha_market_hint', m.k); } catch (e) {}
    (window.dataLayer = window.dataLayer || []).push({event: 'market_hint_click', market: m.k});
  });
  setTimeout(function () { document.body.appendChild(bar); requestAnimationFrame(function () { bar.classList.add('on'); }); }, 2500);
})();

/* Local-currency prices: /api/geo.php returns the visitor's own market (currency and prices); nothing else is published here. */
(function () {
  if (!document.querySelector('[data-usd]') && !document.getElementById('smm-calc')) return;
  var q = location.search.match(/[?&]hx_cc=([A-Za-z]{2})/), t = location.search.match(/[?&]hx_t=([\w-]+)/);
  var url = '/api/geo.php' + (q && t ? '?cc=' + q[1].toUpperCase() + '&t=' + t[1] : '');
  function apply(fx) {
    if (!fx || fx.cur === 'USD' || !(fx.fixed || fx.rate > 0)) return;
    var P = fx.p || {};
    fx.val = function (usd, svc) {            // svc: individual-service price, converted with the market factor
      if (fx.fixed && !svc && P[usd]) return P[usd];
      if (fx.fixed) return Math.round(usd * fx.k / fx.r) * fx.r;
      return Math.round(usd * fx.rate / fx.round) * fx.round;
    };
    fx.fmt = function (usd, svc) { return fx.sym + fx.val(usd, svc).toLocaleString('en-US'); };
    window.HX_FX = fx;
    document.querySelectorAll('[data-usd]').forEach(function (el) {
      var usd = +el.getAttribute('data-usd'); if (!usd || el.getAttribute('data-hx')) return;
      el.setAttribute('data-hx', fx.cur);
      var save = el.getAttribute('data-save');   // "worthUSD|packageUSD": saving = local worth - local package price
      if (save) { var w = save.split('|'); el.textContent = fx.sym + Math.max(0, fx.val(+w[0], true) - fx.val(+w[1])).toLocaleString('en-US'); return; }
      el.textContent = fx.fmt(usd, el.classList.contains('hx-svc'));
      if (el.closest('.tier-price')) { el.classList.add('hx-local'); if (el.textContent.length > 8) el.classList.add('hx-long'); }
    });
    document.querySelectorAll('.hx-billed').forEach(function (n) { n.textContent = fx.note || ('Billed in ' + fx.cur + '.'); });
    document.dispatchEvent(new Event('hx:fx'));
  }
  var key = 'hx_fx:' + url, cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
  if (cached) return apply(cached);
  fetch(url, {credentials: 'same-origin', cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : null; }).then(function (fx) {
    if (!fx) return; try { sessionStorage.setItem(key, JSON.stringify(fx)); } catch (e) {}
    apply(fx);
  }).catch(function () {});
})();

/* Calendly: load the booking widget only when a calendar is near the screen, after the page has loaded (speed). */
(function () {
  var w = document.querySelectorAll('.calendly-inline-widget'); if (!w.length) return;
  function go() { if (document.getElementById('cal-js')) return; var s = document.createElement('script'); s.id = 'cal-js'; s.async = true;
    s.src = 'https://assets.calendly.com/assets/external/widget.js'; document.head.appendChild(s); }
  function when() { if (document.readyState === 'complete') setTimeout(go, 150); else addEventListener('load', function () { setTimeout(go, 150); }); }
  if (!('IntersectionObserver' in window)) return when();
  var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); when(); } }, {rootMargin: '600px 0px'});
  w.forEach(function (x) { io.observe(x); });
})();

/* ---------- C+ blog layout: reading progress, active section pill, mobile booking bar ---------- */
(function(){
  if (!document.body.hasAttribute('data-post')) return;
  const bar = document.querySelector('.pc-prog'), mbar = document.querySelector('.pc-mbar');
  const pills = [...document.querySelectorAll('.pc-pill a')];
  const secs = pills.map(a => document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))).filter(Boolean);
  let ticking = false;
  const update = () => {
    ticking = false;
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? h.scrollTop / max * 100 : 0) + '%';
    if (mbar) mbar.classList.toggle('show', h.scrollTop > 500);
    let k = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 170) k = i; });
    pills.forEach((p, i) => p.classList.toggle('on', i === k));
    const on = pills[k]; if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) on.parentElement.scrollLeft = on.offsetLeft - 40;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

/* ---------- Pricing ladder: "See all plans" on mobile ---------- */
document.querySelectorAll('.lad-all').forEach(function (b) {
  b.addEventListener('click', function () { var g = b.previousElementSibling; if (!g) return; g.classList.add('show-all'); b.setAttribute('aria-expanded', 'true'); b.style.display = 'none'; });
});

/* Phone pages: fold long secondary sections behind "Show more" (audit Part 7.5). Desktop is unchanged. */
(function () {
  if (!window.matchMedia || !matchMedia('(max-width:760px)').matches) return;
  var secs = [].slice.call(document.querySelectorAll('section[data-fold]'));
  function open(s) { if (!s.classList.contains('folded')) return; s.classList.remove('folded'); var f = s.querySelector('.fold-fade'); if (f) f.remove(); var b = s.querySelector('.fold-btn'); if (b) { b.setAttribute('aria-expanded', 'true'); b.remove(); } }
  function init() {
    secs.forEach(function (s, i) {
      if (s.offsetHeight < 560) return;
      var w = s.querySelector('.wrap') || s;
      if (!w.id) w.id = 'fold-' + i;
      s.classList.add('folded');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'fold-btn';
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', w.id); b.textContent = 'Show more';
      b.addEventListener('click', function () { open(s); });
      var f = document.createElement('div'); f.className = 'fold-fade'; f.setAttribute('aria-hidden', 'true');
      var bg = getComputedStyle(s).backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') bg = '#0b0e13';
      f.style.background = 'linear-gradient(to bottom, rgba(0,0,0,0), ' + bg + ' 75%)';
      s.appendChild(f); s.appendChild(b);
    });
    function reveal(id) { var t = id && document.getElementById(id); if (!t) return; var s = t.closest('section.folded'); if (s) { open(s); setTimeout(function () { t.scrollIntoView(); }, 30); } }
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) reveal(a.getAttribute('href').slice(1)); });
    if (location.hash) reveal(location.hash.slice(1));
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();

/* Phone footer: link columns become accordions (links stay in the HTML). */
(function () {
  if (!window.matchMedia || !matchMedia('(max-width:760px)').matches) return;
  function init() {
    [].slice.call(document.querySelectorAll('.site-footer .foot > div:not(:first-child), .site-footer .foot-more > div')).forEach(function (col, i) {
      var h = col.querySelector('h3'); if (!h || !col.querySelector('a')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'fx-toggle'; b.textContent = h.textContent;
      b.setAttribute('aria-expanded', 'false'); col.id = col.id || 'fx-col-' + i; b.setAttribute('aria-controls', col.id);
      h.textContent = ''; h.appendChild(b); col.classList.add('fx-col');
      b.addEventListener('click', function () { var o = col.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();

/* Phone FAQ: first 5 questions, the rest behind "Show all questions" (all stay in the HTML and in FAQ schema). */
(function () {
  if (!window.matchMedia || !matchMedia('(max-width:760px)').matches) return;
  function init() {
    [].slice.call(document.querySelectorAll('.faq')).forEach(function (f) {
      var items = [].slice.call(f.querySelectorAll(':scope > details'));
      if (items.length <= 6) return;
      items.slice(5).forEach(function (d) { d.classList.add('faq-more'); });
      f.classList.add('faq-short');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost faq-all';
      b.textContent = 'Show all ' + items.length + ' questions'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function () { f.classList.remove('faq-short'); b.remove(); });
      f.appendChild(b);
    });
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', init); else init();
})();

;(function(){function pos(){document.querySelectorAll('.mega.xl').forEach(function(m){var li=m.parentElement,r=li.getBoundingClientRect(),w=Math.min(1280,innerWidth*.97);m.style.width=w+'px';m.style.left=((innerWidth-w)/2-r.left+w/2)+'px'})}pos();addEventListener('resize',pos);document.querySelectorAll('.has-mega').forEach(function(l){l.addEventListener('mouseenter',pos);l.addEventListener('click',pos)})})();
