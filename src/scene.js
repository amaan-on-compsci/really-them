// A valley at dusk. Your house is close; the people you love are across from it.
// Telephone wires join them. One wire goes off into the dark, and nobody can see where.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Mesh, Group, Vector3, BufferGeometry,
  BufferAttribute, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry,
  IcosahedronGeometry, TubeGeometry, Curve, MeshLambertMaterial, MeshBasicMaterial, ShaderMaterial,
  HemisphereLight, DirectionalLight, Sprite, SpriteMaterial, CanvasTexture, AdditiveBlending,
  BackSide, DoubleSide, PCFShadowMap, Points, ExtrudeGeometry, Shape, SRGBColorSpace, NoToneMapping,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// ---------- land ----------
function height(x, z) {
  const knoll = 1.7 * Math.exp(-(x * x + (z - .5) * (z - .5)) / 15)
  const far = 7.4 * smooth(-7, -31, z) + 1.4 * Math.exp(-((x - 7) ** 2 + (z + 14) ** 2) / 16)
  const sides = 2.4 * smooth(7, 26, Math.abs(x + 1)) * smooth(6, -10, z)
  const roll = .45 * Math.sin(x * .42 + 1.3) * Math.cos(z * .33) + .22 * Math.sin(x * .95 + z * .7)
  const fore = -1.5 * smooth(3, 12, z)
  return knoll + far + sides + roll * smooth(0, 5, Math.hypot(x, z)) + fore
}
const ground = (x, z) => new Vector3(x, height(x, z), z)

// ---------- places ----------
const YOU = [0, 0]
export const SLOTS = [[6.6, -13.4], [-4.7, -13.6], [1.7, -19.4], [.5, -12.4], [7, -21.8], [-5.2, -21]]

const TIMES = {
  //         sky top     sky mid     horizon     fog         hemi up     hemi down   sun        hemi sun  land   window
  dusk:    ['#2c2b45', '#7c5068', '#eda06c', '#9c6660', '#b79ab0', '#5d463c', '#ffb27a', 1.5, 2.1, 1, 1],
  night:   ['#0d101c', '#1f2338', '#4d3a4a', '#1c1f30', '#5d6a94', '#1d1c26', '#8291c4', 1.0, .75, .8, 1],
  unknown: ['#0b0d17', '#171a2a', '#3a3548', '#23243a', '#55608a', '#1a1a26', '#7f8cc0', .85, .7, .7, .5],
  warm:    ['#252844', '#694a68', '#df8f68', '#7e5762', '#a68fb0', '#4b3a3a', '#ffa878', 1.35, 1.6, .95, 1.15],
  dawn:    ['#6f93a3', '#c9b49c', '#ffd49a', '#d3b08e', '#e6dcc8', '#80715a', '#ffdda6', 2.0, 2.7, 1.15, .6],
}

const VIEWS = {
  // portrait and landscape framings: camera position, look-at, fov
  open:    { p: [[-1.7, 4.3, 19.5], [1.0, 6.5, -9], 42], l: [[-2.8, 4.7, 15.5], [.9, 4.4, -9], 36] },
  home:    { p: [[4.4, 3.5, 12.2], [.15, 3.3, 0], 38], l: [[4.6, 3.5, 11.6], [-.2, 3.0, 0], 32] },
  close:   { p: [[3.4, 3.1, 9.2], [-.1, 3.15, 0], 38], l: [[3.8, 3.1, 9.4], [-.3, 2.8, 0], 32] },
  unknown: { p: [[3.6, 4.5, 5.6], [-10, 5.3, -3.4], 44], l: [[4.4, 4.6, 6.4], [-10, 4.4, -3.4], 38] },
  them:    { p: [[9.7, 6.1, -2.4], [6.35, 5.7, -13.4], 38], l: [[9.6, 6.1, -2.6], [6.3, 5.3, -13.4], 32] },
  family:  { p: [[.6, 14.5, 12.5], [1.0, 3.6, -13], 59], l: [[.4, 8.8, 7.2], [.9, 4.4, -13], 40] },
  keep:    { p: [[.2, 9.8, 18.5], [1.0, 5.6, -11], 58], l: [[-1.6, 5.6, 16], [.8, 4.7, -9], 38] },
}

function paint(g, hex, low = .55, jitter = 0) {      // vertex colour, darker towards the ground
  g = g.index ? g.toNonIndexed() : g
  g.computeBoundingBox()
  const { min, max } = g.boundingBox, n = g.attributes.position.count, c = new Color(hex), a = new Float32Array(n * 3)
  const j = 1 + (rnd() - .5) * jitter
  for (let i = 0; i < n; i++) {
    const t = (g.attributes.position.getY(i) - min.y) / Math.max(.001, max.y - min.y), k = mix(low, 1, smooth(0, .6, t)) * j
    a.set([c.r * k, c.g * k, c.b * k], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(a, 3)); g.deleteAttribute('uv')
  return g
}
const box = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y + h / 2, z)

function gable(w, h, d, over = .12) {
  const s = new Shape([[-w / 2 - over, 0], [0, h], [w / 2 + over, 0], [w / 2 + over, -.07], [0, h - .09], [-w / 2 - over, -.07]].map(p => ({ x: p[0], y: p[1] })))
  return new ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: false }).translate(0, 0, -d / 2 - over)
}
const gableEnd = (w, h, d) => {
  const s = new Shape([[-w / 2, 0], [0, h - .05], [w / 2, 0]].map(p => ({ x: p[0], y: p[1] })))
  return new ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
}

// One house. Walls and roof go into `solid`, panes of glass into `glass`.
function house(kind, wall, roof) {
  const solid = [], glass = [], W = 1.7, D = 1.35, H = 1.15
  const pane = (x, y, z, w = .34, h = .42, side = 0) => {
    const f = [box(w + .1, .05, .1, 0, -h / 2 - .06, 0), box(.028, h, .05, 0, -h / 2, .012), box(w, .028, .05, 0, -.014, .012),
      box(w + .08, .045, .07, 0, h / 2, 0), box(.045, h, .07, -w / 2 - .02, -h / 2, 0), box(.045, h, .07, w / 2 + .02, -h / 2, 0)]
    const g = [new PlaneGeometry(w, h, 6, 5).translate(0, 0, .015)]
    for (const q of g) { const v = q.attributes.position, a = new Float32Array(v.count * 3); for (let i = 0; i < v.count; i++) { const e = Math.abs(v.getX(i)) / (w / 2), k = mix(1, .62, smooth(.45, 1, e)) * mix(1.04, .8, smooth(-.5, .5, v.getY(i) / h)); a.set([k, k * mix(1, .86, e), k * mix(.98, .7, e)], i * 3) } q.setAttribute('color', new BufferAttribute(a, 3)) }
    for (const q of f) { if (side) q.rotateY(side); q.translate(x, y, z); solid.push(paint(q, '#4b3a34', 1)) }
    for (const q of g) { if (side) q.rotateY(side); q.translate(x, y, z); glass.push(q.toNonIndexed()) }
  }
  const door = (x, z, c) => {
    solid.push(paint(box(.42, .74, .06, x, 0, z), c, .6), paint(box(.54, .05, .22, x, 0, z + .1), '#8d7a68', 1), paint(box(.5, .05, .1, x, .74, z), '#4b3a34', 1))
  }
  if (kind === 'gable') {
    solid.push(paint(box(W, H, D, 0, 0, 0), wall, .5), paint(gableEnd(D, .72, W).rotateY(Math.PI / 2).translate(0, H, 0), wall, 1),
      paint(gable(D, .78, W).rotateY(Math.PI / 2).translate(0, H, 0), roof, .72), paint(box(.24, .72, .24, .5, H + .22, -.22), wall, .8), paint(box(.32, .07, .32, .5, H + .94, -.22), '#4b3a34', 1))
    pane(-.42, .66, D / 2 + .01); pane(.52, .66, D / 2 + .01); pane(W / 2 + .01, .66, .05, .36, .42, Math.PI / 2); door(.06, D / 2, roof)
  } else if (kind === 'flat') {
    solid.push(paint(box(W, 1.32, D, 0, 0, 0), wall, .5), paint(box(.8, .62, .8, -.36, 1.32, -.18), wall, .7))
    for (const [w, d, x, z] of [[W + .06, .09, 0, D / 2], [W + .06, .09, 0, -D / 2], [.09, D, W / 2, 0], [.09, D, -W / 2, 0]]) solid.push(paint(box(w, .2, d, x, 1.32, z), wall, 1))
    pane(-.46, .74, D / 2 + .01, .3, .48); pane(.48, .74, D / 2 + .01, .3, .48); pane(W / 2 + .01, .74, .05, .3, .48, Math.PI / 2); door(.02, D / 2, roof)
  } else {
    solid.push(paint(box(1.5, 1.0, 1.35, 0, 0, 0), wall, .5), paint(new ConeGeometry(1.22, .82, 4, 1).rotateY(Math.PI / 4).scale(1, 1, .92).translate(0, 1.4, 0), roof, .7),
      paint(box(1.62, .06, .5, 0, .98, .84), roof, 1), paint(box(.06, .98, .06, -.74, 0, 1.02), '#4b3a34', 1), paint(box(.06, .98, .06, .74, 0, 1.02), '#4b3a34', 1))
    pane(-.42, .56, .69, .32, .4); pane(.46, .56, .69, .32, .4); pane(.76, .56, 0, .32, .4, Math.PI / 2); door(.03, .675, roof)
  }
  return { solid: mergeGeometries(solid), glass: mergeGeometries(glass) }
}

// ---------- wires ----------
class Wire extends Curve {                           // hangs between posts under its own weight
  constructor(posts, sag = .06) {
    super(); this.posts = posts; this.sag = sag
    this.lens = posts.slice(1).map((p, i) => p.distanceTo(posts[i])); this.total = this.lens.reduce((a, b) => a + b, 0)
  }
  getPoint(t, out = new Vector3()) {
    let s = Math.min(.99999, Math.max(0, t)) * this.total, i = 0
    while (i < this.lens.length - 1 && s > this.lens[i]) s -= this.lens[i++]
    const u = s / this.lens[i]
    out.lerpVectors(this.posts[i], this.posts[i + 1], u); out.y -= 4 * u * (1 - u) * this.lens[i] * this.sag
    return out
  }
}
const wireMaterial = () => new ShaderMaterial({
  uniforms: { uHead: { value: -1 }, uTail: { value: .22 }, uOn: { value: 0 }, uTint: { value: new Color('#ffd08a') }, uInk: { value: new Color('#1b1720') }, uFog: { value: new Color() }, uDen: { value: .02 }, uPx: { value: .001 }, uT: { value: 0 }, uShake: { value: 0 } },
  vertexShader: `uniform float uPx,uT,uShake,uHead; varying float vT; varying float vD;
    void main(){ vT=uv.x; vec3 p=position; float span=sin(uv.x*3.14159);
      p.y+=sin(uT*1.1+uv.x*14.)*.012*span + sin(uT*46.+uv.x*60.)*uShake*.035*span;
      vec4 m=modelViewMatrix*vec4(p,1.); vD=-m.z;
      vec3 n=normalize(normalMatrix*normal); m.xyz+=n*max(.012, vD*uPx); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform float uHead,uTail,uOn,uDen; uniform vec3 uTint,uInk,uFog; varying float vT; varying float vD;
    void main(){ float b=uHead-vT; float g=b<0.?exp(-b*b*9000.):exp(-b/uTail*3.); g=max(g*step(-.5,uHead),uOn);
      float f=1.-exp(-uDen*uDen*vD*vD); vec3 c=mix(uInk,uFog,f); c=mix(c,uTint*(1.+.35*g),g*(1.-f*.55)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
})

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(255,240,215,.62)'); g.addColorStop(.38, 'rgba(255,205,140,.17)'); g.addColorStop(1, 'rgba(255,180,110,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t
}

export async function createScene(canvas, { still = false } = {}) {
  const breathe = () => new Promise(r => setTimeout(r, 0))
  const mark = n => performance.mark('valley ' + n)
  mark('start')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false
  const scene = new Scene(), camera = new PerspectiveCamera(42, 1, .1, 160)
  scene.fog = new FogExp2('#9c6660', .021)
  const hemi = new HemisphereLight(), sun = new DirectionalLight()
  sun.position.set(-15, 8.5, -3); sun.target.position.set(1, 2, -8); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 50 })
  scene.add(hemi, sun, sun.target)
  const glowMap = glowTexture()
  const glow = (size, color = '#ffb860') => { const s = new Sprite(new SpriteMaterial({ map: glowMap, color, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s }

  mark('renderer'); await breathe()
  // sky
  const skyU = { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, uStars: { value: 0 }, uT: { value: 0 } }
  const sky = new Mesh(new SphereGeometry(120, 32, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 v; uniform vec3 a,b,c; uniform float uStars,uT;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float y=v.y; float az=atan(v.x,-v.z);
        vec3 k=mix(c,b,smoothstep(-.02,.2,y)); k=mix(k,a,smoothstep(.13,.52,y));
        k+=c*.34*exp(-pow((az+.75)*1.5,2.))*exp(-pow((y-.06)*7.,2.));
        vec2 q=vec2(az*3.2+uT*.004,y*26.); float cl=n(q)*.6+n(q*2.3+4.)*.4; float band=smoothstep(.52,.86,cl)*smoothstep(.04,.13,y)*smoothstep(.46,.2,y);
        k=mix(k,mix(c,b,.35)*1.06,band*.42);
        vec2 g=vec2(az,y)*70.; vec2 id=floor(g); float r=h(id); vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
        float s=step(.965,r)*smoothstep(.09,.0,length(o))*(.6+.4*sin(uT*(.6+r)+r*90.)); k+=s*uStars*smoothstep(.1,.35,y);
        k+=(h(gl_FragCoord.xy)-.5)*.008;
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(sky)

  mark('sky'); await breathe()
  // land
  const land = new PlaneGeometry(84, 72, 128, 110).rotateX(-Math.PI / 2).translate(0, 0, -18), P = land.attributes.position
  const cols = new Float32Array(P.count * 3), grass = new Color('#6d6a42'), dry = new Color('#a07f4e'), dark = new Color('#3e4331'), tmp = new Color()
  const pathX = z => 1.05 + 1.5 * Math.sin(z * .32 + .4) * smooth(1.5, -4, z) + smooth(-3, -14, z) * 3.1
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), y = height(x, z); P.setY(i, y)
    const n = Math.sin(x * 1.7 + z * 2.3) * Math.sin(x * .6 - z * 1.1)
    tmp.copy(grass).lerp(dry, smooth(-.3, .9, n) * .55).lerp(dark, smooth(.1, 1, Math.sin(x * .5 + 2) * Math.cos(z * .41)) * .6)
    cols.set([tmp.r, tmp.g, tmp.b], i * 3)
  }
  land.setAttribute('color', new BufferAttribute(cols, 3)); land.computeVertexNormals()
  const landMat = new MeshLambertMaterial({ vertexColors: true })
  landMat.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;')
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; float hh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85); }
      float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float far=exp(-length(vViewPosition)*.045); vec2 w=vW.xz; float a=nn(w*vec2(9.,5.)+nn(w*2.)*3.), b=nn(w*vec2(34.,13.));
        diffuseColor.rgb*=1.+((a-.5)*.42+(b-.5)*.5)*far;
        float px=1.05+1.5*sin(w.y*.32+.4)*smoothstep(1.5,-4.,w.y)+smoothstep(-3.,-14.,w.y)*3.1;
        float d=abs(w.x-px)+(a-.5)*.22; float m=smoothstep(.34,.2,d)*smoothstep(2.2,.9,w.y)*smoothstep(-13.4,-12.,w.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.29,.16)*(.85+.35*b),m*.8); }`)
  }
  const terrain = new Mesh(land, landMat); terrain.receiveShadow = true; scene.add(terrain)

  // far ridges, one behind the other
  const ridges = []
  ;[[46, 9.5, 2.1, .52], [62, 14, 3.2, .7], [80, 20, 4.6, .86]].forEach(([R, y, amp, haze], k) => {
    const g = new PlaneGeometry(1, 1, 200, 1), q = g.attributes.position
    for (let i = 0; i <= 200; i++) {
      const a = -2.3 + 4.6 * i / 200, w = a * R, top = y + amp * (Math.sin(w * .05 + k * 2.1) + .45 * Math.sin(w * .13 + k) + .16 * Math.sin(w * .41 + k * 4))
      q.setXYZ(i, Math.sin(a) * R, top, -Math.cos(a) * R); q.setXYZ(i + 201, Math.sin(a) * R, -20, -Math.cos(a) * R)
    }
    const m = new Mesh(g, new MeshBasicMaterial({ fog: false, side: DoubleSide })); m.userData.haze = haze; ridges.push(m); scene.add(m)
  })

  mark('land'); await breathe()
  // houses
  const solidMat = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const place = (g, x, z, turn, s = 1) => g.scale(s, s, s).rotateY(turn).translate(x, height(x, z) - .06, z)
  const looks = [['gable', '#d9b592', '#7d4638'], ['flat', '#d8c3a0', '#4c6a68'], ['hip', '#c98f74', '#5c4440'], ['gable', '#b9b49c', '#4b5058'], ['flat', '#cfa07c', '#7d4638'], ['hip', '#d3bd97', '#6b4a3a']]
  const homes = [YOU, ...SLOTS].map(([x, z], i) => {
    const look = i === 0 ? ['gable', '#dcc09c', '#8a4c3a'] : looks[i - 1], turn = i === 0 ? .42 : -.28 + rnd() * .5, s = i === 0 ? 1.12 : 1.12
    const { solid, glass } = house(...look)
    const m = new Mesh(place(solid, x, z, turn, s), solidMat); m.castShadow = m.receiveShadow = true
    const mat = new MeshBasicMaterial({ color: '#2a2530', side: DoubleSide, vertexColors: true }), w = new Mesh(place(glass, x, z, turn, s), mat)
    const g = glow(5, '#ff9d45'); g.position.set(x + Math.sin(turn) * .9, height(x, z) + .55, z + Math.cos(turn) * 1.0)
    const pool = new Mesh(new PlaneGeometry(4.6, 3.6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: glowMap, color: '#ff9c48', transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
    pool.position.set(x + Math.sin(turn) * 1.6, 0, z + Math.cos(turn) * 1.6)
    { const q = pool.geometry.attributes.position; for (let k = 0; k < q.count; k++) q.setY(k, height(q.getX(k) + pool.position.x, q.getZ(k) + pool.position.z) + .05) }
    scene.add(m, w, g, pool)
    return { x, z, y: height(x, z), mat, g, pool, lit: i === 0 ? 1 : 0, now: i === 0 ? 1 : 0 }
  })

  mark('homes'); await breathe()
  // neighbours: always there, asleep or awake
  const solids = [], panes = [], sleepy = []
  const taken = [...SLOTS, YOU, [-7, -4], [0, -13]]
  for (let tries = 0; tries < 900 && solids.length < 30; tries++) {
    const x = mix(-17, 19, rnd()), z = mix(-32, -5, rnd())
    if (taken.some(([a, b]) => Math.hypot(a - x, (b - z) * .8) < 3.3) || Math.abs(x) + Math.max(0, -z) * .15 > 19 || Math.abs(x - pathX(z)) < 1.1) continue
    taken.push([x, z]); const k = looks[Math.floor(rnd() * 6)], h = house(...k), t = -.7 + rnd() * 1.4, s = mix(.72, 1, rnd())
    solids.push(place(h.solid, x, z, t, s)); (rnd() < .62 ? panes : sleepy).push(place(h.glass, x, z, t, s))
  }
  const town = new Mesh(mergeGeometries(solids), solidMat); town.castShadow = town.receiveShadow = true
  const awake = new Mesh(mergeGeometries(panes), new MeshBasicMaterial({ color: '#ffb45e', side: DoubleSide, vertexColors: true })), asleep = new Mesh(mergeGeometries(sleepy), new MeshBasicMaterial({ color: '#2a2530', side: DoubleSide, vertexColors: true }))
  scene.add(town, awake, asleep)

  mark('town'); await breathe()
  // trees
  const leaves = [], trunks = []
  const blob = (x, y, z, r, hex, low) => {
    const g = new SphereGeometry(r, 11, 8), q = g.attributes.position
    for (let i = 0; i < q.count; i++) { const a = q.getX(i) / r, b = q.getY(i) / r, c = q.getZ(i) / r, k = 1 + .07 * Math.sin(a * 5 + x) * Math.cos(c * 5 + z) + .05 * Math.sin(b * 7 + x); q.setXYZ(i, a * r * k, b * r * k * .9, c * r * k) }
    return paint(g.translate(x, y, z), hex, low, .22)
  }
  const tree = (x, z, s, kind) => {
    const y = height(x, z)
    if (kind < .4) { const g = new SphereGeometry(.36 * s, 12, 12), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) / (.36 * s) * .5 + .5, w = 1.25 * Math.pow(Math.max(0, 1 - t), .55) * Math.min(1, t * 5 + .35); q.setX(i, q.getX(i) * w); q.setZ(i, q.getZ(i) * w); q.setY(i, t * 2.5 * s) } g.computeVertexNormals(); leaves.push(paint(g.translate(x, y + .22 * s, z), '#46523c', .45, .3)) }
    else {
      const hex = kind < .8 ? '#6a6c3c' : '#96703c'
      for (const [a, b, c, r] of [[0, 1.3, 0, .66], [.42, 1.08, .12, .44], [-.42, 1.12, .1, .46], [.06, 1.12, .42, .42], [.1, 1.72, -.06, .42]]) leaves.push(blob(x + a * s, y + b * s, z + c * s, r * s, hex, .5))
    }
    trunks.push(paint(new CylinderGeometry(.05 * s, .085 * s, .95 * s, 6).translate(x, y + .38 * s, z), '#4b3a34', .7))
  }
  tree(-2.3, -.5, 1.25, .6); tree(-3.1, .7, .8, .2); tree(2.4, -2.2, .85, .7); tree(9.3, -13.6, 1.15, .6); tree(4.6, -14.6, .9, .1); tree(5.1, -15.2, 1.05, .2)
  for (let i = 0, n = 0; i < 900 && n < 74; i++) {
    const x = mix(-22, 23, rnd()), z = mix(-34, 1, rnd())
    if (taken.some(([a, b]) => Math.hypot(a - x, b - z) < 1.7) || Math.abs(x - pathX(z)) < .8 || (Math.abs(x) < 4 && z > -3.4)) continue
    tree(x, z, mix(.55, 1.15, rnd()), rnd()); n++
  }
  const leafMat = new MeshLambertMaterial({ vertexColors: true })
  leafMat.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;')
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; float h3(vec3 p){ return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*4375.85); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p=vW*13.; vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        float a=mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
        diffuseColor.rgb*=1.+(a-.5)*.75*exp(-length(vViewPosition)*.04); }`)
  }
  mark('trees'); await breathe()
  const wood = new Mesh(mergeGeometries(leaves), leafMat); wood.castShadow = wood.receiveShadow = true; scene.add(wood)
  // posts and wires
  const posts = trunks, POST = 3.1
  const post = (x, z, h = POST) => {
    const y = height(x, z)
    posts.push(paint(new CylinderGeometry(.045, .075, h, 6).translate(x, y + h / 2 - .1, z), '#4a3a33', .7), paint(box(.86, .07, .08, x, y + h - .42, z), '#4a3a33', 1))
    for (const o of [-.34, .34]) posts.push(paint(new CylinderGeometry(.03, .04, .12, 5).translate(x + o, y + h - .3, z), '#cdbb9e', 1))
    return new Vector3(x, y + h - .24, z)
  }
  const mast = (x, z) => { const y = height(x, z); posts.push(paint(new CylinderGeometry(.028, .034, 1.35, 6).translate(x, y + 2.0, z), '#4a3a33', 1), paint(box(.34, .05, .06, x, y + 2.52, z), '#4a3a33', 1)); return new Vector3(x, y + 2.62, z) }
  const roof = [YOU, ...SLOTS].map(p => mast(...p))
  const own = post(-1.75, 1.0, 3.3), hub = post(1.7, -5.2), mid = post(4.4, -9.4), west = post(-2.3, -9.3)
  const line = (o, ...pts) => pts.map((p, i) => p.clone().add(new Vector3(o * (i === 0 || i === pts.length - 1 ? .35 : 1), 0, 0)))
  const routes = [
    line(.34, roof[0], hub, mid, roof[1]), line(-.34, roof[0], hub, west, roof[2]), line(.14, roof[0], hub, mid, post(2.9, -14.6), roof[3]),
    line(-.14, roof[0], hub, roof[4]), line(.24, roof[0], hub, mid, post(7.9, -17.2), roof[5]), line(-.24, roof[0], hub, west, post(-6.6, -15.2), roof[6]),
  ]
  const dark1 = line(0, roof[0], own, post(-6.2, -.6), post(-11.6, -2.8), post(-17.6, -5.2), post(-24.4, -7.8), post(-32, -10.4), new Vector3(-44, 6.4, -14))
  const wires = [dark1, ...routes].map(pts => {
    const c = new Wire(pts), g = new TubeGeometry(c, 40 * (pts.length - 1), .001, 3, false), m = wireMaterial()
    // TubeGeometry samples by arc length only through getPointAt; plain t is what the light follows too
    const mesh = new Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return { curve: c, u: m.uniforms }
  })
  const poles = new Mesh(mergeGeometries(posts), solidMat); poles.castShadow = true; scene.add(poles)
  const spark = glow(1.5, '#ffd9a0'); spark.visible = false; scene.add(spark)

  mark('wires'); await breathe()
  // chimney smoke
  const N = 26, sm = new BufferGeometry(), sp = new Float32Array(N * 3), sd = new Float32Array(N)
  for (let i = 0; i < N; i++) { const h = homes[i < 14 ? 0 : 1]; const c = Math.cos(.42), s = Math.sin(.42); sp.set(i < 14 ? [h.x + (.5 * c - .22 * s) * 1.12, h.y + 2.3, h.z + (-.5 * s - .22 * c) * 1.12] : [h.x + .45, h.y + 2.3, h.z - .3], i * 3); sd[i] = (i % 14) / 14 }
  sm.setAttribute('position', new BufferAttribute(sp, 3)); sm.setAttribute('d', new BufferAttribute(sd, 1))
  const smU = { uT: { value: 0 }, uC: { value: new Color('#e6c9b4') }, uS: { value: 1 }, uMap: { value: glowMap }, uA: { value: .16 } }
  const smoke = new Points(sm, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smU,
    vertexShader: `attribute float d; uniform float uT,uS; varying float k; void main(){ k=fract(d+uT*.055); vec3 p=position; p.y+=k*2.3; p.x+=k*k*1.1+sin(k*7.+d*20.)*.13*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=uS*(.35+k*1.5)/-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 uC; uniform sampler2D uMap; uniform float uA; varying float k; void main(){ float a=texture2D(uMap,gl_PointCoord).a; gl_FragColor=vec4(uC,a*uA*smoothstep(0.,.12,k)*(1.-k));
      #include <colorspace_fragment>
    }` }))
  smoke.frustumCulled = false; scene.add(smoke)

  mark('smoke'); await breathe()
  // ---------- state ----------
  const conv = t => ({ c: t.slice(0, 7).map(h => new Color(h)), n: t.slice(7) })
  const light = conv(TIMES.dusk), T = Object.fromEntries(Object.entries(TIMES).map(([k, v]) => [k, conv(v)]))
  let to = T.dusk, view = 'open', W = 1, H = 1, portrait = true, lift = 0, dpr = 1
  const eye = { p: new Vector3(), a: new Vector3(), f: 40 }, from = { p: new Vector3(), a: new Vector3(), f: 40 }, goal = { p: new Vector3(), a: new Vector3(), f: 40 }
  let k = 1, dur = 2.6, path3 = null
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 }
  const moon = new Color('#8f96bd')
  let ghost = 0, shake = 0, shakeTo = 0, onLabels = null, run = null, darkOn = 0, darkTo = 0, darkHead = -1

  const aim = v => { const d = VIEWS[v][portrait ? 'p' : 'l']; goal.p.set(...d[0]); goal.a.set(...d[1]); goal.f = d[2] }
  function go(v, time, seconds = 2.6) {
    view = v; if (time) to = T[time]
    from.p.copy(eye.p); from.a.copy(eye.a); from.f = eye.f; aim(v); dur = still ? 0 : seconds; k = dur ? 0 : 1; path3 = null
    wake()
  }
  function size() {
    W = innerWidth; H = innerHeight; portrait = W / H < 1.05
    dpr = Math.min(devicePixelRatio || 1, portrait ? 2 : 1.75) * quality
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H
    // the words live low on a phone and to the left on a wide screen, so the view is shifted away from them
    camera.setViewOffset(W, H, portrait ? 0 : -W * .2, portrait ? H * .235 : 0, W, H)
    aim(view); if (k >= 1) { eye.p.copy(goal.p); eye.a.copy(goal.a); eye.f = goal.f }
    wake()
  }
  let quality = 1, slow = 0, last = 0, t0 = 0, raf = 0, frames = 0
  const ink = new Color(), v3 = new Vector3(), amber = new Color('#ffb65c'), off = new Color('#2a2530')

  function frame(now) {
    raf = 0
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; t0 += dt; frames++
    if (frames > 40 && frames < 400 && quality > .6) { slow = slow * .95 + dt * .05; if (slow > .024) { quality *= .8; slow = .016; frames = 41; size() } }
    // light of the hour
    const e = still ? 1 : 1 - Math.exp(-dt * 1.7)
    light.c.forEach((c, i) => c.lerp(to.c[i], e)); light.n = light.n.map((n, i) => mix(n, to.n[i], e))
    const [a, b, c, f, hu, hd, su] = light.c
    skyU.a.value.copy(a); skyU.b.value.copy(b); skyU.c.value.copy(c); skyU.uT.value = t0
    skyU.uStars.value = mix(skyU.uStars.value, to === T.dawn ? 0 : to === T.dusk || to === T.warm ? .35 : 1, e)
    scene.fog.color.copy(f); hemi.color.copy(hu); hemi.groundColor.copy(hd); sun.color.copy(su); hemi.intensity = light.n[0] * 1.25; sun.intensity = light.n[1]
    landMat.color.setScalar(light.n[2])
    ridges.forEach(m => m.material.color.copy(ink.copy(hd).multiplyScalar(.55)).lerp(ink.copy(f).lerp(c, .4), m.userData.haze))
    awake.material.color.copy(off).lerp(amber, .86 * light.n[3] * (to === T.unknown ? .35 : 1)); smU.uC.value.copy(f).lerp(hu, .5); smU.uT.value = t0
    // camera
    if (k < 1) k = Math.min(1, k + dt / dur)
    const s = k * k * k * (k * (k * 6 - 15) + 10)
    if (path3) { path3(s) } else { eye.p.lerpVectors(from.p, goal.p, s); eye.a.lerpVectors(from.a, goal.a, s) }
    eye.f = mix(from.f, goal.f, s)
    ptr.x += (ptr.tx - ptr.x) * .05; ptr.y += (ptr.ty - ptr.y) * .05
    camera.position.copy(eye.p); const reach = eye.p.distanceTo(eye.a)
    camera.position.x += ptr.x * reach * .035 + (still ? 0 : Math.sin(t0 * .16) * reach * .006); camera.position.y += -ptr.y * reach * .02 + (still ? 0 : Math.sin(t0 * .21) * reach * .004)
    camera.fov = eye.f; camera.lookAt(eye.a); camera.updateProjectionMatrix()
    smU.uS.value = H * dpr * 1.1
    // windows
    for (const h of homes) {
      h.now += (h.lit - h.now) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); const w = h.now * light.n[3]
      h.mat.color.copy(off).lerp(amber, Math.min(1, w)); h.g.material.opacity = .26 * w; h.pool.material.opacity = .42 * w
      h.g.visible = h.pool.visible = w > .01
    }
    // wires
    shake += (shakeTo - shake) * (1 - Math.exp(-dt * 6)); darkOn += (darkTo - darkOn) * (1 - Math.exp(-dt * 5))
    const px = 1.05 * Math.tan(eye.f * Math.PI / 360) * 2 / H * .62
    wires.forEach((w, i) => { w.u.uFog.value.copy(f); w.u.uDen.value = scene.fog.density; w.u.uPx.value = px; w.u.uT.value = still ? 0 : t0; w.u.uShake.value = i ? 0 : shake; w.u.uInk.value.copy(hd).multiplyScalar(.34); if (!i) { ghost += ((to === T.unknown ? 1 : 0) - ghost) * (1 - Math.exp(-dt * 1.5)); w.u.uInk.value.lerp(moon, ghost * .62) } })
    const D = wires[0].u
    if (darkTo || darkOn > .02) { darkHead = still ? .1 : 1.1 - ((t0 * .62) % 1.35); D.uTint.value.set('#ff9a6a'); D.uTail.value = .12; D.uHead.value = 1.1; D.uOn.value = darkOn * (.34 + (still ? 0 : .3 * Math.sin(t0 * 9))) ; D.uHead.value = darkOn > .05 ? darkHead : -1 } else if (ghost > .2 && !still) { D.uTint.value.set('#c7a6a0'); D.uTail.value = .16; D.uOn.value = 0; D.uHead.value = ((t0 * .22) % 1.5) } else { D.uHead.value = -1; D.uOn.value = 0 }
    if (run) {
      run.t = Math.min(1, run.t + dt / run.d); const q = run.t * run.t * (3 - 2 * run.t), u = wires[run.i + 1].u
      u.uHead.value = q * 1.0; u.uTail.value = .5; run.w.curve.getPoint(q, spark.position); spark.visible = run.t < 1; spark.scale.setScalar(1.3 + .25 * Math.sin(t0 * 14))
      if (run.t >= 1) { homes[run.i + 1].lit = 1; run.w.hold = 1; const r = run; run = null; r.done() }
    } else spark.visible = false
    wires.forEach((w, i) => { if (i && !(run && run.i === i - 1)) { const g = w.hold || 0; w.u.uOn.value += (g * .62 - w.u.uOn.value) * (1 - Math.exp(-dt * 2)); if (w.u.uHead.value > -1) w.u.uHead.value = w.u.uOn.value > .5 || !g ? -1 : w.u.uHead.value } })
    renderer.render(scene, camera)
    if (onLabels) onLabels(homes.slice(1).map(h => { v3.set(h.x, h.y + 2.55, h.z).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H } }))
    const moving = k < 1 || run || darkTo || Math.abs(to.n[0] - light.n[0]) > .004 || homes.some(h => Math.abs(h.now - h.lit) > .01) || wires.some((w, i) => i && Math.abs((w.hold || 0) * .62 - w.u.uOn.value) > .01)
    if (!still || moving) wake()
  }
  let started = false
  function wake() { if (started && !raf && !document.hidden) raf = requestAnimationFrame(frame) }
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake() })
  addEventListener('resize', size)
  if (!still && matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1 })
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.classList.remove('up') })

  size(); aim('open'); eye.p.copy(goal.p); eye.a.copy(goal.a); eye.f = goal.f; k = 1
  mark('state'); await breathe()
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera)
  mark('compiled'); await breathe()
  renderer.shadowMap.needsUpdate = true; started = true; last = performance.now(); frame(last); mark('first frame')

  return {
    go,
    ringing(on) { darkTo = on ? 1 : 0; shakeTo = on ? 1 : 0; wake() },
    // your own light goes out along the wire, and the camera goes with it
    ringBack(i = 0, seconds = 5.2) {
      return new Promise(done => {
        homes[i + 1].lit = 0; wires[i + 1].hold = 0
        run = { i, t: 0, d: still ? .01 : seconds, w: wires[i + 1], done }
        view = 'them'; to = T.warm; from.p.copy(eye.p); from.a.copy(eye.a); from.f = eye.f; aim('them'); k = still ? 1 : 0; dur = seconds + .9
        const lead = new Vector3(), over = new Vector3(3.4, 6.4, 1.2)
        path3 = still ? null : s => {
          const q = 1 - s; eye.p.set(0, 0, 0).addScaledVector(from.p, q * q * q).addScaledVector(over, 3 * q * q * s).addScaledVector(over, 3 * q * s * s * .55).addScaledVector(goal.p, 3 * q * s * s * .45 + s * s * s)
          const r = run ? run.t : 1; wires[i + 1].curve.getPoint(Math.min(1, r * r * (3 - 2 * r) + .06), lead)
          eye.a.lerpVectors(from.a, lead, smooth(0, .3, s)).lerp(goal.a, smooth(.62, 1, s))
        }
        wake()
      })
    },
    people(n) { homes.forEach((h, i) => { if (i) { h.lit = i <= n ? 1 : 0; wires[i].hold = i <= n ? 1 : 0; if (i > n) wires[i].u.uHead.value = -1 } }); wake() },
    light(i, sec = 1.8) { if (still) { homes[i + 1].lit = 1; wires[i + 1].hold = 1; wake(); return Promise.resolve() } return new Promise(done => { if (run) { homes[run.i + 1].lit = 1; run.w.hold = 1 } run = { i, t: 0, d: sec, w: wires[i + 1], done }; wake() }) },
    labels(fn) { onLabels = fn; wake() },
    picture() { renderer.render(scene, camera); return canvas },
    get ready() { return frames > 2 },
  }
}
