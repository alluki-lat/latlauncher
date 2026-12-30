// Осколки — сцена: рендер, свет из окна, доска из глазурованных плиток, синяя ткань со стежком сасико
import * as THREE from '../three.module.min.js';
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) };
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c };
const tex = (c, srgb, rep) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep, rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t };

// Комната для отражений: на глазури видно окно с переплётом
export function envMap(renderer) {
  const s = new THREE.Scene(), add = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 c=mix(vec3(.055,.065,.11),vec3(.24,.27,.36),smoothstep(-.1,1.,p.y)); c+=vec3(.20,.13,.07)*pow(max(0.,dot(p,normalize(vec3(.8,.25,.5)))),3.); c=mix(c,vec3(.05,.07,.14),smoothstep(0.,-.4,p.y)); gl_FragColor=vec4(c,1.); }' })));
  const W = new THREE.Group(); for (const i of [0, 1]) for (const j of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4e2).multiplyScalar(17), side: 2 })); m.position.set((i - .5) * 4.1, (j - .5) * 4.9, 0); W.add(m) } W.position.set(-9, 11, -4.5); W.lookAt(0, 0, 0); s.add(W);
  add(2.2, 9, 12, 5, 5, 0xbfd6ff, 2.2); add(7, 1.6, 0, 7, 13, 0xffe0b8, 1.6);
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .006).texture; g.dispose(); return t;
}

function clothTex(q) {
  const S = q ? 1024 : 512, c = canvas(S, S, (x, w) => {
    x.fillStyle = '#23305a'; x.fillRect(0, 0, w, w); const d = x.getImageData(0, 0, w, w), a = d.data, T = w / 128;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const u = i / T, v = j / T, o = ((u | 0) + (v | 0)) & 1, fu = u % 1, fv = v % 1, th = o ? Math.sin(fu * 3.14) : Math.sin(fv * 3.14), slub = hash((o ? v | 0 : u | 0) * 3.1 + o * 57) * .22 + hash(((i * .12) | 0) * 7 + ((j * .12) | 0) * 131) * .06, k = .52 + th * .36 + slub, n = (j * w + i) * 4; a[n] = 36 * k; a[n + 1] = 50 * k; a[n + 2] = 98 * k }
    x.putImageData(d, 0, 0);
    // сасико: узор «цветок хурмы» из коротких белых стежков
    x.strokeStyle = 'rgba(205,218,240,.40)'; x.lineWidth = w / 230; x.lineCap = 'round'; const n = 16, k = w / n; const seg = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay), st = k * .30, m = Math.round(l / (k * .5)); for (let i = 0; i < m; i++) { const t0 = (i + .5) / m - st / l / 2, t1 = t0 + st / l; x.beginPath(); x.moveTo(ax + (bx - ax) * t0, ay + (by - ay) * t0); x.lineTo(ax + (bx - ax) * t1, ay + (by - ay) * t1); x.stroke() } };
    const R = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = i * R, Y = j * R, h = R / 2; seg(X, Y, X + h, Y + h * .34); seg(X + R, Y, X + h, Y + h * .34); seg(X, Y, X + h * .34, Y + h); seg(X, Y + R, X + h * .34, Y + h); seg(X + R, Y + R, X + h, Y + R - h * .34); seg(X, Y + R, X + h, Y + R - h * .34); seg(X + R, Y, X + R - h * .34, Y + h); seg(X + R, Y + R, X + R - h * .34, Y + h); seg(X + h, Y + h * .34, X + h, Y - h * .34 + (Y ? 0 : 0)); seg(X + h * .34, Y + h, X - h * .34, Y + h) }
  }); return tex(c, 1);
}
function crackleTex(q) { // сетка тонких трещин глазури + вкрапления; r — цвет, g — шероховатость
  const S = q ? 1024 : 512; return tex(canvas(S, S, (x, w) => {
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); const n = 20, P = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) P.push([(i + .15 + hash(i * 17 + j * 5) * .7) / n * w, (j + .15 + hash(i * 7 + j * 29 + 3) * .7) / n * w]);
    const at = (i, j) => { const p = P[((i + n) % n) * n + (j + n) % n]; return [p[0] + (i < 0 ? -w : i >= n ? w : 0), p[1] + (j < 0 ? -w : j >= n ? w : 0)] }; x.lineCap = 'round';
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) { const a = at(i, j); for (const [di, dj, z] of [[1, 0, .86], [0, 1, .86], [1, 1, .34]]) { if (hash(i * 31 + j * 77 + di * 5 + dj * 11) > z) continue; const b = at(i + di, j + dj), m = [(a[0] + b[0]) / 2 + (hash(i + j * 13) - .5) * w / n * .3, (a[1] + b[1]) / 2 + (hash(i * 3 + j) - .5) * w / n * .3]; x.strokeStyle = 'rgba(70,86,74,' + (.10 + hash(i * 9 + j * 41 + di) * .20) + ')'; x.lineWidth = w / 1024 * (1 + hash(i + j * 7) * 1.2); x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...b); x.stroke() } }
    for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(92,70,40,' + (.10 + hash(i) * .26) + ')'; x.beginPath(); x.arc(hash(i * 3.3) * w, hash(i * 5.7 + 9) * w, w / 1024 * (1 + hash(i * 1.7) * 2.6), 0, 7); x.fill() }
  }), 1);
}

export class Stage {
  constructor(cv, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x141c38); s.fog = new THREE.Fog(0x141c38, 17, 34); s.environment = envMap(r); this.cam = new THREE.PerspectiveCamera(30, 1, .5, 60);
    const k = this.key = new THREE.DirectionalLight(0xffecd0, 2.15); k.position.set(-6.2, 10.5, -3.2); k.castShadow = true; const c = k.shadow.camera; c.left = c.bottom = -6.6; c.right = c.top = 6.6; c.near = 2; c.far = 24; k.shadow.mapSize.setScalar(q > 1 ? 2048 : q ? 1536 : 1024); k.shadow.bias = -.0006; k.shadow.normalBias = .018; k.shadow.radius = 3.2; s.add(k, k.target); s.add(new THREE.HemisphereLight(0xb9ccff, 0x2a2238, .40));
    this.board(q);
  }
  board(q) {
    const s = this.scene, cl = clothTex(q); cl.repeat.set(9, 9); const cloth = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cl, roughness: .95, metalness: 0, envMapIntensity: .35 })); cloth.rotation.x = -Math.PI / 2; cloth.position.y = -.27; cloth.receiveShadow = true; s.add(cloth);
    // поднос: тёмный лак с золотой нитью
    const fr = new THREE.Shape(), rr = (S, a, r) => { S.moveTo(-a + r, -a); S.lineTo(a - r, -a); S.quadraticCurveTo(a, -a, a, -a + r); S.lineTo(a, a - r); S.quadraticCurveTo(a, a, a - r, a); S.lineTo(-a + r, a); S.quadraticCurveTo(-a, a, -a, a - r); S.lineTo(-a, -a + r); S.quadraticCurveTo(-a, -a, -a + r, -a); return S }; rr(fr, 4.60, .22); const lac = new THREE.MeshStandardMaterial({ color: 0x1c100e, roughness: .22, envMapIntensity: .9 }); const tray = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: .20, bevelEnabled: true, bevelSize: .05, bevelThickness: .045, bevelSegments: 4, curveSegments: 8 }), lac); tray.rotation.x = -Math.PI / 2; tray.position.y = -.27; tray.castShadow = tray.receiveShadow = true; s.add(tray);
    const ring = new THREE.Shape(); rr(ring, 4.125, .10); const hole = new THREE.Path(); rr(hole, 4.095, .09); ring.holes.push(hole); const gold = this.gold = new THREE.MeshStandardMaterial({ color: 0xe0a63c, metalness: 1, roughness: .32 }); const line = new THREE.Mesh(new THREE.ShapeGeometry(ring, 6), gold); line.rotation.x = -Math.PI / 2; line.position.y = -.022; s.add(line);
    // плитки
    const T = new THREE.Shape(); rr(T, .455, .075); const tg = new THREE.ExtrudeGeometry(T, { depth: .05, bevelEnabled: true, bevelSize: .026, bevelThickness: .030, bevelSegments: 3, curveSegments: 4 }); tg.rotateX(-Math.PI / 2); tg.translate(0, -.080, 0); const tm = new THREE.MeshStandardMaterial({ color: 0xffffff, map: crackleTex(q), roughness: .20, envMapIntensity: .72 }); const mk = this.marks = new THREE.InstancedBufferAttribute(new Float32Array(64 * 4), 4); tg.setAttribute('aMark', mk);
    tm.onBeforeCompile = h => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMark; varying vec4 vMk; varying vec2 vTl;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vec3 wp0=(instanceMatrix*vec4(position,1.)).xyz; vMapUv=wp0.xz*.31+vec2(fract(sin(dot(floor(wp0.xz),vec2(12.9,78.2)))*43758.5),fract(sin(dot(floor(wp0.xz),vec2(39.3,11.1)))*24634.6)); vMk=aMark; vTl=position.xz;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vMk; varying vec2 vTl;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float e=max(abs(vTl.x),abs(vTl.y)); float rim=smoothstep(.36,.47,e); diffuseColor.rgb=mix(diffuseColor.rgb,vMk.rgb,vMk.a*(.18+.70*rim)); totalEmissiveRadiance+=vMk.rgb*vMk.a*(.05+.42*rim); }') };
    const tl = this.tiles = new THREE.InstancedMesh(tg, tm, 64), m = new THREE.Matrix4(), A = new THREE.Color(0x9fb49f), B = new THREE.Color(0x3c6657), c = new THREE.Color(); for (let i = 0; i < 64; i++) { const x = i & 7, y = i >> 3, w = (x + y) & 1; m.makeRotationY((hash(i * 9.1) - .5) * .012); m.setPosition(x - 3.5, (hash(i * 3.7) - .5) * .012, 3.5 - y); tl.setMatrixAt(i, m); c.copy(w ? A : B); const h = (hash(i * 5.3) - .5); c.offsetHSL(h * .010, h * .03, h * .028); tl.setColorAt(i, c) } tl.receiveShadow = true; tl.castShadow = false; s.add(tl);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), new THREE.MeshStandardMaterial({ color: 0x0d0a0a, roughness: .8 })); under.rotation.x = -Math.PI / 2; under.position.y = -.075; under.receiveShadow = true; s.add(under);
    // буквы и цифры по краям
    const lt = canvas(1024, 1024, (x, w) => { x.fillStyle = '#d9a645'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 26px Commissioner, sans-serif'; const k = w / 9.2, o = w / 2; for (let i = 0; i < 8; i++) { const p = o + (i - 3.5) * k; x.fillText('abcdefgh'[i], p, o + 4.36 * k); x.fillText(String(8 - i), o - 4.36 * k, p); x.save(); x.translate(p, o - 4.36 * k); x.rotate(Math.PI); x.fillText('abcdefgh'[i], 0, 0); x.restore(); x.save(); x.translate(o + 4.36 * k, p); x.rotate(Math.PI); x.fillText(String(8 - i), 0, 0); x.restore() } }); const lm = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 9.2), new THREE.MeshStandardMaterial({ map: tex(lt, 1), transparent: true, roughness: .4, metalness: .6, depthWrite: false })); lm.rotation.x = -Math.PI / 2; lm.position.y = -.018; s.add(lm); this.letters = lm;
  }
  size(w, h, dpr) { this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix() }
  render() { this.r.render(this.scene, this.cam) }
}
export const sqPos = (i, v = new THREE.Vector3()) => v.set((i & 7) - 3.5, 0, 3.5 - (i >> 3));
