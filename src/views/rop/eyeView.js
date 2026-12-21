// View：ROP 眼球剖面的 3D 場景。只負責畫面，分期資料由 Controller 傳進來。
// 眼球的軸是 X 軸：角膜在 -X（前方），視神經在 +X（後方）。
// 用兩個裁切面切掉 y>0 且 z>0 的四分之一，露出內部的視網膜和血管。
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ORA_ANGLE } from '../../data/ropStages.js';

const PI = Math.PI;
const RET = 0.95; // 視網膜半徑
const VR = 0.944; // 血管所在半徑
const X = new THREE.Vector3(1, 0, 0);
const HOME = new THREE.Vector3(0.7, 1.75, 3.9);
const TARGET = new THREE.Vector3(0.3, -0.05, 0);

const CLIP = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({
  color, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, clippingPlanes: CLIP, clipIntersection: true, ...o,
});
/** 把幾何的 +Y 極點轉到 -X（眼球前方） */
const toX = (g) => g.rotateZ(PI / 2);
/** 以視神經盤為極點的球座標：a = 離視神經盤的角度，b = 繞眼軸的方位 */
const sph = (a, b, r) => new THREE.Vector3(Math.cos(a), Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(r);
/** 球面上「遠離視神經盤」的切線方向 */
const away = (p) => { const n = p.clone().normalize(); return n.multiplyScalar(n.dot(X)).sub(X).normalize(); };
/** 固定種子的亂數，每次切換分期血管長得一樣 */
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const LABELS = [
  { id: 'cornea', text: '角膜', p: new THREE.Vector3(-0.624, 0, 0).add(new THREE.Vector3(-Math.cos(0.55), -Math.sin(0.55) * 0.75, Math.sin(0.55) * 0.66).multiplyScalar(0.5)) },
  { id: 'pupil', text: '瞳孔', p: new THREE.Vector3(-0.86, -0.05, 0.05) },
  { id: 'iris', text: '虹膜', p: new THREE.Vector3(-0.875, -0.27, 0.12) },
  { id: 'lens', text: '水晶體', p: new THREE.Vector3(-0.7, -0.17, 0.1) },
  { id: 'cil', text: '睫狀體', p: new THREE.Vector3(-0.82, -0.22, 0.38) },
  { id: 'sclera', text: '鞏膜', p: new THREE.Vector3(Math.cos(1.95), Math.sin(1.95), 0).multiplyScalar(0.988) },
  { id: 'choroid', text: '脈絡膜', p: new THREE.Vector3(Math.cos(1.25), Math.sin(1.25), 0).multiplyScalar(0.963) },
  { id: 'retina', text: '視網膜', p: new THREE.Vector3(Math.cos(0.4), 0, Math.sin(0.4)).multiplyScalar(0.941) },
  { id: 'nerve', text: '視神經', p: new THREE.Vector3(1.5, -0.12, 0.12) },
  { id: 'disc', text: '視神經盤', p: new THREE.Vector3(0.94, -0.02, -0.02) },
  { id: 'vessel', text: '視網膜血管', dyn: true },
  { id: 'ridge', text: '分界線', dyn: true, min: 1, cls: 'hot' },
  { id: 'ava', text: '無血管區（缺血）', dyn: true, min: 1, cls: 'zone' },
  { id: 'neo', text: '異常新生血管', dyn: true, min: 3, cls: 'hot' },
];

export class EyeView {
  /** @param {{ viewport: HTMLElement, labels: HTMLElement, lines: SVGElement }} els */
  constructor(els) {
    this.els = els;
    this.state = { stage: 3, aMax: 1.6, plus: false, mark: true, showLabels: true };
    this.anchors = {};
    this.reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.#setupScene();
    this.#buildAnatomy();
    this.#setupLabels();
    this.vessels = new THREE.Group();
    this.eye.add(this.vessels);
    new ResizeObserver(() => this.resize()).observe(els.viewport);
    this.resize();
    this.renderer.setAnimationLoop(() => this.#tick());
  }

  /** 換分期或開關：重畫血管、病變標示 */
  update({ stage, aMax, plus, mark }) {
    Object.assign(this.state, { stage, aMax, plus, mark });
    this.#paintRetina();
    this.#buildVessels();
    this.#refreshLabels();
  }

  setShowLabels(on) { this.state.showLabels = on; this.#refreshLabels(); }
  setAutoRotate(on) { this.controls.autoRotate = on; }
  resetView() { this.camera.position.copy(HOME); this.controls.target.copy(TARGET); this.controls.update(); }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.els.viewport;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  #setupScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    this.camera.position.copy(HOME);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.localClippingEnabled = true;
    this.els.viewport.prepend(this.renderer.domElement);

    const c = (this.controls = new OrbitControls(this.camera, this.renderer.domElement));
    Object.assign(c, { enableDamping: true, minDistance: 1.6, maxDistance: 8, enablePan: false, autoRotateSpeed: 0.8 });
    c.target.copy(TARGET);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7468, 2.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(2, 4, 5);
    this.scene.add(key);
    const inner = new THREE.PointLight(0xfff3ea, 1.4, 4, 0);
    inner.position.set(-0.2, 0.4, 0.5);
    this.scene.add(inner);
  }

  #buildAnatomy() {
    const eye = (this.eye = new THREE.Group());
    this.scene.add(eye);
    const add = (geo, m, x = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.x = x; eye.add(mesh); return mesh; };

    // 鞏膜（前面留出角膜的開口）
    add(toX(new THREE.SphereGeometry(1, 96, 64, 0, PI * 2, 0.42, PI - 0.42)), mat(0xf4f1f3, { roughness: 0.5 }));
    // 視網膜：依血管範圍逐點上色
    this.retGeo = toX(new THREE.SphereGeometry(RET, 200, 140, 0, PI * 2, 0.55, PI - 0.55));
    this.retGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.retGeo.attributes.position.count * 3), 3));
    add(this.retGeo, mat(0xffffff, { vertexColors: true, roughness: 0.8 }));

    // 剖面：鞏膜、脈絡膜、視網膜三層
    const cap = (r0, r1, end, color) => {
      const g = new THREE.RingGeometry(r0, r1, 120, 1, 0.18, end - 0.18);
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide });
      const flat = new THREE.Mesh(g, m);
      flat.rotation.x = PI / 2;
      eye.add(new THREE.Mesh(g, m), flat);
    };
    cap(0.975, 1.0, PI - 0.42, 0xf7f5f7);
    cap(0.952, 0.975, PI - 0.5, 0xa77cc6);
    cap(0.93, 0.952, PI - 0.55, 0xf3a364);

    // 睫狀體：帶皺褶的環
    const cil = new THREE.TorusGeometry(0.44, 0.06, 24, 160);
    const p = cil.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + (0.03 * Math.sin(Math.atan2(v.y, v.x) * 48)) / Math.hypot(v.x, v.y);
      p.setXY(i, v.x * k, v.y * k);
    }
    cil.computeVertexNormals();
    add(cil.rotateY(PI / 2), mat(0xf6c7a4), -0.82);

    // 虹膜、瞳孔、水晶體、角膜
    const ring = [[0.13, -0.014], [0.41, -0.014], [0.41, 0.014], [0.13, 0.014], [0.13, -0.014]].map(([x, y]) => new THREE.Vector2(x, y));
    add(new THREE.LatheGeometry(ring, 96).rotateZ(PI / 2), mat(0x1f9a68, { roughness: 0.5 }), -0.86);
    add(new THREE.RingGeometry(0.13, 0.22, 96).rotateY(-PI / 2), mat(0x8bd9b6), -0.876);
    add(new THREE.CircleGeometry(0.13, 64).rotateY(-PI / 2), mat(0x120d0c, { transparent: true, opacity: 0.88 }), -0.85);
    add(new THREE.SphereGeometry(0.31, 48, 32), mat(0xf9dcc0, { transparent: true, opacity: 0.75, roughness: 0.3 }), -0.7).scale.set(0.45, 1, 1);
    add(toX(new THREE.SphereGeometry(0.5, 64, 32, 0, PI * 2, 0, 0.955)), mat(0xbfe3f5, { transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false }), -0.624);

    // 視神經與中央血管
    add(toX(new THREE.CylinderGeometry(0.17, 0.17, 0.95, 48, 1, true)), mat(0xf2b64a), 1.3);
    add(new THREE.CircleGeometry(0.17, 48).rotateY(PI / 2), mat(0xf8d98e), 1.775);
    for (const [color, y, z] of [[0xd8322b, -0.04, 0.035], [0x2f6fd0, 0.035, -0.04]]) {
      add(toX(new THREE.CylinderGeometry(0.022, 0.022, 0.95, 16)), mat(color), 1.3).position.set(1.3, y, z);
    }

    this.mats = {
      artery: mat(0xd8322b, { roughness: 0.45 }),
      vein: mat(0x2f6fd0, { roughness: 0.45 }),
      neo: mat(0xff4a3d, { roughness: 0.35, emissive: 0x5a0000 }),
      ridge: [null, mat(0xffffff, { roughness: 0.4 }), mat(0xf6d6cb, { roughness: 0.5 }), mat(0xf3c2b3, { roughness: 0.5 })],
      zone: mat(0xffd84a, { transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.9 }),
      outline: mat(0xffb300, { roughness: 0.3, emissive: 0x8a5a00, transparent: true }),
    };
  }

  /** 有血管＝橘粉色、沒血管＝淺灰，第 1 期以上在交界畫白線 */
  #paintRetina() {
    const { aMax, stage } = this.state;
    const pos = this.retGeo.attributes.position, col = this.retGeo.attributes.color;
    const vas = new THREE.Color(0xf0a07c), ava = new THREE.Color(0xe9e2da), white = new THREE.Color(0xffffff), disc = new THREE.Color(0xf7d77c), t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const al = Math.acos(THREE.MathUtils.clamp(pos.getX(i) / RET, -1, 1));
      if (al < 0.085) t.copy(disc);
      else {
        t.copy(vas).lerp(ava, THREE.MathUtils.smoothstep(al, aMax - 0.02, aMax + 0.07));
        const d = Math.abs(al - (aMax + 0.03));
        if (stage >= 1 && d < 0.022) t.lerp(white, 1 - d / 0.022);
      }
      col.setXYZ(i, t.r, t.g, t.b);
    }
    col.needsUpdate = true;
  }

  /** 從視神經盤往周邊長出分岔的血管，長到 aMax 停下 */
  #grow(seed, offset) {
    const { aMax, plus } = this.state;
    const rand = rng(seed), segs = [];
    const branch = (p, t, lvl, w) => {
      const pts = [p.clone()];
      let steps = 0, next = (5 + rand() * 6) | 0;
      const stop = aMax - rand() * (lvl ? 0.12 : 0.03);
      for (let n = 0; n < 140; n++) {
        const al = p.angleTo(X);
        if (al > stop) break;
        const nrm = p.clone().normalize();
        t.applyAxisAngle(nrm, (rand() - 0.5) * (plus && al < 1.0 ? 0.75 : 0.28)); // Plus：後極部血管彎曲
        t.lerp(away(p), 0.1);
        t.sub(nrm.clone().multiplyScalar(t.dot(nrm))).normalize();
        p.addScaledVector(t, 0.032).setLength(VR);
        pts.push(p.clone());
        if (++steps >= next && lvl < 3 && rand() < 0.55) {
          steps = 0;
          next = (5 + rand() * 7) | 0;
          const s = rand() < 0.5 ? 1 : -1;
          branch(p.clone(), t.clone().applyAxisAngle(nrm, s * (0.55 + rand() * 0.4)), lvl + 1, w * 0.66);
          t.applyAxisAngle(nrm, -s * 0.15);
        }
      }
      if (pts.length > 2) segs.push({ pts, w: Math.max(w, 0.0045), lvl });
    };
    for (const b of [0.6, -0.6, PI - 0.7, PI + 0.7, PI / 2 + 0.2, -PI / 2 - 0.2]) {
      const p = sph(0.075, b + offset, VR);
      branch(p, away(p), 0, plus ? 0.022 : 0.014);
    }
    return segs;
  }

  #buildVessels() {
    const { stage, aMax, plus, mark } = this.state;
    const g = this.vessels;
    g.traverse((o) => o.geometry?.dispose());
    g.clear();
    const tube = (pts, r, m, seg = pts.length * 2) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6, false), m));

    this.anchors.vessel = null;
    for (const [segs, m] of [[this.#grow(7, 0), this.mats.artery], [this.#grow(19, 0.13), this.mats.vein]]) {
      for (const s of segs) {
        tube(s.pts, plus && s.lvl < 2 ? s.w * 1.25 : s.w, m);
        const q = s.pts[Math.floor(s.pts.length * 0.45)];
        if (!this.anchors.vessel && m === this.mats.artery && s.lvl === 0 && q.z < -0.35 && q.y < 0.2) this.anchors.vessel = q.clone();
      }
    }
    this.anchors.vessel ??= sph(0.8, -1.4, VR);

    const ra = aMax + 0.03; // 分界線位置
    this.anchors.ridge = sph(ra, -1.75, 0.94);
    this.anchors.ava = sph((ra + ORA_ANGLE) / 2, -2.25, 0.945);
    this.anchors.neo = sph(ra, -1.15, 0.88);
    const torus = (a, r, tubeR, m) => {
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(Math.sin(a) * r, tubeR, 10, 240).rotateY(PI / 2), m);
      mesh.position.x = Math.cos(a) * r;
      g.add(mesh);
    };

    if (stage >= 1) torus(ra, 0.947, [0, 0.005, 0.022, 0.026][stage], this.mats.ridge[stage]);
    if (stage >= 1 && mark) {
      // 無血管（缺血）區塗黃，分界線兩側各一圈亮黃線
      const t0 = PI - 2.58, t1 = PI - ra - 0.01;
      g.add(new THREE.Mesh(toX(new THREE.SphereGeometry(0.936, 160, 40, 0, PI * 2, t0, t1 - t0)), this.mats.zone));
      for (const a of [ra - 0.075, ra + 0.075]) torus(a, 0.925, 0.013, this.mats.outline);
    }
    if (stage === 3) {
      // 從嵴上往玻璃體長的一叢叢新生血管
      const rand = rng(31);
      for (let b = 0; b < PI * 2; b += 0.11 + rand() * 0.06) {
        for (let k = 0; k < 2; k++) {
          const base = sph(ra + (rand() - 0.5) * 0.04, b + (rand() - 0.5) * 0.05, 0.94).normalize();
          const depth = 0.04 + rand() * 0.05, pts = [base.clone().multiplyScalar(0.94)];
          for (let i = 1; i < 9; i++) {
            const q = base.clone().multiplyScalar(0.94 - depth * Math.sin((i / 8) * PI) - depth * 0.3 * (i / 8));
            pts.push(q.add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.035)));
          }
          tube(pts, 0.0055, this.mats.neo, 24);
        }
      }
    }
  }

  #setupLabels() {
    this.labels = LABELS.map((l) => {
      const node = document.createElement('div');
      node.className = `rop-label ${l.cls ?? ''}`;
      node.textContent = l.text;
      this.els.labels.append(node);
      return { ...l, node };
    });
  }

  #refreshLabels() {
    const { stage, showLabels } = this.state;
    for (const l of this.labels) {
      if (l.dyn) l.p = this.anchors[l.id];
      if (l.id === 'ridge') l.node.textContent = stage === 1 ? '分界線' : '嵴';
      l.on = showLabels && !!l.p && stage >= (l.min ?? 0);
      l.node.hidden = !l.on;
      l.width = l.on ? l.node.offsetWidth : 0;
    }
  }

  /** 攝影機到標註點的線，有沒有穿過沒被切開的鞏膜或視網膜（被擋住就變淡） */
  #occluded(p) {
    const o = this.camera.position, d = p.clone().sub(o), len = d.length();
    d.divideScalar(len);
    for (const [r, open] of [[1, 0.42], [RET, 0.55]]) {
      const b = o.dot(d), disc = b * b - (o.lengthSq() - r * r);
      if (disc < 0) continue;
      for (const t of [-b - Math.sqrt(disc), -b + Math.sqrt(disc)]) {
        if (t <= 0 || t >= len - 0.04) continue;
        const q = o.clone().addScaledVector(d, t);
        if (q.y > 0 && q.z > 0) continue; // 切開的地方
        if (Math.acos(THREE.MathUtils.clamp(-q.x / r, -1, 1)) < open) continue; // 角膜開口
        return true;
      }
    }
    return false;
  }

  #placeLabels() {
    const { clientWidth: w, clientHeight: h } = this.els.viewport;
    let svg = '';
    for (const l of this.labels) {
      if (!l.on) continue;
      const v = l.p.clone().project(this.camera);
      const sx = ((v.x + 1) / 2) * w, sy = ((1 - v.y) / 2) * h;
      const dx = sx - w / 2, dy = sy - h / 2, d = Math.hypot(dx, dy) || 1;
      const off = l.cls === 'hot' ? 64 : 46;
      // 標註不要超出畫面左右邊
      const ox = dx < 0 ? Math.max(sx + (dx / d) * off, l.width + 6) : Math.min(sx + (dx / d) * off, w - l.width - 6);
      const oy = sy + (dy / d) * off;
      const dim = this.#occluded(l.p);
      l.node.style.transform = `translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) translate(${dx < 0 ? '-100%' : '0'},-50%)`;
      l.node.classList.toggle('dim', dim);
      svg += `<g opacity="${dim ? 0.25 : 1}"><line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3"/></g>`;
    }
    this.els.lines.innerHTML = svg;
  }

  #tick() {
    this.mats.outline.opacity = this.reduceMotion ? 1 : 0.55 + 0.45 * Math.sin(performance.now() / 320);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.#placeLabels();
  }
}
