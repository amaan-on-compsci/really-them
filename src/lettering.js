// The title is one telephone wire. Each letter is the points a pen passes through:
// x-height 100, baseline 0, up is positive. A spline joins them into a single line.
const L = {
  r: [[26,52],[44,104],[50,92],[72,90],[84,72],[82,28],[98,2]],
  e: [[26,30],[54,70],[42,101],[16,78],[10,38],[34,1],[62,10]],
  a: [[36,52],[74,92],[46,101],[14,66],[18,14],[42,2],[68,40],[80,92],[76,42],[86,3]],
  l: [[28,58],[56,170],[46,226],[24,182],[18,72],[34,2]],
  y: [[14,50],[24,96],[24,38],[44,3],[70,34],[84,94],[78,10],[62,-84],[34,-108],[24,-72],[62,-18]],
  t: [[24,60],[48,186],[38,90],[42,20],[62,1]],
  h: [[28,66],[58,178],[46,228],[26,176],[14,70],[8,2],[22,58],[50,98],[68,74],[66,22],[84,1]],
  m: [[14,54],[24,97],[22,2],[34,60],[56,98],[68,74],[64,2],[76,60],[100,98],[112,72],[110,20],[128,1]],
}
const W = { r:104, e:66, a:94, l:46, y:92, t:70, h:92, m:136 }

function spline(p) {           // centripetal Catmull-Rom, written out as cubic Béziers
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`
  const dist = (a, b) => Math.pow(Math.hypot(a[0]-b[0], a[1]-b[1]), .5) || 1e-3
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i-1] || p[i], p1 = p[i], p2 = p[i+1], p3 = p[i+2] || p2
    const d1 = dist(p0,p1), d2 = dist(p1,p2), d3 = dist(p2,p3), c = [0,1].map(k => {
      const b1 = i ? (d1*d1*p2[k] - d2*d2*p0[k] + (2*d1*d1+3*d1*d2+d2*d2)*p1[k]) / (3*d1*(d1+d2)) : p1[k]+(p2[k]-p1[k])/3
      const b2 = i < p.length-2 ? (d3*d3*p1[k] - d2*d2*p3[k] + (2*d3*d3+3*d3*d2+d2*d2)*p2[k]) / (3*d3*(d3+d2)) : p2[k]-(p2[k]-p1[k])/3
      return [b1, b2]
    })
    d += `C${c[0][0].toFixed(1)} ${c[1][0].toFixed(1)} ${c[0][1].toFixed(1)} ${c[1][1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}
const lean = ([x, y], ox, oy) => [ox + x + y * .2, oy - y]

// lead and tail: how far the wire runs on either side. A short one is level, so two words can be joined.
export function word(text, ox, oy, lead = 1100, tail = 4200) {
  const pts = lead < 300 ? [[ox - lead, oy]] : [[ox - lead, oy - 110], [ox - lead * .5, oy - 18], [ox - 90, oy + 7]]
  let x = ox
  for (const ch of text) { for (const p of L[ch]) pts.push(lean(p, x, oy)); x += W[ch] }
  const end = x
  if (tail < 300) pts.push([end + tail, oy]); else pts.push([end + 60, oy + 4], [end + 640, oy - 26], [end + 1600, oy - 170], [end + tail, oy - 720])
  return { d: spline(pts), end }
}
export const stroke = (pts, ox, oy) => spline(pts.map(p => lean(p, ox, oy)))
export const cross = [[-4,132],[34,138],[78,146]]
export const query = [[4,168],[16,212],[54,228],[84,196],[68,150],[38,112],[34,66]]
