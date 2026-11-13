/**
 * The graveyard as a place: time runs left to right, every product stands where it launched, and the
 * line on the ground is how long it has been seen alive. A candle is a product still running (taller =
 * more ratings, when we have them), a stone is one that stopped, a faint stone is one whose fate we
 * could not prove. Nothing here is decoration without a datum behind it (docs/UX_UI.md §1).
 *
 * Loaded lazily: three.js never enters the initial bundle.
 */
import * as THREE from 'three';

export interface Plot {
  id: string;
  name: string;
  state: 'alive' | 'gone' | 'fog';
  /** Launch date. */
  from: string;
  /** Today for the living, last sign of life for the rest. */
  to: string;
  /** 0..1, e.g. ratings on a log scale. Sets the candle's height. */
  weight?: number;
}

export interface SceneOptions {
  plots: Plot[];
  today: string;
  /** Label of the user's own plot, drawn at "today" (not launched yet, or outside the set). */
  you?: string;
  interactive: boolean;
  reducedMotion: boolean;
  /** Moves the field to the right by this share of the width, to leave room for text over the left. */
  shift?: number;
  /** How many of the leading products are named in the scene. */
  labels?: number;
  onHover?: (plot: Plot | null, x: number, y: number) => void;
  onPick?: (id: string) => void;
}

const C = { night: 0x0b0d11, ground: 0x11151b, line: 0x39414d, bone: 0xece6d6, stone: 0x8d96a1, candle: 0xf2b04a, dim: 0x59616c };
const WIDTH = 46;
const DEPTH = 24;

const t = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 214, 140, 1)');
  grad.addColorStop(0.25, 'rgba(242, 176, 74, 0.55)');
  grad.addColorStop(1, 'rgba(242, 176, 74, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function label(text: string, color: string, size = 44): THREE.Sprite {
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = `500 ${size}px "JetBrains Mono", ui-monospace, monospace`;
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width) + 16;
  c.height = size + 16;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.fillText(text, 8, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  const h = 1.25;
  s.scale.set((h * c.width) / c.height, h, 1);
  return s;
}

interface Marker {
  plot: Plot;
  group: THREE.Group;
  hit: THREE.Mesh;
  trail: THREE.Mesh;
  glow?: THREE.Sprite;
  pool?: THREE.Mesh;
  phase: number;
  delay: number;
  base: number;
}

export class GraveyardScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
  private markers: Marker[] = [];
  private hovered: Marker | null = null;
  private focused: string | undefined;
  private ring: THREE.Mesh;
  private youRing?: THREE.Mesh;
  private mist?: THREE.Points;
  private raf = 0;
  private running = false;
  private start = performance.now();
  private az = 0;
  private azTarget = 0;
  private drag: { x: number; az: number; moved: boolean } | null = null;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private disposables: Array<{ dispose(): void }> = [];
  private fieldKeep: Array<{ dispose(): void }> = [];
  private field = new THREE.Group();
  private seen = new Set<string>();

  constructor(private host: HTMLElement, private o: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    host.appendChild(this.renderer.domElement);
    this.scene.fog = new THREE.FogExp2(C.night, 0.011);

    this.scene.add(new THREE.AmbientLight(0x8fa0bd, 0.9));
    const moon = new THREE.DirectionalLight(0xb9cbe6, 1.5);
    moon.position.set(-18, 26, -14);
    this.scene.add(moon);

    const ringGeo = new THREE.RingGeometry(0.95, 1.1, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: C.bone, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false });
    this.disposables.push(ringGeo, ringMat);
    this.ring = new THREE.Mesh(ringGeo, ringMat);
    this.scene.add(this.field);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.03;
    this.ring.visible = false;
    this.scene.add(this.ring);

    this.build();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.io = new IntersectionObserver(([e]) => (e.isIntersecting ? this.play() : this.pause()));
    this.io.observe(host);
    this.resize();

    const el = this.renderer.domElement;
    if (o.interactive) {
      el.addEventListener('pointermove', this.onMove);
      el.addEventListener('pointerdown', this.onDown);
      el.addEventListener('pointerup', this.onUp);
      el.addEventListener('pointerleave', this.onLeave);
    } else {
      el.style.pointerEvents = 'none';
    }
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.fieldKeep.push(x);
    return x;
  }

  private build() {
    const { plots, today } = this.o;
    const end = t(today);
    const first = plots.reduce((m, p) => Math.min(m, t(p.from)), end);
    const y0 = new Date(first).getUTCFullYear();
    const t0 = Date.UTC(y0, 0, 1);
    const span = Math.max(1, end - t0);
    const x = (ms: number) => -WIDTH / 2 + ((ms - t0) / span) * WIDTH;

    // Ground, and one faint line per year: the field is a timeline you can walk.
    const ground = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(400, 400)), this.keep(new THREE.MeshStandardMaterial({ color: C.ground, roughness: 1, metalness: 0 })));
    ground.rotation.x = -Math.PI / 2;
    this.field.add(ground);
    const y1 = new Date(end).getUTCFullYear();
    const every = Math.ceil((y1 - y0 + 1) / 9);
    const pts: number[] = [];
    for (let y = y0; y <= y1; y++) {
      const gx = x(Date.UTC(y, 0, 1));
      pts.push(gx, 0.01, -DEPTH / 2 - 1.5, gx, 0.01, DEPTH / 2 + 1.5);
      if ((y - y0) % every === 0 && x(end) - gx > 2.4) {
        const l = label(String(y), '#8d96a1');
        l.position.set(gx, 0.6, -DEPTH / 2 - 2.6);
        this.field.add(l);
        this.keep(l.material as THREE.SpriteMaterial);
        this.keep((l.material as THREE.SpriteMaterial).map!);
      }
    }
    const grid = new THREE.LineSegments(this.keep(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))), this.keep(new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.75 })));
    this.field.add(grid);
    const todayLine = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(0.06, DEPTH + 3)), this.keep(new THREE.MeshBasicMaterial({ color: C.candle, transparent: true, opacity: 0.55, fog: false })));
    todayLine.rotation.x = -Math.PI / 2;
    todayLine.position.set(x(end), 0.02, 0);
    this.field.add(todayLine);
    const tl = label('today', '#f2b04a');
    tl.position.set(x(end), 0.6, -DEPTH / 2 - 2.6);
    this.field.add(tl);
    this.keep(tl.material as THREE.SpriteMaterial);
    this.keep((tl.material as THREE.SpriteMaterial).map!);

    // Shared pieces.
    const glowTex = this.keep(glowTexture());
    const waxGeo = this.keep(new THREE.CylinderGeometry(0.15, 0.19, 1, 12).translate(0, 0.5, 0));
    const flameGeo = this.keep(new THREE.SphereGeometry(0.2, 12, 10).scale(1, 1.7, 1));
    const waxMat = this.keep(new THREE.MeshStandardMaterial({ color: C.bone, roughness: 0.6, emissive: C.candle, emissiveIntensity: 0.18 }));
    const flameMat = this.keep(new THREE.MeshBasicMaterial({ color: 0xffd58a, fog: false }));
    const shape = new THREE.Shape();
    shape.moveTo(-0.55, 0).lineTo(-0.55, 1.1).absarc(0, 1.1, 0.55, Math.PI, 0, true).lineTo(0.55, 0).closePath();
    const stoneGeo = this.keep(new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.14));
    const stoneMat = this.keep(new THREE.MeshStandardMaterial({ color: 0xa3acb8, roughness: 0.9, metalness: 0.05, emissive: 0x2a3038, emissiveIntensity: 0.6 }));
    const fogMat = this.keep(new THREE.MeshStandardMaterial({ color: C.dim, roughness: 1, transparent: true, opacity: 0.35 }));
    const hitGeo = this.keep(new THREE.CylinderGeometry(1.05, 1.05, 1, 8).translate(0, 0.5, 0));
    const hitMat = this.keep(new THREE.MeshBasicMaterial({ visible: false }));
    const poolGeo = this.keep(new THREE.CircleGeometry(1, 28));
    const trailGeo = this.keep(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0));

    // Every product gets its own row, so no two lifelines overlap; rows are shuffled so it reads as a field, not a chart.
    const sorted = [...plots].sort((a, b) => a.from.localeCompare(b.from) || a.id.localeCompare(b.id));
    const n = sorted.length;
    const step = [7, 11, 13, 17, 19, 23].find((s) => n % s !== 0) ?? 1;
    const gap = Math.min(1.7, DEPTH / Math.max(1, n));
    const since = (performance.now() - this.start) / 1000;
    const newcomers = sorted.filter((p) => !this.seen.has(p.id)).length;
    let fresh = 0;
    // The leaders are named in the scene, so the field reads without hovering.
    const named = new Set([...plots].filter((p) => p.state === 'alive' && p.name).sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).slice(0, this.o.labels ?? 0).map((p) => p.id));
    sorted.forEach((plot, i) => {
      const row = (i * step) % n;
      const z = (row - (n - 1) / 2) * gap;
      const px = x(t(plot.from));
      const group = new THREE.Group();
      group.position.set(px, 0, z);
      // Products already standing stay up when the set changes; new ones rise.
      const delay = this.seen.has(plot.id) ? -10 : since + 0.25 + (fresh++ / Math.max(1, newcomers)) * 1.5;
      this.seen.add(plot.id);
      const m: Marker = { plot, group, hit: new THREE.Mesh(hitGeo, hitMat), trail: new THREE.Mesh(trailGeo), phase: (i * 2.399) % 6.28, delay, base: 1 };

      if (plot.state === 'alive') {
        const h = 1.1 + 3.8 * (plot.weight ?? 0.25);
        const wax = new THREE.Mesh(waxGeo, waxMat);
        wax.scale.y = h;
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.y = h + 0.26;
        const glow = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
        m.base = 2.4 + 2.2 * (plot.weight ?? 0.25);
        glow.scale.setScalar(m.base);
        glow.position.y = h + 0.3;
        const pool = new THREE.Mesh(poolGeo, this.keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 })));
        pool.rotation.x = -Math.PI / 2;
        pool.position.y = 0.025;
        pool.scale.setScalar(1.8 + 2.4 * (plot.weight ?? 0.25));
        group.add(wax, flame, glow, pool);
        m.glow = glow;
        m.pool = pool;
        m.hit.scale.y = h + 0.6;
        if (named.has(plot.id)) {
          const nl = label(plot.name.length > 24 ? `${plot.name.slice(0, 23)}…` : plot.name, '#ece6d6', 40);
          nl.scale.multiplyScalar(0.8);
          nl.position.y = h + 1.5;
          group.add(nl);
          this.keep(nl.material as THREE.SpriteMaterial);
          this.keep((nl.material as THREE.SpriteMaterial).map!);
        }
      } else {
        const stone = new THREE.Mesh(stoneGeo, plot.state === 'gone' ? stoneMat : fogMat);
        stone.rotation.y = ((i * 37) % 9) * 0.035 - 0.14;
        group.add(stone);
        m.hit.scale.y = 2;
      }
      group.add(m.hit);
      m.hit.userData.marker = m;

      // The lifeline: launch to last sign of life, on the ground.
      const len = Math.max(0.12, x(Math.min(end, t(plot.to))) - px);
      m.trail.material = this.keep(new THREE.MeshBasicMaterial({ color: plot.state === 'alive' ? C.candle : C.stone, transparent: true, opacity: plot.state === 'alive' ? 0.5 : 0.55, depthWrite: false }));
      m.trail.rotation.x = -Math.PI / 2;
      m.trail.scale.set(len, 0.09, 1);
      m.trail.position.set(px, 0.015, z);
      this.field.add(group, m.trail);
      this.markers.push(m);
    });

    if (this.o.you) {
      const ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.8, 0.98, 48)), this.keep(new THREE.MeshBasicMaterial({ color: C.candle, transparent: true, opacity: 0.95, side: THREE.DoubleSide, fog: false })));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x(end) - 1.2, 0.03, -DEPTH / 2 + 1);
      this.field.add(ring);
      this.youRing = ring;
      const yl = label(this.o.you, '#f2b04a', 46);
      yl.visible = false;
      yl.position.set(x(end) + 2.2, 0.6, DEPTH / 2 + 0.2);
      this.field.add(yl);
      this.keep(yl.material as THREE.SpriteMaterial);
      this.keep((yl.material as THREE.SpriteMaterial).map!);
    }

    if (!this.o.reducedMotion) {
      const count = 220;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453) % (WIDTH * 0.8);
        pos[i * 3 + 1] = 0.3 + Math.abs((Math.sin(i * 78.233) * 9631.77) % 5);
        pos[i * 3 + 2] = (Math.sin(i * 39.425) * 24634.63) % (DEPTH * 0.9);
      }
      this.mist = new THREE.Points(this.keep(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3))), this.keep(new THREE.PointsMaterial({ color: 0xb4bbc4, size: 0.09, transparent: true, opacity: 0.45, depthWrite: false })));
      this.field.add(this.mist);
    }
  }

  /** Replaces the products drawn, keeping the camera and whatever already stands (view toggle, a dig in progress). */
  setPlots(plots: Plot[], today: string) {
    this.o.plots = plots;
    this.o.today = today;
    this.scene.remove(this.field);
    for (const d of this.fieldKeep) d.dispose();
    this.fieldKeep = [];
    this.markers = [];
    this.hovered = null;
    this.youRing = undefined;
    this.mist = undefined;
    this.field = new THREE.Group();
    this.scene.add(this.field);
    this.build();
    this.setFocus(this.focused);
  }

  setFocus(id?: string) {
    this.focused = id;
    const m = this.markers.find((k) => k.plot.id === id);
    this.ring.visible = Boolean(m);
    if (m) this.ring.position.set(m.group.position.x, 0.03, m.group.position.z);
    this.restyle();
    if (!this.running) this.render(performance.now());
  }

  private restyle() {
    for (const m of this.markers) {
      const hot = m === this.hovered || m.plot.id === this.focused;
      (m.trail.material as THREE.MeshBasicMaterial).opacity = hot ? 1 : m.plot.state === 'alive' ? 0.5 : 0.55;
      m.trail.scale.y = hot ? 0.2 : 0.09;
    }
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const shift = w > 980 ? (this.o.shift ?? 0) : 0;
    if (shift) this.camera.setViewOffset(w, h, -w * shift, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    if (!this.running) this.render(performance.now());
  }

  private place(now: number) {
    const idle = this.o.reducedMotion || this.drag ? 0 : Math.sin((now - this.start) / 9000) * 0.16;
    this.az += (this.azTarget - this.az) * 0.08;
    const a = this.az + idle;
    // Narrow hosts see the field from further away, so the whole timeline still fits.
    const far = Math.max(1, 1.75 / Math.max(0.6, this.camera.aspect));
    const r = 55 * far;
    this.camera.position.set(Math.sin(a) * r, 31 * far, Math.cos(a) * r);
    this.camera.lookAt(0, 0, 1.5);
  }

  private render = (now: number) => {
    const s = (now - this.start) / 1000;
    this.place(now);
    for (const m of this.markers) {
      const k = this.o.reducedMotion ? 1 : Math.min(1, Math.max(0, (s - m.delay) / 0.7));
      const ease = 1 - Math.pow(1 - k, 3);
      const hot = m === this.hovered || m.plot.id === this.focused;
      m.group.scale.set(hot ? 1.18 : 1, ease * (hot ? 1.12 : 1), hot ? 1.18 : 1);
      if (m.glow) {
        const flick = this.o.reducedMotion ? 1 : 1 + Math.sin(s * 3.1 + m.phase) * 0.06 + Math.sin(s * 7.3 + m.phase * 2) * 0.03;
        m.glow.scale.setScalar(m.base * flick * (hot ? 1.35 : 1) * ease);
        (m.pool!.material as THREE.MeshBasicMaterial).opacity = 0.4 * flick * ease;
      }
    }
    if (this.youRing) this.youRing.scale.setScalar(this.o.reducedMotion ? 1 : 1 + Math.sin(s * 2) * 0.08);
    if (this.mist) this.mist.position.x = Math.sin(s * 0.05) * 3;
    this.renderer.render(this.scene, this.camera);
    if (this.running) this.raf = requestAnimationFrame(this.render);
  };

  private play() {
    if (this.running) return;
    this.running = true;
    this.raf = requestAnimationFrame(this.render);
  }

  private pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** The product nearest the pointer on screen (within 48 px), so a candle does not need pixel-hunting. */
  private pick(e: PointerEvent): Marker | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const v = new THREE.Vector3();
    let best: Marker | null = null;
    let bestD = 48 * 48;
    for (const m of this.markers) {
      for (const h of [0.2, m.hit.scale.y * 0.6]) {
        v.set(m.group.position.x, h, m.group.position.z).project(this.camera);
        if (v.z > 1) continue;
        const sx = ((v.x + 1) / 2) * r.width, sy = ((1 - v.y) / 2) * r.height;
        const d = (sx - px) ** 2 + (sy - py) ** 2;
        if (d < bestD) (bestD = d), (best = m);
      }
    }
    return best;
  }

  private onMove = (e: PointerEvent) => {
    if (this.drag) {
      const dx = e.clientX - this.drag.x;
      if (Math.abs(dx) > 4) this.drag.moved = true;
      this.azTarget = Math.max(-0.75, Math.min(0.75, this.drag.az - dx * 0.004));
      return;
    }
    const m = this.pick(e);
    if (m !== this.hovered) {
      this.hovered = m;
      this.restyle();
      this.renderer.domElement.style.cursor = m ? 'pointer' : 'grab';
    }
    const r = this.host.getBoundingClientRect();
    if (m) {
      const top = new THREE.Vector3(m.group.position.x, m.hit.scale.y + 0.3, m.group.position.z).project(this.camera);
      this.o.onHover?.(m.plot, ((top.x + 1) / 2) * r.width, ((1 - top.y) / 2) * r.height);
    } else this.o.onHover?.(null, 0, 0);
  };

  private onDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.drag = { x: e.clientX, az: this.azTarget, moved: false };
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onUp = (e: PointerEvent) => {
    const wasDrag = this.drag?.moved;
    this.drag = null;
    if (wasDrag) return;
    const m = this.pick(e);
    if (m) this.o.onPick?.(m.plot.id);
  };

  private onLeave = () => {
    if (this.drag) return;
    this.hovered = null;
    this.restyle();
    this.o.onHover?.(null, 0, 0);
  };

  dispose() {
    this.pause();
    this.ro.disconnect();
    this.io.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerdown', this.onDown);
    el.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('pointerleave', this.onLeave);
    for (const d of [...this.disposables, ...this.fieldKeep]) d.dispose();
    this.renderer.dispose();
    el.remove();
  }
}
