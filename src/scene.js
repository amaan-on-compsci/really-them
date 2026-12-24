// Tidal flats at low water. Your house stands on stilts close by; the people you love are across the sand.
// Telephone wires join them. One wire goes off into the fog, and nobody can see where.
// Fog is the unknown here: it closes in with the bad call and lifts as you ring back.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Mesh, Group, Vector3, BufferGeometry,
  BufferAttribute, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry,
  TubeGeometry, Curve, MeshLambertMaterial, ShaderMaterial, HemisphereLight, DirectionalLight,
  BackSide, DoubleSide, PCFShadowMap, Points, LineSegments, ExtrudeGeometry, Shape, NoToneMapping,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a + (b - a) * t
let seed = 11
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// ---------- places ----------
const YOU = [0, 0], FLOOR = 1.35, TOP = 4.25
const SLOTS = [[6.6, -13.4], [-4.7, -13.6], [1.7, -19.4], [.5, -12.4], [7, -21.8], [-5.2, -21]]

const WEATHER = {
  //        sky top     sky mid     horizon     fog         light up    light down  sun        up   sun  fog   wind  shut
  mist:    ['#a9c6c2', '#cfddd6', '#e2e6db', '#dbe2d8', '#ffffff', '#a8a48f', '#fff2d8', 2.0, 1.5, .034, .12, 0],
  squall:  ['#76827a', '#8b9488', '#a4a997', '#9aa08f', '#cfd3c0', '#77745f', '#dcd9b4', 1.7, .5, .066, 1, .45],
  closed:  ['#6c776e', '#8b9285', '#959a89', '#92988a', '#cfd3c0', '#77745f', '#dcd9b4', 1.65, .4, .07, 1, 1],
  gone:    ['#a7b0aa', '#b9c0b8', '#c6cbc1', '#c2c8be', '#e8ece6', '#8f8f82', '#ffffff', 1.7, .4, .058, .22, 0],
  lifting: ['#9cc3c6', '#c6dcd6', '#e8eadd', '#d9e3da', '#ffffff', '#a8a48f', '#fff0d2', 2.0, 1.9, .021, .08, 0],
  clear:   ['#84bcc6', '#b6d8d6', '#ecedde', '#d6e4dc', '#ffffff', '#aca68e', '#ffefcc', 2.0, 2.3, .015, .04, 0],
  noon:    ['#74b3c1', '#aed5d4', '#f0eedc', '#d9e6dc', '#ffffff', '#b0a98f', '#ffeec8', 2.05, 2.6, .010, .03, 0],
}

const VIEWS = {
  // portrait and landscape framings: camera position, look-at, fov
  open:    { p: [[-1.9, 2.5, 23.5], [.9, 7.5, -9], 42], l: [[-2.8, 2.4, 17.5], [.9, 5.3, -9], 36] },
  home:    { p: [[4.4, 2.7, 13], [.15, 3.7, 0], 38], l: [[4.6, 2.7, 12.6], [-.2, 2.9, 0], 33] },
  close:   { p: [[3.4, 2.3, 11.6], [.3, 3.6, 0], 39], l: [[3.8, 2.3, 11], [-.3, 2.9, 0], 33] },
  gone:    { p: [[3.6, 3.4, 6.8], [-10, 5.1, -3.4], 46], l: [[2.2, 3.3, 4.6], [-10, 4.1, -3.4], 40] },
  them:    { p: [[9.9, 2.9, -1.4], [6.4, 4.1, -13.4], 38], l: [[10.2, 2.9, -1.6], [6.3, 3.2, -13.4], 33] },
  family:  { p: [[.6, 15, 11.5], [1.0, 1.4, -13], 59], l: [[.4, 8.6, 6.8], [-.2, 1.6, -13], 50] },
  keep:    { p: [[.2, 8.4, 17.5], [1.0, 3.8, -11], 58], l: [[-1.6, 5.4, 16], [-.6, 3.0, -9], 47] },
}

function paint(g, hex, low = .7, jitter = 0) {       // vertex colour, a little darker towards the bottom
  g = g.index ? g.toNonIndexed() : g
  g.computeBoundingBox()
  const { min, max } = g.boundingBox, n = g.attributes.position.count, c = new Color(hex), a = new Float32Array(n * 3)
  const j = 1 + (rnd() - .5) * jitter
  for (let i = 0; i < n; i++) {
    const t = (g.attributes.position.getY(i) - min.y) / Math.max(.001, max.y - min.y), k = mix(low, 1, smooth(0, .7, t)) * j
    a.set([c.r * k, c.g * k, c.b * k], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(a, 3)); g.deleteAttribute('uv')
  return g
}
const box = (w, h, d, x, y, z) => new BoxGeometry(w, h, d).translate(x, y + h / 2, z)
const prism = (pts, d) => new ExtrudeGeometry(new Shape(pts.map(p => ({ x: p[0], y: p[1] }))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
const WOOD = '#5b5a4f', WHITE = '#efeadb', PANE = '#24363a'

// One house on stilts. Every kind has its own outline, so nobody needs a lit window to know whose it is.
function house(kind) {
  const out = [], add = (g, c, low, j) => out.push(paint(g, c, low, j)), F = FLOOR
  const stilts = (w, d) => {
    for (const x of [-w / 2 + .12, w / 2 - .12]) for (const z of [-d / 2 + .12, d / 2 - .12]) add(new CylinderGeometry(.05, .06, F, 7).translate(x, F / 2, z), WOOD, .55)
    const run = w - .24, len = Math.hypot(run, F - .3), a = Math.atan2(F - .3, run)
    for (const s of [1, -1]) add(new BoxGeometry(len, .045, .035).rotateZ(a * s).translate(0, F / 2, d / 2 - .1), WOOD, .8)
    add(box(w + .34, .08, d + .7, 0, F - .08, .18), '#8f8a76', .9)
    for (let x = -w / 2 - .12; x < w / 2 + .2; x += (w + .24) / 5) if (Math.abs(x - .06) > .3) add(box(.035, .27, .035, x, F, d / 2 + .5), WOOD, 1)
    add(box(w * .32, .035, .04, -w * .34 - .06, F + .25, d / 2 + .5), WOOD, 1); add(box(w * .3, .035, .04, w * .36 + .06, F + .25, d / 2 + .5), WOOD, 1)
    for (const x of [-.12, .24]) add(new BoxGeometry(.04, F * 1.12, .04).rotateX(-.42).translate(x, F / 2 - .02, d / 2 + .8), WOOD, .8)     // ladder
    for (let i = 1; i < 6; i++) add(box(.36, .035, .05, .06, i * F / 6, d / 2 + 1.03 - i * .078), WOOD, 1)
  }
  const boards = (w, h, d, c) => { for (let x = -w / 2 + .11; x < w / 2; x += .17) add(box(.022, h, .02, x, F, d / 2 + .005), c, .8); for (let z = -d / 2 + .11; z < d / 2; z += .17) { add(box(.02, h, .022, w / 2 + .005, F, z), c, .8); add(box(.02, h, .022, -w / 2 - .005, F, z), c, .8) } }
  const pane = (x, y, z, w = .34, h = .4, side = 0) => { for (const [g, c] of [[box(w + .12, h + .12, .05, 0, -h / 2 - .06, 0), WHITE], [box(w, h, .05, 0, -h / 2, .012), PANE], [box(.03, h, .05, 0, -h / 2, .02), WHITE], [box(w, .03, .05, 0, -.015, .02), WHITE], [box(w + .2, .045, .13, 0, -h / 2 - .1, .02), WHITE]]) { if (side) g.rotateY(side); add(g.translate(x, F + y, z), c, 1) } }
  const door = (x, z, c) => { add(box(.5, .88, .05, x, F, z), WHITE, 1); add(box(.4, .82, .06, x, F, z + .01), c, .85); add(new SphereGeometry(.026, 8, 6).translate(x + .13, F + .4, z + .06), WHITE, 1) }
  const pipe = (x, y, z) => { add(new CylinderGeometry(.06, .06, .6, 9).translate(x, y + .3, z), '#3a4748', .8); add(new CylinderGeometry(.11, .11, .05, 9).translate(x, y + .62, z), '#3a4748', 1) }
  if (kind === 'red') {                              // yours: barn roof, red boards
    const w = 1.8, h = 1.05, d = 1.4, r = [[-w / 2, 0], [-w / 2 + .3, .52], [0, .82], [w / 2 - .3, .52], [w / 2, 0]]
    stilts(w, d); add(box(w, h, d, 0, F, 0), '#cc3f26'); add(prism(r, d), '#cc3f26', 1); boards(w, h, d, '#a83019')
    for (let i = 0; i < 4; i++) { const [a, b] = [r[i], r[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); add(new BoxGeometry(l + .1, .07, d + .3).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .04, 0), WHITE, .92) }
    for (const g of out.slice(-4)) g.translate(0, F + h, 0); out[out.findIndex(g => g.boundingBox && g.boundingBox.min.y === 0 && g.boundingBox.max.y > .8 && g.boundingBox.max.y < .83)]?.translate(0, F + h, 0)
    pane(-.52, .56, d / 2 + .01); pane(.6, .56, d / 2 + .01, .3); pane(w / 2 + .01, .56, 0, .36, .4, Math.PI / 2); pane(0, h + .36, d / 2 + .01, .26, .26); door(.06, d / 2, '#efeadb'); pipe(.5, F + h + .5, -.3)
  } else if (kind === 'arch') {                      // a yellow barrel
    const w = 1.7, h = .62, d = 1.5, r = w / 2; stilts(w, d); add(box(w, h, d, 0, F, 0), '#e2b534')
    add(new CylinderGeometry(r, r, d, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, .98, 1).translate(0, F + h, 0), '#e2b534', 1)
    for (const z of [-d / 2 - .02, 0, d / 2 + .02]) add(new TubeGeometry(new Arc(r + .03), 26, .045, 5, false).translate(0, F + h, z), WHITE, 1)
    boards(w, h, d, '#c79a1f'); pane(-.5, .5, d / 2 + .01, .28, .36); pane(.55, .5, d / 2 + .01, .28, .36); add(new CylinderGeometry(.17, .17, .05, 20).rotateX(Math.PI / 2).translate(.05, F + 1.12, d / 2 + .02), WHITE, 1); add(new CylinderGeometry(.12, .12, .06, 20).rotateX(Math.PI / 2).translate(.05, F + 1.12, d / 2 + .025), PANE, 1); door(.05, d / 2, '#1f5a63'); pipe(-.45, F + h + .62, -.35)
  } else if (kind === 'tower') {                     // a green lookout
    const w = 1.2, h = 1.75, d = 1.2; stilts(w + .2, d + .1); add(box(w, h, d, 0, F, 0), '#2c8078'); boards(w, h, d, '#216660'); add(box(w + .24, .07, d + .24, 0, F + h, 0), WHITE, 1); add(new ConeGeometry(1.0, .7, 4, 1).rotateY(Math.PI / 4).translate(0, F + h + .42, 0), '#1f3438', .9)
    pane(-.28, 1.3, d / 2 + .01, .3, .4); pane(.28, 1.3, d / 2 + .01, .3, .4); pane(w / 2 + .01, 1.3, 0, .5, .4, Math.PI / 2); door(.04, d / 2, '#efeadb')
  } else if (kind === 'shed') {                      // black tar, orange door, one slanted roof
    const w = 1.9, d = 1.3; stilts(w, d); add(prism([[-w / 2, 0], [-w / 2, .8], [w / 2, 1.35], [w / 2, 0]], d).translate(0, F, 0), '#2a3335', .9); boards(w, .8, d, '#1c2425'); add(new BoxGeometry(w + .34, .07, d + .3).rotateZ(Math.atan2(.55, w)).translate(0, F + 1.12, 0), '#aab0a4', 1)
    pane(-.56, .46, d / 2 + .01, .34, .3); pane(.62, .56, d / 2 + .01, .36, .42); door(.05, d / 2, '#dc6428'); pipe(.6, F + 1.2, -.3)
  } else if (kind === 'pink') {                      // two flat boxes and a roof terrace
    const w = 1.8, h = 1.0, d = 1.35; stilts(w, d); add(box(w, h, d, 0, F, 0), '#dd998c'); boards(w, h, d, '#c98377'); add(box(w + .16, .08, d + .16, 0, F + h, 0), WHITE, 1); add(box(.85, .72, .8, -.4, F + h, -.2), '#dd998c'); add(box(1.0, .07, .95, -.4, F + h + .72, -.2), WHITE, 1)
    for (const x of [.15, .5, .85]) add(box(.03, .3, .03, x, F + h, d / 2), WHITE, 1); add(box(.8, .03, .03, .5, F + h + .3, d / 2), WHITE, 1)
    pane(-.5, .54, d / 2 + .01); pane(.58, .54, d / 2 + .01); pane(-.4, h + .4, .21, .3, .3); door(.04, d / 2, '#8c342d')
  } else {                                           // blue and white stripes, steep roof
    const w = 1.4, h = 1.0, d = 1.4; stilts(w, d); add(box(w, h, d, 0, F, 0), WHITE); add(prism([[-w / 2, 0], [0, 1.0], [w / 2, 0]], d).translate(0, F + h, 0), WHITE, 1)
    for (let x = -w / 2 + .1; x < w / 2; x += .28) { const t = h + 1.0 - Math.abs(x) * 2 / w; add(box(.14, t - .08, .02, x, F, d / 2 + .008), '#2b6a8c', .95) } for (let z = -d / 2 + .1; z < d / 2; z += .28) add(box(.02, h, .14, w / 2 + .008, F, z), '#2b6a8c', .95)
    for (const s of [1, -1]) add(new BoxGeometry(1.32, .07, d + .3).rotateZ(-s * Math.atan2(1.0, w / 2)).translate(s * w / 4 + s * .02, F + h + .54, 0), '#24485c', .95)
    pane(-.42, .52, d / 2 + .02, .24, .34); pane(0, h + .32, d / 2 + .02, .26, .26); door(.14, d / 2 + .01, '#cc3f26')
  }
  return mergeGeometries(out)
}
class Arc extends Curve { constructor(r) { super(); this.r = r } getPoint(t, o = new Vector3()) { const a = Math.PI * t; return o.set(Math.cos(a) * this.r, Math.sin(a) * this.r * .98, 0) } }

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
const FOGGED = `float fogged(float d,float den){ return 1.-exp(-den*den*d*d); }`
const wireMaterial = () => new ShaderMaterial({
  uniforms: { uHead: { value: -1 }, uTail: { value: .5 }, uOn: { value: 0 }, uBump: { value: 0 }, uTint: { value: new Color('#d8412a') }, uInk: { value: new Color('#1b3035') }, uFog: { value: new Color() }, uDen: { value: .02 }, uPx: { value: .001 }, uT: { value: 0 }, uShake: { value: 0 }, uShut: { value: 0 } },
  vertexShader: `uniform float uPx,uT,uShake,uHead,uBump; varying float vT; varying float vD;
    void main(){ vT=uv.x; vec3 p=position; float span=sin(uv.x*3.14159);
      p.y+=sin(uT*1.1+uv.x*14.)*.014*span + (sin(uT*41.+uv.x*70.)+.6*sin(uT*67.+uv.x*131.))*uShake*.05*smoothstep(0.,.03,uv.x);
      vec4 m=modelViewMatrix*vec4(p,1.); vD=-m.z; float b=(uv.x-uHead)*34.; float lump=uHead>-.5?exp(-b*b)*uBump:0.;
      vec3 n=normalize(normalMatrix*normal); m.xyz+=n*max(.014, vD*uPx)*(1.+lump+uShake*1.1); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform float uHead,uTail,uOn,uDen,uShut; uniform vec3 uTint,uInk,uFog; varying float vT; varying float vD; ${FOGGED}
    void main(){ float b=uHead-vT; float g=b<0.?exp(-b*b*9000.):exp(-b/uTail*1.2); g=max(g*step(-.5,uHead),uOn);
      vec3 c=mix(uInk,uTint,clamp(g,0.,1.)); gl_FragColor=vec4(mix(c,uFog,max(fogged(vD,uDen)*(1.-.75*g),uShut*smoothstep(13.,20.,vD))),1.);
      #include <colorspace_fragment>
    }`,
})
const flagMaterial = hex => new ShaderMaterial({
  side: DoubleSide, uniforms: { uUp: { value: 0 }, uC: { value: new Color(hex) }, uFog: { value: new Color() }, uDen: { value: .02 }, uT: { value: 0 }, uWind: { value: 0 }, uLight: { value: 1 }, uDrain: { value: 0 } },
  vertexShader: `uniform float uUp,uT,uWind; varying vec2 vU; varying float vD,vS;
    void main(){ vU=uv; vec3 p=position; float w=uv.x*6.-uT*(3.+uWind*9.); float a=uv.x*(.05+.05*uWind); p.z+=sin(w)*a*1.6; p.y+=cos(w*.8)*a*.5-uv.x*.05*(1.-uWind); p.y+=mix(-1.25,0.,uUp); vS=cos(w);
      vec4 m=modelViewMatrix*vec4(p,1.); vD=-m.z; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 uC,uFog; uniform float uDen,uUp,uLight,uDrain; varying vec2 vU; varying float vD,vS; ${FOGGED}
    void main(){ if(uUp<.02||vU.x>1.-.34*(1.-abs(2.*vU.y-1.))) discard; vec3 c=mix(uC,vec3(dot(uC,vec3(.3,.55,.15))*1.5),uDrain)*(1.+.14*vS)*uLight; gl_FragColor=vec4(mix(c,uFog,fogged(vD,uDen)*.8),1.);
      #include <colorspace_fragment>
    }`,
})

export async function createScene(canvas, { still = false } = {}) {
  const breathe = () => new Promise(r => setTimeout(r, 0))
  const mark = n => performance.mark('shore ' + n)
  mark('start')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.shadowMap.autoUpdate = false
  const scene = new Scene(), camera = new PerspectiveCamera(42, 1, .1, 420)
  scene.fog = new FogExp2('#dbe2d8', .034)
  const hemi = new HemisphereLight(), sun = new DirectionalLight()
  sun.position.set(-9, 17, 5); sun.target.position.set(1, 0, -9); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 50 })
  scene.add(hemi, sun, sun.target)
  // still water: everything has a twin upside down below the ground, seen through the wet places
  const under = new Group(); under.scale.y = -1; scene.add(under)
  const stand = (g, mat, shade = true) => { const m = new Mesh(g, mat), t = new Mesh(g, mat); m.castShadow = m.receiveShadow = shade; under.add(t); scene.add(m); return m }

  mark('renderer'); await breathe()
  const skyU = { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, uT: { value: 0 }, uWind: { value: 0 } }
  scene.add(new Mesh(new SphereGeometry(300, 32, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: `varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 v; uniform vec3 a,b,c; uniform float uT,uWind;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float y=abs(v.y); float az=atan(v.x,-v.z);
        vec3 k=mix(c,b,smoothstep(0.,.2,y)); k=mix(k,a,smoothstep(.14,.6,y));
        vec2 q=vec2(az*2.2+uT*(.004+.05*uWind),y*13.); float cl=n(q)*.55+n(q*2.1+4.)*.3+n(q*4.6+9.)*.15;
        k=mix(k,c*1.02,smoothstep(.5,.85,cl)*smoothstep(.05,.2,y)*.55*(1.-uWind)); k*=1.-uWind*.13*smoothstep(.42,.75,cl);
        k+=(h(gl_FragCoord.xy)-.5)*.008; gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  })))

  mark('sky'); await breathe()
  // the flats: sand bars, and shallow water between them
  const shut = { value: 0 }, SHUT = s => s.replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,uShut*smoothstep(13.,20.,vFogDepth));')
  const wet = { uShut: shut, uT: { value: 0 }, uWind: { value: 0 }, uWater: { value: new Color('#9dbab1') } }
  const flatMat = new MeshLambertMaterial({ transparent: true })
  flatMat.onBeforeCompile = q => {
    Object.assign(q.uniforms, wet)
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;')
    q.fragmentShader = SHUT(q.fragmentShader).replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uT,uWind,uShut; uniform vec3 uWater;
      float hh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85); }
      float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 w=vW.xz; float dist=length(vViewPosition), near=exp(-dist*.05), graze=1.-abs(normalize(cameraPosition-vW).y);
        vec2 e=w+vec2(nn(w*.35)*3.2,nn(w*.35+7.)*2.2);
        float bar=nn(e*vec2(.085,.21)+3.)*.62+nn(e*vec2(.21,.5))*.26+nn(e*vec2(.7,1.7))*.12;
        bar-=.2*exp(-dot((w-vec2(-.2,2.6))*vec2(.3,.42),(w-vec2(-.2,2.6))*vec2(.3,.42)))+.16*exp(-dot((w-vec2(6.6,-10.8))*.4,(w-vec2(6.6,-10.8))*.4));
        bar+=.07;
        float sand=smoothstep(.475,.515,bar), dry=smoothstep(.5,.62,bar);
        float rip=sin(w.y*13.+nn(w*vec2(.9,1.6))*9.+w.x*.7)*.5+.5, grain=nn(w*vec2(46.,46.));
        vec3 s=mix(vec3(.30,.265,.195),vec3(.53,.465,.34),dry); s*=1.+((rip-.5)*.26+(grain-.5)*.3)*near;
        float wav=nn(vec2(w.x*1.1+uT*(.25+uWind*2.),w.y*5.+uT*.2))*.6+nn(vec2(w.x*3.-uT*(.2+uWind*3.),w.y*13.))*.4;
        float a=mix(.9,.52,smoothstep(.45,1.,graze)); a=clamp(a+smoothstep(.6,.8,wav)*.22+uWind*(.34+.5*smoothstep(.35,.7,wav)),0.,.97);
        vec3 sea=uWater*(1.+(wav-.5)*(.12+.45*uWind));
        float edge=smoothstep(.455,.475,bar)*(1.-sand);
        diffuseColor.rgb=mix(mix(sea,vec3(.34,.33,.27),edge*.35),s,sand); diffuseColor.a=mix(a,1.,sand); }`)
  }
  const flats = new Mesh(new PlaneGeometry(700, 420, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -120), flatMat); flats.receiveShadow = true; flats.renderOrder = 1; scene.add(flats)

  mark('land'); await breathe()
  // a house you haven't reached yet is only a pale shape. It gains its colour when somebody answers.
  const woke = v => {
    const u = { value: v }, m = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
    m.onBeforeCompile = q => { q.uniforms.uWoke = u; q.uniforms.uShut = shut; q.fragmentShader = SHUT(q.fragmentShader).replace('#include <common>', '#include <common>\nuniform float uWoke,uShut;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float l=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(mix(vec3(l),vec3(.52,.56,.53),.62),diffuseColor.rgb,uWoke); }') }
    m.customProgramCacheKey = () => 'woke'; return { m, u }
  }
  const pennant = () => { const w = 1.0, h = .5; return new PlaneGeometry(w, h, 14, 1).translate(w / 2, 0, 0) }
  const KINDS = ['red', 'arch', 'tower', 'stripes', 'shed', 'pink', 'red'], FLAGS = ['#cc3f26', '#1f5a63', '#e2b534', '#cc3f26', '#dc6428', '#2b6a8c', '#2c8078'], poles = []
  const solid = woke(1), all = []
  const homes = [YOU, ...SLOTS].map(([x, z], i) => {
    const kind = i === 6 ? 'tower' : KINDS[i], turn = i === 0 ? .36 : i === 1 ? .3 : -.3 + rnd() * .6, mat = woke(i ? 0 : 1), s = 1.1
    stand(house(kind).scale(i === 6 ? -s : s, s, s).rotateY(turn).translate(x, 0, z), mat.m)
    // a flag goes up when somebody is home. It flies clear of the wires, so both can be read.
    const side = i ? -1 : 1, fy = FLOOR + (i ? 3.5 : 2.5), fx = x + side * Math.cos(turn) * 1.3, fz = z - side * Math.sin(turn) * 1.3 + .5
    poles.push(paint(new CylinderGeometry(.022, .03, fy, 6).translate(fx, fy / 2 + .28, fz), WHITE, .9))
    const fm = flagMaterial(FLAGS[i]), fl = stand(pennant().rotateY(.35).translate(fx, fy, fz), fm, false); fl.frustumCulled = false
    return { x, z, mat, flag: fm.uniforms, lit: i === 0 ? 1 : 0, now: i === 0 ? 1 : 0 }
  })

  mark('homes'); await breathe()
  // neighbours you don't know: only pale shapes, and no flag
  const far = []
  for (const [x, z, k] of [[-15, -30, 'arch'], [15.5, -33, 'pink'], [-10.5, -38, 'shed'], [21, -24, 'tower'], [-20, -19, 'stripes'], [3.5, -41, 'red']]) far.push(house(k).rotateY(-.4 + rnd() * .8).translate(x, 0, z))

  mark('neighbours'); await breathe()
  // posts and wires
  const post = (x, z, h = 4.75) => {
    const lean = (rnd() - .5) * .035
    poles.push(...[paint(new CylinderGeometry(.05, .085, h, 7).translate(0, h / 2, 0), '#4a4c43', .5), paint(box(1.0, .08, .08, 0, h - .46, 0), '#4a4c43', 1), ...[-.38, .38].map(o => paint(new CylinderGeometry(.035, .045, .14, 6).translate(o, h - .31, 0), WHITE, 1))].map(g => g.rotateZ(lean).translate(x, 0, z)))
    return new Vector3(x - Math.sin(lean) * h, h - .24, z)
  }
  const mast = (x, z) => { poles.push(paint(new CylinderGeometry(.03, .036, 1.5, 6).translate(x, TOP - .7, z), '#4a4c43', 1), paint(box(.36, .05, .06, x, TOP - .06, z), '#4a4c43', 1)); return new Vector3(x, TOP + .02, z) }
  const roof = [YOU, ...SLOTS].map(p => mast(...p))
  const own = post(-2.5, .9, 4.95), hub = post(1.7, -5.2), mid = post(4.4, -9.4), west = post(-2.3, -9.3)
  const line = (o, ...pts) => pts.map((p, i) => p.clone().add(new Vector3(o * (i === 0 || i === pts.length - 1 ? .35 : 1), 0, 0)))
  const routes = [
    line(.36, roof[0], hub, mid, roof[1]), line(-.36, roof[0], hub, west, roof[2]), line(.14, roof[0], hub, mid, post(2.9, -14.6), roof[3]),
    line(-.14, roof[0], hub, roof[4]), line(.25, roof[0], hub, mid, post(7.9, -17.2), roof[5]), line(-.25, roof[0], hub, west, post(-6.6, -15.2), roof[6]),
  ]
  const astray = line(0, roof[0], own, post(-7.0, -.7), post(-12.4, -2.8), post(-18.4, -5.2), post(-25.4, -7.8), post(-33, -10.4), new Vector3(-46, 4.6, -15))
  const wires = [astray, ...routes].map(pts => {
    const c = new Wire(pts), g = new TubeGeometry(c, 46 * (pts.length - 1), .001, 4, false), m = wireMaterial()
    const mesh = stand(g, m, false); mesh.frustumCulled = false; under.children[under.children.length - 1].frustumCulled = false; return { curve: c, u: m.uniforms }
  })
  // the far houses stay pale; everything that is always yours keeps its colour
  const pale = woke(.22); all.push(pale); stand(mergeGeometries(far), pale.m, false); stand(mergeGeometries(poles), solid.m)

  mark('wires'); await breathe()
  // stove smoke, and rain that comes only with the bad call
  const N = 14, sm = new BufferGeometry(), sp = new Float32Array(N * 3), sd = new Float32Array(N)
  for (let i = 0; i < N; i++) { const c = Math.cos(.36), s = Math.sin(.36); sp.set([(.5 * c - .3 * s) * 1.1, 3.95, (-.5 * s - .3 * c) * 1.1], i * 3); sd[i] = i / N }
  sm.setAttribute('position', new BufferAttribute(sp, 3)); sm.setAttribute('d', new BufferAttribute(sd, 1))
  const smU = { uT: { value: 0 }, uC: { value: new Color() }, uS: { value: 1 }, uWind: { value: 0 } }
  const smoke = new Points(sm, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: smU,
    vertexShader: `attribute float d; uniform float uT,uS,uWind; varying float k; void main(){ k=fract(d+uT*.07); vec3 p=position; p.y+=k*(1.9-uWind); p.x+=k*k*(1.1+uWind*3.)+sin(k*7.+d*20.)*.12*k; vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=uS*(.22+k*1.1)/-m.z; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 uC; varying float k; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uC,pow(max(0.,1.-r),1.6)*.42*smoothstep(0.,.1,k)*(1.-k));
      #include <colorspace_fragment>
    }` }))
  smoke.frustumCulled = false; smoke.renderOrder = 2; scene.add(smoke)
  const R = 420, rg = new BufferGeometry(), rp = new Float32Array(R * 6), re = new Float32Array(R * 2)
  for (let i = 0; i < R; i++) { const x = mix(-9, 9, rnd()), y = rnd() * 12, z = -1.5 - rnd() * 13; rp.set([x, y, z, x, y, z], i * 6); re[i * 2 + 1] = 1 }
  rg.setAttribute('position', new BufferAttribute(rp, 3)); rg.setAttribute('e', new BufferAttribute(re, 1))
  const rnU = { uT: { value: 0 }, uWind: { value: 0 } }
  const rain = new LineSegments(rg, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: rnU,
    vertexShader: `attribute float e; uniform float uT; varying float vE; void main(){ vE=e; vec3 p=position; float y=mod(p.y-uT*(15.+p.z*.35),12.)-6.; p.y=y+e*.62; p.x+=-y*.3-e*.19*-1.; gl_Position=projectionMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uWind; varying float vE; void main(){ gl_FragColor=vec4(.16,.2,.18,uWind*.3*vE); }` }))
  rain.frustumCulled = false; rain.renderOrder = 3; scene.add(rain)

  mark('weather'); await breathe()
  // ---------- state ----------
  const conv = t => ({ c: t.slice(0, 7).map(h => new Color(h)), n: t.slice(7) })
  const light = conv(WEATHER.mist), T = Object.fromEntries(Object.entries(WEATHER).map(([k, v]) => [k, conv(v)]))
  let to = T.mist, slowly = 0, view = 'open', W = 1, H = 1, portrait = true, dpr = 1
  const eye = { p: new Vector3(), a: new Vector3(), f: 40 }, from = { p: new Vector3(), a: new Vector3(), f: 40 }, goal = { p: new Vector3(), a: new Vector3(), f: 40 }
  let k = 1, dur = 2.6, path3 = null
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 }
  let ghost = 0, shake = 0, badTo = 0, onLabels = null, run = null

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
  let quality = 1, last = 0, t0 = 0, raf = 0, frames = 0, sum = 0, count = 0, before = 0, settled = false
  // An old phone gets a softer picture, then a still one. The words and buttons must never wait for the scenery.
  function rest() { still = true; quality = .6; if (k < 1) k = .999; if (run) run.d = .01; size() }
  function keepUp(gap) {
    if (still || settled || frames < 6 || gap > 1.5) return
    sum += gap; count++
    if (sum < .7 || count < 3) return
    const avg = sum / count; sum = count = 0
    if (avg < .027) { before = 0; return }
    if (avg > .11) return rest()
    if (before && avg > before * .9) {               // softer didn't help: it's a phone that runs at 30, or one that can't
      if (avg < .045) { quality = 1; settled = true; size() } else rest()
      return
    }
    before = avg
    if (quality > .6) { quality = quality > .8 ? .75 : .55; size() } else if (avg > .045) rest(); else settled = true
  }
  const v3 = new Vector3(), INK = new Color('#1b3035'), RED = new Color('#d8412a'), SOUR = new Color('#f0d912'), GREY = new Color('#7d8a86')

  function frame(now) {
    raf = 0
    const gap = (now - last) / 1000 || .016, dt = Math.min(.12, gap); keepUp(gap); last = now; t0 += dt; frames++
    // the weather
    const e = still ? 1 : 1 - Math.exp(-dt * (run && slowly ? .42 : to === T.gone ? 3.4 : 1.7))
    light.c.forEach((c, i) => c.lerp(to.c[i], e)); light.n = light.n.map((n, i) => mix(n, to.n[i], e))
    const [a, b, c, f, hu, hd, su] = light.c, [up, down, den, wind, close] = light.n; shut.value = close; under.visible = close < .3        // no reflections in a storm, so don't draw them
    skyU.a.value.copy(a); skyU.b.value.copy(b); skyU.c.value.copy(c); scene.fog.color.copy(f); scene.fog.density = den
    hemi.color.copy(hu); hemi.groundColor.copy(hd); sun.color.copy(su); hemi.intensity = up; sun.intensity = down
    for (const u of [skyU, wet, smU, rnU]) { u.uT.value = t0; u.uWind.value = wind }
    wet.uWater.value.copy(f).lerp(a, .45).multiplyScalar(.5 / Math.max(.2, up * .32)); smU.uC.value.copy(c).lerp(hu, .3); rain.visible = wind > .3 && !still
    // camera
    if (k < 1) k = Math.min(1, k + dt / dur)
    const s = k * k * k * (k * (k * 6 - 15) + 10)
    if (path3) { path3(s) } else { eye.p.lerpVectors(from.p, goal.p, s); eye.a.lerpVectors(from.a, goal.a, s) }
    eye.f = mix(from.f, goal.f, s)
    ptr.x += (ptr.tx - ptr.x) * .05; ptr.y += (ptr.ty - ptr.y) * .05
    camera.position.copy(eye.p); const reach = eye.p.distanceTo(eye.a)
    camera.position.x += ptr.x * reach * .035 + (still ? 0 : Math.sin(t0 * .16) * reach * .006); camera.position.y += -ptr.y * reach * .02 + (still ? 0 : Math.sin(t0 * .21) * reach * .004)
    camera.fov = eye.f; camera.lookAt(eye.a); camera.updateProjectionMatrix()
    smU.uS.value = H * dpr * 1.1; rain.quaternion.identity()
    // homes. The colour goes out of yours while the caller has you, and comes straight back when you hang up.
    const drain = .82 * smooth(.45, 1, close)
    for (const h of homes) {
      h.now += (h.lit - h.now) * (still ? 1 : 1 - Math.exp(-dt * 2.4)); h.mat.u.value = h === homes[0] ? 1 - drain : h.now
      const g = h.flag; g.uUp.value = h.now; g.uDrain.value = h === homes[0] ? drain : 0; g.uFog.value.copy(f); g.uDen.value = den; g.uT.value = still ? 0 : t0; g.uWind.value = wind; g.uLight.value = Math.min(1, .4 + up * .3)
    }
    // wires
    shake += (badTo - shake) * (still ? 1 : 1 - Math.exp(-dt * 6)); ghost += ((to === T.gone ? 1 : 0) - ghost) * (1 - Math.exp(-dt * 1.5))
    const px = 1.25 * Math.tan(eye.f * Math.PI / 360) * 2 / H * .62
    wires.forEach((w, i) => { const u = w.u; u.uFog.value.copy(f); u.uDen.value = i ? den : den * .82; u.uPx.value = px; u.uT.value = still ? 0 : t0; u.uShake.value = i || still ? 0 : shake; u.uShut.value = i ? close : 0; u.uInk.value.copy(INK) })
    const D = wires[0].u
    if (badTo || shake > .02) { D.uTint.value.copy(SOUR); D.uTail.value = .16; D.uBump.value = 5; D.uOn.value = shake * .85; D.uHead.value = still ? -1 : 1.05 - ((t0 * .7) % 1.2) }
    else if (ghost > .2 && !still) { D.uTint.value.copy(GREY); D.uTail.value = .1; D.uBump.value = 2.2; D.uOn.value = 0; D.uHead.value = (t0 * .2) % 1.4 }
    else { D.uHead.value = -1; D.uOn.value = 0 }
    if (run) {
      run.t = Math.min(1, run.t + dt / run.d); const q = run.t * run.t * (3 - 2 * run.t), u = wires[run.i + 1].u
      u.uTint.value.copy(RED); u.uHead.value = q; u.uTail.value = 1.6; u.uBump.value = 6 * (1 - smooth(.96, 1, run.t))
      if (run.t >= 1) { homes[run.i + 1].lit = 1; run.w.hold = 1; u.uOn.value = .6; const r = run; run = null; slowly = 0; r.done() }
    }
    wires.forEach((w, i) => { if (i && !(run && run.i === i - 1)) { w.u.uOn.value += ((w.hold || 0) - w.u.uOn.value) * (1 - Math.exp(-dt * 2.5)); if (w.u.uHead.value > -1 && (w.u.uOn.value > .9 || !w.hold)) w.u.uHead.value = -1 } })
    renderer.render(scene, camera)
    if (onLabels) onLabels(homes.slice(1).map(h => { v3.set(h.x, FLOOR - .1, h.z + 1.1).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H } }))
    const moving = k < 1 || run || (badTo && !still) || Math.abs(to.n[0] - light.n[0]) > .004 || homes.some(h => Math.abs(h.now - h.lit) > .01) || wires.some((w, i) => i && Math.abs((w.hold || 0) - w.u.uOn.value) > .01)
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
    ringing(on) { badTo = on ? 1 : 0; wake() },
    // your own call goes out along the wire, the camera goes with it, and the fog lifts on the way
    ringBack(i = 0, seconds = 5.2) {
      return new Promise(done => {
        homes[i + 1].lit = 0; wires[i + 1].hold = 0
        run = { i, t: 0, d: still ? .01 : seconds, w: wires[i + 1], done }
        view = 'them'; to = T.clear; slowly = 1; from.p.copy(eye.p); from.a.copy(eye.a); from.f = eye.f; aim('them'); k = still ? 1 : 0; dur = seconds + .9
        const lead = new Vector3(), over = new Vector3(3.6, 7.2, 2.4)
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
