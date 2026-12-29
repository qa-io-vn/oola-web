const INK = '#2B2724'
const COPPER = '#9A4E1E'
const COPPER_DARK = '#75380F'
const COPPER_LIGHT = '#C27A45'
const CREAM = '#F7ECDD'
const WHITE = '#FFFFFF'
const AMBER = '#EDB26B'
const WARM = '#F8D79A'
const CONCRETE_LIGHT = '#DAD7D1'
const CONCRETE = '#BDB9B2'
const CONCRETE_DARK = '#8F8B85'
const GLASS_DEEP = '#9CC7C0'
const GLASS_PALE = '#CFE5DE'
const LEAF_DARK = '#2F5E3F'
const LEAF = '#4F8F52'
const LEAF_LIGHT = '#A3C77A'
const WOOD = '#A5432D'
const PAVING = '#D8CFC0'
const SKY = '#DCEBE5'
const MAP_TILE = '#DDE9C3'

const SHOP_SHIFT = 400

const FLAT = { stroke: 'none' }
const FINE = { 'stroke-width': 3 }
const DETAIL = { 'stroke-width': 3.5 }
const OBJECT = { 'stroke-width': 5 }

const num = value => {
  const rounded = Math.round(value * 10) / 10
  return rounded === 0 ? '0' : String(rounded)
}

const pathData = snap => (...parts) => {
  let out = ''
  let afterNumber = false
  for (const part of parts.flat(Infinity)) {
    if (typeof part === 'number') {
      const text = num(snap(part))
      out += (afterNumber && !text.startsWith('-') ? ' ' : '') + text
      afterNumber = true
    } else {
      out += part
      afterNumber = false
    }
  }
  return out
}

const P = pathData(value => value)
const PW = pathData(Math.round)

const el = (tag, map, kids) => ({
  tag,
  map: Object.fromEntries(Object.entries(map).filter(([, value]) => value !== undefined && value !== null)),
  kids: kids === undefined ? null : kids.flat(Infinity)
})

const g = (map, ...kids) => el('g', map, kids)
const path = (d, fill, extra = {}) => el('path', { d, fill, ...extra })
const rect = (x, y, width, height, fill, extra = {}) => el('rect', { x, y, width, height, fill, ...extra })
const oval = (cx, cy, rx, ry, fill, extra = {}) =>
  rx === ry ? el('circle', { cx, cy, r: rx, fill, ...extra }) : el('ellipse', { cx, cy, rx, ry, fill, ...extra })
const stroke = (d, colour, width) => path(d, undefined, { stroke: colour, 'stroke-width': width })
const tube = (d, fill, outer, inner) => [stroke(d, INK, outer), stroke(d, fill, inner)]
const shade = (cx, cy, rx, ry, fill) => oval(cx, cy, rx, ry, fill, FLAT)

const INHERITED = ['stroke-width', 'stroke', 'fill']

const without = (node, name) => {
  const map = { ...node.map }
  delete map[name]
  return node.tag === 'g' && !Object.keys(map).length ? node.kids : [{ ...node, map }]
}

const hoist = (nodes, names) => {
  if (!names.length) return nodes
  const [name, ...rest] = names
  const out = []
  let run = []
  const flush = () => {
    if (run.length > 1) out.push({ tag: 'g', map: { [name]: run[0].map[name] }, kids: hoist(run.flatMap(node => without(node, name)), rest), tidy: true })
    else out.push(...run)
    run = []
  }
  for (const node of nodes) {
    const value = node.map[name]
    if (value !== undefined && run.length && run[0].map[name] === value) {
      run.push(node)
    } else {
      flush()
      if (value !== undefined) run = [node]
      else out.push(node)
    }
  }
  flush()
  return hoist(out, rest)
}

const attributes = map =>
  Object.entries(map)
    .map(([key, value]) => ` ${key}="${typeof value === 'number' ? num(value) : value}"`)
    .join('')

const render = node => {
  if (node.kids === null) return `<${node.tag}${attributes(node.map)}/>`
  const kids = node.tidy ? node.kids : hoist(node.kids, INHERITED)
  return `<${node.tag}${attributes(node.map)}>${kids.map(render).join('')}</${node.tag}>`
}

const random = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const spline = (points, closed) => {
  const count = points.length
  const pick = i => (closed ? points[(i + count) % count] : points[Math.min(Math.max(i, 0), count - 1)])
  const d = ['M', points[0]]
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const before = pick(i - 1)
    const from = pick(i)
    const to = pick(i + 1)
    const after = pick(i + 2)
    d.push('C', from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6, to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6, to)
  }
  return PW(d, closed ? 'Z' : '')
}

const leafyOutline = (cx, cy, rx, ry, lobes, rand, depth = 0.11) => {
  const start = rand() * Math.PI * 2
  const span = (Math.PI * 2) / lobes
  const at = (angle, k) => [cx + Math.cos(angle) * rx * k, cy + Math.sin(angle) * ry * k]
  const d = ['M', at(start, 1 - depth)]
  for (let i = 0; i < lobes; i++) {
    const angle = start + i * span
    const reach = 1 + (rand() - 0.5) * 0.12
    d.push('Q', at(angle + span * 0.2, (1 + depth * 0.9) * reach), at(angle + span * 0.55, (1 + depth * 1.5) * reach))
    d.push('Q', at(angle + span * 0.85, 1 + depth * 0.4), at(angle + span, 1 - depth))
  }
  return PW(d, 'Z')
}

const leafMarks = (cx, cy, rx, ry, count, rand, colour) => {
  const d = []
  for (let i = 0; i < count; i++) {
    const angle = ((i + rand() * 0.7) / count) * Math.PI * 2
    const reach = 0.25 + rand() * 0.4
    const flip = rand() > 0.5 ? 1 : -1
    d.push('M', cx + Math.cos(angle) * rx * reach, cy + Math.sin(angle) * ry * reach, 'q', 7 * flip, -9, 15 * flip, -4, 'q', -6 * flip, 8, -15 * flip, 4)
  }
  return stroke(PW(d), colour, 3)
}

const foliage = (cx, cy, rx, ry, fill, mark, seed, lobes = 11, marks = 4, weight = 5) => {
  const rand = random(seed)
  return [path(leafyOutline(cx, cy, rx, ry, lobes, rand), fill, { 'stroke-width': weight }), marks ? leafMarks(cx, cy, rx, ry, marks, rand, mark) : []]
}

const bigLeaf = (x, y, angle, length, width, bend, fill, rib, weight = 5) => {
  const a = (angle * Math.PI) / 180
  const tipX = x + Math.sin(a) * length
  const tipY = y - Math.cos(a) * length
  const mid = k => [(x + tipX) / 2 + Math.cos(a) * k, (y + tipY) / 2 + Math.sin(a) * k]
  const [mx, my] = mid(bend)
  return [
    path(PW('M', x, y, 'Q', mid(bend + width), tipX, tipY, 'Q', mid(bend - width), x, y, 'Z'), fill, { 'stroke-width': weight }),
    stroke(PW('M', x, y, 'Q', 0.2 * x + 0.8 * mx, 0.2 * y + 0.8 * my, 0.04 * x + 0.32 * mx + 0.64 * tipX, 0.04 * y + 0.32 * my + 0.64 * tipY), rib, 3)
  ]
}

const leafClump = (x, y, leaves, fill, rib, weight) =>
  leaves.map(([angle, length, width, bend, tone]) => bigLeaf(x, y, angle, length, width, bend, tone || fill, rib, weight))

const frond = (x0, y0, x1, y1, bend, width, count, fill, rib) => {
  const length = Math.hypot(x1 - x0, y1 - y0)
  const cx = (x0 + x1) / 2 - ((y1 - y0) / length) * bend
  const cy = (y0 + y1) / 2 + ((x1 - x0) / length) * bend
  const at = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]
  const heading = t => {
    const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx)
    const dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy)
    const size = Math.hypot(dx, dy)
    return [dx / size, dy / size]
  }
  const edge = side => {
    const points = []
    for (let i = 0; i < count; i++) {
      const t0 = 0.08 + (i / count) * 0.88
      const t1 = t0 + (0.88 / count) * 0.55
      const [ax, ay] = at(t0)
      const [bx, by] = at(t1)
      const [hx, hy] = heading(t1)
      const reach = width * Math.sin(Math.PI * (0.2 + (0.74 * (i + 0.5)) / count))
      points.push([ax - hy * side * reach * 0.2, ay + hx * side * reach * 0.2])
      points.push([bx - hy * side * reach + hx * reach * 0.55, by + hx * side * reach + hy * reach * 0.55])
    }
    return points
  }
  const d = ['M', x0, y0]
  edge(1).forEach(point => d.push('L', point))
  d.push('L', x1, y1)
  edge(-1).reverse().forEach(point => d.push('L', point))
  return [path(PW(d, 'Z'), fill, OBJECT), stroke(PW('M', x0, y0, 'Q', cx, cy, at(0.92)), rib, 3)]
}

const glint = (x, y, size) =>
  stroke(P('M', x, y + size, 'l', size * 0.6, -size, 'M', x + size * 0.55, y + size * 1.1, 'l', size * 0.42, -size * 0.7), WHITE, 5)

const cloud = (x, y, s) =>
  path(
    P('M', x - 50 * s, y + 16 * s, 'a', 17 * s, 17 * s, 0, 0, 1, 12 * s, -30 * s, 'a', 27 * s, 27 * s, 0, 0, 1, 50 * s, -10 * s, 'a', 21 * s, 21 * s, 0, 0, 1, 34 * s, 14 * s, 'a', 14 * s, 14 * s, 0, 0, 1, 2 * s, 26 * s, 'Z'),
    WHITE
  )

const sky = () =>
  g(
    FLAT,
    path(spline([[506, 812], [496, 610], [500, 380], [530, 176], [644, 56], [850, 22], [1060, 30], [1164, 100], [1194, 320], [1192, 600], [1186, 812]], false) + 'Z', SKY),
    cloud(742, 66, 1),
    cloud(1040, 62, 0.75)
  )

const curtain = (x, y, width, height) => {
  const swag = (width - 8) / 3
  return [
    path(P('M', x + 4, y + 3, 'h', width - 8, 'v', height, 'q', -swag / 2, 9, -swag, 0, 'q', -swag / 2, 9, -swag, 0, 'q', -swag / 2, 9, -swag, 0, 'Z'), CREAM, FLAT),
    stroke(P('M', x + width * 0.3, y + 8, 'v', height - 12, 'M', x + width * 0.56, y + 8, 'v', height - 8, 'M', x + width * 0.8, y + 8, 'v', height - 12), CONCRETE_LIGHT, 3)
  ]
}

const pane = (x, y, width, height, columns, curtained) => {
  const column = width / columns
  const mullions = []
  for (let i = 1; i < columns; i++) mullions.push('M', x + i * column, y, 'v', height)
  return [
    rect(x, y, width, height, GLASS_PALE, FLAT),
    curtained.map(i => curtain(x + i * column, y, column, height - 22)),
    rect(x, y, width, height, undefined, OBJECT),
    stroke(P(mullions), INK, 3.5)
  ]
}

const railing = (x, y, width, height, step) => {
  const bars = ['M', x + step / 2, y, 'v', height]
  for (let at = x + step * 1.5; at < x + width; at += step) bars.push('m', step, -height, 'v', height)
  return [stroke(P(bars), INK, 3), stroke(P('M', x, y, 'h', width), INK, 5), stroke(P('M', x, y + height - 9, 'h', width), INK, 3.5)]
}

const balconyGreen = () => [
  leafClump(866, 317, [[-42, 46, 14, -6], [36, 44, 14, 6], [-8, 60, 14, -2]], LEAF, LEAF_DARK, 3.5),
  path(PW('M', 742, 316, 'q', -6, 22, 8, 30, 'q', 6, 16, 20, 4, 'q', 12, 20, 26, 2, 'q', 14, 10, 22, -8, 'q', 16, -4, 10, -28, 'Z'), LEAF, DETAIL),
  stroke(PW('M', 762, 328, 'q', 6, 8, 2, 14, 'M', 792, 326, 'q', 6, 10, 0, 18, 'M', 816, 326, 'q', 4, 6, 0, 12), LEAF_LIGHT, 3)
]

const upperFloor = () => [
  rect(552, 122, 572, 196, CONCRETE),
  rect(566, 140, 326, 178, CONCRETE_DARK, DETAIL),
  pane(660, 154, 204, 164, 3, [0, 2]),
  glint(738, 172, 20),
  rect(890, 132, 242, 186, CONCRETE_LIGHT),
  pane(912, 154, 198, 142, 3, [0, 1, 2]),
  rect(555, 125, 332, 9, CONCRETE_DARK, FLAT),
  railing(560, 236, 330, 82, 13),
  rect(536, 90, 604, 32, CONCRETE_LIGHT),
  stroke(P('M', 560, 106, 'h', 70, 'M', 660, 106, 'h', 16, 'M', 1010, 106, 'h', 90, 'M', 912, 308, 'h', 60, 'M', 1070, 308, 'h', 40), CONCRETE, 3.5)
]

const middleSlab = () => [
  rect(552, 364, 572, 14, CONCRETE_DARK, DETAIL),
  rect(536, 318, 604, 46, CONCRETE_LIGHT),
  stroke(P('M', 700, 342, 'h', 30, 'M', 880, 342, 'h', 22, 'M', 940, 342, 'h', 90), CONCRETE, 3.5),
  balconyGreen()
]

const clerestory = () => [
  g(
    FLAT,
    rect(576, 378, 524, 54, GLASS_DEEP),
    path(P('M', 782, 432, 'q', 12, -30, 36, -18, 'q', 20, -22, 40, -2, 'q', 20, 2, 24, 20, 'Z'), GLASS_PALE),
    path(P('M', 918, 432, 'q', 8, -26, 30, -18, 'q', 24, -16, 36, 6, 'q', 12, 2, 14, 12, 'Z'), GLASS_PALE),
    rect(1002, 378, 98, 54, CONCRETE_DARK)
  ),
  glint(716, 392, 18),
  stroke(P('M', 1006, 391, 'h', 92, 'M', 1006, 405, 'h', 92, 'M', 1006, 419, 'h', 92), INK, 3),
  rect(576, 378, 524, 54, undefined, OBJECT),
  stroke(P('M', 674, 378, 'v', 54, 'M', 772, 378, 'v', 54, 'M', 904, 378, 'v', 54, 'M', 1002, 378, 'v', 54), INK, 5)
]

const piers = () => [
  rect(552, 378, 24, 398, CONCRETE),
  rect(1100, 378, 24, 398, CONCRETE),
  g(FLAT, rect(555, 515, 18, 10, CONCRETE_DARK), rect(1103, 515, 18, 10, CONCRETE_DARK))
]

const LOGO_RING = 'M47 120C10 150 0 200 0 245C0 350 85 410 190 410C295 410 375 350 375 250C375 195 355 150 325 125L298 152C306 180 308 215 308 250C308 330 260 380 195 380C120 380 65 320 65 240C65 205 68 175 77 148Z'
const LOGO_LEAF_BIG = 'M25 7C120 4 218 45 230 170C120 182 32 125 25 7Z'
const LOGO_LEAF_BIG_VEINS = 'M25 7C60 40 105 65 158 103Q195 130 230 170M105 65Q104 40 92 14M158 103Q160 70 148 36M105 65Q75 62 38 64M158 103Q115 104 73 122'
const LOGO_LEAF_SMALL = 'M318 43C328 112 302 156 252 168C232 118 252 66 318 43Z'
const LOGO_LEAF_SMALL_VEINS = 'M318 43Q290 88 252 168M296 82Q276 82 262 76M277 116Q258 114 244 106'
const LOGO_L = 'M768 86L836 62Q829 130 829 235Q829 340 842 406H766Q778 340 778 235Q778 140 768 86Z'
const LOGO_O = 'M16.6-122.2Q16.6-149.1 26.6-172Q36.6-194.9 54.1-211.8Q71.6-228.7 95.3-238.2Q119.1-247.7 146.4-247.7Q173.3-247.7 197-238.8Q220.6-229.9 238.2-213.5Q255.8-197.1 265.9-173.5Q276-150 276-120.8Q276-96.3 267.5-73.7Q258.9-51.1 242.3-33.8Q225.6-16.4 201.5-6.1Q177.4 4.3 146 4.3Q119.3 4.3 95.8-4.5Q72.3-13.3 54.7-29.7Q37.1-46.1 26.9-69.5Q16.6-93 16.6-122.2ZM151.4-13.1Q168.3-13.1 182.5-19.7Q196.6-26.4 206.8-39Q217.1-51.6 222.8-69.7Q228.5-87.7 228.5-110.5Q228.5-136.2 223-158.2Q217.5-180.2 206.7-196.3Q195.9-212.3 179.5-221.3Q163.1-230.4 141.2-230.4Q124.3-230.4 110.3-223.8Q96.3-217.3 85.9-204.9Q75.6-192.6 69.9-174.6Q64.2-156.7 64.2-133.8Q64.2-108.2 69.8-86.1Q75.4-64 86.3-47.7Q97.2-31.4 113.5-22.2Q129.8-13.1 151.4-13.1Z'
const LOGO_A = 'M17.6-70Q17.6-88.7 25.3-102.5Q33-116.3 45.8-126Q58.6-135.7 75-141.8Q91.4-147.8 108.9-151.3Q126.5-154.7 143.6-156Q160.6-157.3 174.9-157.6L174.9-169.7Q174.9-185.3 170.8-196.7Q166.8-208.1 159.5-215.6Q152.1-223.1 141.8-226.7Q131.5-230.4 119.1-230.4Q110.6-230.4 102.3-229Q94-227.6 85.1-224.2Q76.2-220.9 66.3-215.2Q56.5-209.5 45.1-200.7L42.7-202.2L58.8-235.6Q66.7-239.2 74.3-241.4Q81.9-243.7 89.7-245.1Q97.5-246.5 105.7-247.1Q113.9-247.7 122.9-247.7Q147.8-247.7 165.5-241.7Q183.2-235.6 194.5-225.1Q205.7-214.5 210.9-200.4Q216.2-186.3 216.2-170.1L216.2-92.8Q216.2-72.6 216.8-57.5Q217.4-42.5 218.2-31.6Q219-20.6 220.3-13.3Q221.6-5.9 223.1-0.9L223.1 0L170.6 0L170.6-0.9Q171.8-4.7 172.4-9.5Q173-14.2 173.5-20.9Q168.5-16.6 161.7-12.1Q154.9-7.6 146.3-3.9Q137.6-0.2 127.1 2Q116.5 4.3 103.9 4.3Q62.6 4.3 40.1-15.1Q17.6-34.4 17.6-70ZM174.9-92.8L174.9-139.1Q153.3-138.8 133.4-136.6Q113.4-134.3 98.1-127.2Q82.8-120.1 73.7-106.9Q64.5-93.7 64.5-71.9Q64.5-43.9 78.5-29.2Q92.5-14.5 117.2-14.5Q128.6-14.5 138-17.7Q147.4-20.9 154.6-25.7Q161.8-30.6 166.8-36.4Q171.8-42.2 174.4-47.7Q174.9-56.7 174.9-67.7Q174.9-78.8 174.9-92.8Z'

const wordmark = (centre, y, height) =>
  g(
    { transform: `translate(${num(centre - (1134 / 412) * height * 0.5)} ${num(y)}) scale(${(height / 412).toFixed(4)})`, fill: WHITE, stroke: 'none' },
    path(LOGO_RING),
    g(
      { fill: 'none', stroke: WHITE },
      path(LOGO_LEAF_BIG, undefined, { 'stroke-width': 20 }),
      path(LOGO_LEAF_BIG_VEINS, undefined, { 'stroke-width': 14 }),
      path(LOGO_LEAF_SMALL, undefined, { 'stroke-width': 17 }),
      path(LOGO_LEAF_SMALL_VEINS, undefined, { 'stroke-width': 12 })
    ),
    path(LOGO_L),
    g(
      { stroke: WHITE, 'stroke-width': 6 },
      path(LOGO_O, undefined, { transform: 'translate(389 402) scale(1.25 1)' }),
      path(LOGO_A, undefined, { transform: 'translate(850 402) scale(1.25 1)' })
    )
  )

const fascia = () => [
  rect(544, 432, 588, 80, COPPER),
  g(FLAT, rect(547, 435, 582, 5, COPPER_LIGHT), rect(547, 503, 582, 6, COPPER_DARK)),
  wordmark(838, 445, 54)
]

const GLASS = { left: 576, top: 512, width: 524, height: 264, transom: 548, floor: 744 }

const arch = (cx, top, bottom, width) =>
  P('M', cx - width / 2, bottom, 'V', top + width / 2, 'A', width / 2, width / 2, 0, 0, 1, cx + width / 2, top + width / 2, 'V', bottom, 'Z')

const archHalo = (cx, top, bottom, width) =>
  P('M', cx - width / 2, bottom - 7, 'V', top + width / 2, 'A', width / 2, width / 2, 0, 0, 1, cx + width / 2, top + width / 2, 'V', bottom - 7)

const archPanel = (cx, top, bottom, width) => [
  stroke(archHalo(cx, top, bottom, width), CREAM, 14),
  path(arch(cx, top, bottom, width), COPPER_LIGHT, DETAIL),
  path(arch(cx, top + 12, bottom - 2, width - 24), COPPER, FLAT),
  stroke(arch(cx, top + 23, bottom - 4, width - 46), COPPER_LIGHT, 3)
]

const spoon = (cx, top, bottom, bowl, shoulder, handle) => {
  const half = bowl / 2
  const grip = handle / 2
  return P(
    'M', cx - grip, top, 'V', shoulder - 12,
    'C', cx - grip, shoulder + 10, cx - half, shoulder + 2, cx - half, shoulder + 30,
    'V', bottom, 'H', cx + half, 'V', shoulder + 30,
    'C', cx + half, shoulder + 2, cx + grip, shoulder + 10, cx + grip, shoulder - 12,
    'V', top, 'Z'
  )
}

const spoonHalo = (cx, top, bottom, bowl, shoulder, handle) => {
  const half = bowl / 2
  const grip = handle / 2
  const side = k => ['M', cx + k * half, bottom - 7, 'V', shoulder + 30, 'C', cx + k * half, shoulder + 2, cx + k * grip, shoulder + 10, cx + k * grip, shoulder - 12, 'V', top]
  return P(side(-1), side(1))
}

const spoonPanel = (cx, top, bottom, bowl, shoulder, handle) => [
  stroke(spoonHalo(cx, top, bottom, bowl, shoulder, handle), CREAM, 14),
  path(spoon(cx, top, bottom, bowl, shoulder, handle), COPPER, DETAIL)
]

const LAMPS = [
  [625, 572, 0.8],
  [723, 594, 1],
  [805, 576, 0.8],
  [953, 594, 1],
  [1040, 570, 0.74]
]

const lampGlow = ([cx, cy, s]) => oval(cx, cy + 14 * s, 50 * s, 44 * s, CREAM)

const lamp = ([cx, cy, s]) => [
  stroke(P('M', cx, GLASS.top + 10, 'V', cy - 16 * s), INK, 3),
  path(P('M', cx - 26 * s, cy + 3 * s, 'C', cx - 26 * s, cy - 23 * s, cx + 26 * s, cy - 23 * s, cx + 26 * s, cy + 3 * s, 'C', cx + 26 * s, cy + 16 * s, cx - 26 * s, cy + 16 * s, cx - 26 * s, cy + 3 * s, 'Z'), AMBER, DETAIL),
  stroke(P('M', cx - 23 * s, cy - 4 * s, 'Q', cx, cy - 12 * s, cx + 23 * s, cy - 4 * s, 'M', cx - 3 * s, cy - 15 * s, 'Q', cx - 14 * s, cy - 8 * s, cx - 15 * s, cy + 2 * s, 'M', cx + 3 * s, cy - 15 * s, 'Q', cx + 14 * s, cy - 8 * s, cx + 15 * s, cy + 2 * s), COPPER, 2.5),
  oval(cx, cy + 6.5 * s, 13 * s, 5 * s, WHITE, FINE)
]

const counter = () => [
  path(P('M', 922, 776, 'V', 712, 'Q', 922, 686, 948, 686, 'H', 1100, 'V', 776, 'Z'), COPPER, DETAIL),
  g(FLAT, path(P('M', 946, 689, 'H', 1100, 'v', 8, 'H', 930, 'Q', 934, 690, 946, 689, 'Z'), COPPER_LIGHT), rect(924, 766, 176, 8, COPPER_DARK))
]

const counterCups = () => [
  rect(942, 668, 12, 18, CREAM, FINE),
  rect(958, 668, 12, 18, CREAM, FINE),
  rect(950, 652, 12, 16, CREAM, FINE),
  path(P('M', 976, 664, 'h', 14, 'l', -2, 22, 'h', -10, 'Z'), AMBER, FINE),
  path(P('M', 976, 664, 'q', 7, -10, 14, 0, 'Z'), WHITE, FINE)
]

const pampas = (x, y) => {
  const plume = (angle, length, width, bend) => bigLeaf(x, y - 26, angle, length, width, bend, CREAM, AMBER, 3)
  return [
    plume(-44, 46, 11, -5),
    plume(40, 44, 11, 5),
    plume(-22, 60, 12, -4),
    plume(20, 58, 12, 4),
    plume(-1, 68, 13, 1),
    path(P('M', x - 6, y - 28, 'Q', x - 18, y - 12, x - 10, y, 'H', x + 10, 'Q', x + 18, y - 12, x + 6, y - 28, 'Z'), COPPER_DARK, DETAIL)
  ]
}

const interior = () =>
  g(
    { 'clip-path': 'url(#mt-kinh)' },
    g(FLAT, rect(GLASS.left, GLASS.top, GLASS.width, GLASS.height, WARM), rect(GLASS.left, GLASS.top, GLASS.width, GLASS.transom - GLASS.top, AMBER), LAMPS.map(lampGlow), rect(GLASS.left, GLASS.floor, GLASS.width, GLASS.top + GLASS.height - GLASS.floor, AMBER)),
    stroke(P('M', GLASS.left, GLASS.floor, 'h', GLASS.width), COPPER_LIGHT, 3),
    archPanel(625, 602, GLASS.floor, 62),
    spoonPanel(872, GLASS.top, GLASS.floor, 50, 668, 12),
    counter(),
    counterCups(),
    pampas(1040, 686),
    rect(GLASS.left, GLASS.top, GLASS.width, 12, COPPER_DARK, FLAT),
    LAMPS.map(lamp)
  )

const glassFront = () => [
  el('clipPath', { id: 'mt-kinh' }, [el('rect', { x: GLASS.left, y: GLASS.top, width: GLASS.width, height: GLASS.height })]),
  interior(),
  glint(690, 648, 26),
  glint(788, 696, 22),
  glint(914, 652, 20),
  rect(GLASS.left, GLASS.top, GLASS.width, GLASS.height, undefined, { 'stroke-width': 6 }),
  stroke(P('M', GLASS.left, GLASS.transom, 'h', GLASS.width, 'M', 674, GLASS.top, 'v', GLASS.height, 'M', 1002, GLASS.top, 'v', GLASS.height), INK, 5),
  stroke(P('M', 772, GLASS.top, 'v', GLASS.height, 'M', 904, GLASS.top, 'v', GLASS.height, 'M', 838, GLASS.transom, 'V', GLASS.top + GLASS.height), INK, 6),
  rect(823, 612, 7, 46, CREAM, { 'stroke-width': 3, rx: 3.5 }),
  rect(846, 612, 7, 46, CREAM, { 'stroke-width': 3, rx: 3.5 })
]

const building = () => [upperFloor(), middleSlab(), piers(), clerestory(), glassFront(), fascia()]

const stone = (cx, cy, width, height, seed) => {
  const rand = random(seed)
  const points = [0, 1, 2, 3, 4, 5].map(i => {
    const angle = (i / 6) * Math.PI * 2 + rand() * 0.5
    const reach = 0.85 + rand() * 0.3
    return [cx + (Math.cos(angle) * width * reach) / 2, cy + (Math.sin(angle) * height * reach) / 2]
  })
  return path(spline(points, true), PAVING, DETAIL)
}

const pavingJoints = () => {
  const joints = ['M', 562, 810, 'H', 1190, 'M', 552, 848, 'H', 1190]
  const rows = [
    [779, 807, [640, 720, 960, 1040, 1150]],
    [813, 845, [600, 700, 790, 890, 990, 1090]],
    [851, 886, [650, 760, 838, 930, 1040, 1140]]
  ]
  rows.forEach(([top, bottom, columns]) =>
    columns.forEach(x => joints.push('M', x + (x - 838) * 0.02, top, 'L', x + (x - 838) * 0.07, bottom))
  )
  return stroke(PW(joints), CONCRETE_DARK, 3)
}

const paving = () => [
  path(P('M', 574, 776, 'H', 1176, 'Q', 1194, 776, 1194, 794, 'L', 1191, 868, 'Q', 1190, 889, 1168, 889, 'L', 566, 891, 'Q', 540, 891, 544, 868, 'L', 552, 794, 'Q', 554, 776, 574, 776, 'Z'), PAVING),
  pavingJoints(),
  rect(786, 780, 104, 13, COPPER_LIGHT, { 'stroke-width': 3.5, rx: 4 })
]

const LAWN_TOP_LEFT_OF_FRAME = [[-1292, 814], [-1250, 801], [-1040, 799], [-800, 802], [-560, 798], [-340, 801], [-120, 799]]
const LAWN_BOTTOM_LEFT_OF_FRAME = [[-120, 892], [-340, 890], [-560, 892], [-800, 890], [-1040, 892], [-1250, 890], [-1286, 880]]
const LAWN_FAR_END = [-1304, 848]
const GRASS_LEFT_OF_FRAME = [[-1168, 846], [-905, 836], [-612, 850], [-388, 826], [-96, 842]]

const lawn = () => [
  path(spline([LAWN_FAR_END, ...LAWN_TOP_LEFT_OF_FRAME, [64, 801], [220, 798], [420, 802], [620, 798], [800, 801], [962, 799], [972, 848], [962, 888], [760, 892], [520, 890], [280, 892], [90, 890], ...LAWN_BOTTOM_LEFT_OF_FRAME], true), LEAF_LIGHT),
  stroke(P([...GRASS_LEFT_OF_FRAME, [118, 838], [416, 850], [498, 824], [786, 852], [884, 838]].map(([x, y]) => ['M', x, y, 'l', 6, -10, 'l', 5, 10])), LEAF, 3.5)
]

const lantern = (x, top, drop, fill, tall, s = 1) => {
  const rx = (tall ? 10 : 13) * s
  const ry = (tall ? 16 : 13) * s
  const y = top + drop
  return [
    stroke(P('M', x, top, 'V', y, 'M', x, y + ry * 2 + 4, 'v', 9 * s), INK, 3),
    oval(x, y + ry + 3, rx, ry, fill, DETAIL),
    stroke(P('M', x - rx * 0.36, y + 7, 'q', -4 * s, ry - 4, 0, ry * 2 - 8, 'M', x + rx * 0.36, y + 7, 'q', 4 * s, ry - 4, 0, ry * 2 - 8), COPPER, 2.5),
    rect(x - 5 * s, y, 10 * s, 5, COPPER_DARK, FINE)
  ]
}

const garland = (x0, y0, x1, y1, sag, lanterns) => {
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2 + sag
  const at = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]
  return [
    stroke(P('M', x0, y0, 'Q', cx, cy, x1, y1), INK, 3.5),
    lanterns.map(([t, fill, tall, s]) => {
      const [x, y] = at(t)
      return lantern(x, y, 7, fill, tall, s)
    })
  ]
}

const cup = (x, y, s = 1) => [
  stroke(P('M', x + 1, y - 22 * s, 'l', 5 * s, -12 * s), INK, 3),
  path(P('M', x - 7 * s, y - 18 * s, 'Q', x, y - 30 * s, x + 7 * s, y - 18 * s, 'Z'), WHITE, FINE),
  path(P('M', x - 7 * s, y - 18 * s, 'h', 14 * s, 'l', -2 * s, 18 * s, 'h', -10 * s, 'Z'), AMBER, FINE)
]

const campChair = (x, y, dir, s, sling = CREAM, arm = COPPER_LIGHT) => [
  shade(x, y + 3, 38 * s, 6, LEAF),
  stroke(P('M', x - 26 * dir * s, y, 'L', x + 22 * dir * s, y - 44 * s, 'M', x + 26 * dir * s, y, 'L', x - 22 * dir * s, y - 44 * s), INK, 6),
  tube(P('M', x - 36 * dir * s, y - 86 * s, 'L', x - 23 * dir * s, y - 42 * s, 'Q', x, y - 27 * s, x + 27 * dir * s, y - 42 * s), sling, 20, 10),
  tube(P('M', x - 27 * dir * s, y - 54 * s, 'L', x + 30 * dir * s, y - 54 * s), arm, 14, 4)
]

const campTable = (x, y, s, cups) => [
  shade(x, y + 3, 34 * s, 6, LEAF),
  stroke(P('M', x - 22 * s, y, 'L', x + 16 * s, y - 38 * s, 'M', x + 22 * s, y, 'L', x - 16 * s, y - 38 * s), INK, 5),
  cups.map(dx => cup(x + dx * s, y - 45 * s, s)),
  rect(x - 32 * s, y - 46 * s, 64 * s, 10 * s, COPPER_LIGHT, { 'stroke-width': 5, rx: 3 })
]

const roundTable = (x, y, s, cups) => [
  shade(x, y + 3, 30 * s, 6, LEAF),
  rect(x - 5 * s, y - 40 * s, 10 * s, 36 * s, COPPER, OBJECT),
  rect(x - 18 * s, y - 7 * s, 36 * s, 8 * s, COPPER, { 'stroke-width': 5, rx: 3 }),
  cups.map(dx => cup(x + dx * s, y - 47 * s, s)),
  rect(x - 42 * s, y - 48 * s, 84 * s, 10 * s, COPPER_LIGHT, { 'stroke-width': 5, rx: 5 })
]

const gardenTreeRight = () => [
  path(P('M', 443, 808, 'Q', 449, 756, 446, 698, 'L', 458, 698, 'Q', 458, 756, 461, 808, 'Z'), COPPER_LIGHT, OBJECT),
  foliage(452, 654, 68, 44, LEAF_DARK, LEAF, 61, 12, 4),
  foliage(420, 638, 34, 26, LEAF, LEAF_LIGHT, 62, 9, 2),
  foliage(492, 666, 26, 20, LEAF, LEAF_LIGHT, 63, 8, 1),
  lantern(466, 632, 8, AMBER, false, 0.9),
  lantern(436, 664, 6, CREAM, true, 0.9)
]

const gardenTreeLeft = () => [
  tube(P('M', 71, 760, 'Q', 60, 738, 46, 716), COPPER_LIGHT, 14, 4),
  tube(P('M', 71, 760, 'Q', 86, 740, 104, 714), COPPER_LIGHT, 14, 4),
  path(P('M', 61, 810, 'Q', 67, 782, 64, 752, 'L', 78, 752, 'Q', 79, 782, 79, 810, 'Z'), COPPER_LIGHT, OBJECT),
  foliage(80, 680, 56, 34, LEAF, LEAF_LIGHT, 71, 12, 4),
  foliage(48, 668, 28, 22, LEAF_DARK, LEAF, 72, 9, 2),
  foliage(114, 690, 24, 18, LEAF_DARK, LEAF, 73, 8, 1),
  lantern(90, 656, 8, WARM, false, 0.9),
  lantern(50, 662, 6, AMBER, true, 0.9)
]

const gardenBeds = () => [
  foliage(40, 786, 26, 26, LEAF_DARK, LEAF, 81, 9, 2),
  foliage(270, 786, 64, 36, LEAF_DARK, LEAF, 82, 12, 3),
  leafClump(331, 812, [[-46, 80, 28, -8], [42, 84, 28, 8, LEAF_LIGHT], [-4, 124, 32, 1]], LEAF, LEAF_DARK),
  foliage(566, 786, 46, 34, LEAF_DARK, LEAF, 83, 11, 3),
  leafClump(655, 814, [[-52, 104, 38, -10], [46, 100, 38, 10, LEAF_LIGHT], [-24, 122, 40, -6], [22, 118, 40, 7], [-1, 128, 38, 2, LEAF_LIGHT]], LEAF, LEAF_DARK),
  foliage(712, 788, 42, 30, LEAF, LEAF_LIGHT, 84, 10, 2),
  foliage(826, 794, 28, 26, LEAF_DARK, LEAF, 85, 9, 2),
  leafClump(140, 816, [[-40, 62, 22, -8], [36, 66, 22, 8, LEAF_LIGHT], [-4, 80, 24, 2]], LEAF, LEAF_DARK)
]

const garden = () => [
  gardenBeds(),
  garland(414, 646, 122, 674, 40, [[0.2, AMBER, false, 0.9], [0.42, CREAM, true, 0.9], [0.62, COPPER_LIGHT, false, 0.9], [0.82, WARM, true, 0.9]]),
  garland(490, 644, 926, 612, 80, [[0.14, WARM, true, 1], [0.3, AMBER, false, 1], [0.46, CREAM, true, 1], [0.62, COPPER_LIGHT, false, 1], [0.8, AMBER, true, 1]]),
  gardenTreeLeft(),
  gardenTreeRight(),
  campChair(180, 842, 1, 1.2, COPPER_LIGHT, COPPER_DARK),
  roundTable(270, 844, 1.2, [-18, 2, 20]),
  campChair(360, 842, -1, 1.2, COPPER_LIGHT, COPPER_DARK),
  campChair(546, 842, 1, 1.2),
  campTable(634, 842, 1.2, [-10, 12]),
  campChair(722, 842, -1, 1.2)
]

const tallLeaves = (x, y) => leafClump(x, y, [[-50, 96, 34, -10], [46, 92, 34, 10, LEAF_LIGHT], [-22, 114, 36, -6], [22, 110, 36, 7], [-1, 120, 34, 2, LEAF_LIGHT]], LEAF, LEAF_DARK)
const lowLeaves = (x, y) => leafClump(x, y, [[-58, 46, 13, -10], [56, 50, 13, 10], [-30, 60, 13, -7], [28, 62, 13, 7], [0, 68, 13, 2]], LEAF_LIGHT, LEAF, 3.5)

const gardenLeftOfFrame = () => [
  foliage(-1236, 790, 30, 26, LEAF_DARK, LEAF, 91, 9, 2),
  lowLeaves(-1150, 830),
  foliage(-930, 786, 44, 32, LEAF_DARK, LEAF, 92, 11, 3),
  tallLeaves(-852, 814),
  lowLeaves(-610, 828),
  foliage(-548, 792, 28, 26, LEAF, LEAF_LIGHT, 93, 9, 2),
  tallLeaves(-352, 814),
  foliage(-276, 788, 40, 30, LEAF_DARK, LEAF, 94, 10, 2),
  lowLeaves(-104, 830),
  [
    [-1262, 872, 44, 15, 149],
    [-1190, 877, 66, 19, 139],
    [-1106, 871, 48, 15, 137],
    [-1022, 877, 64, 18, 131],
    [-940, 872, 52, 16, 127],
    [-858, 878, 68, 19, 113],
    [-772, 871, 50, 16, 109],
    [-690, 877, 62, 18, 107],
    [-606, 872, 54, 16, 103],
    [-520, 878, 70, 20, 101],
    [-436, 871, 48, 15, 97],
    [-352, 877, 64, 18, 89],
    [-272, 872, 52, 16, 83],
    [-190, 878, 68, 20, 79],
    [-104, 871, 50, 16, 73],
    [-24, 877, 62, 18, 71]
  ].map(([cx, cy, width, height, seed]) => stone(cx, cy, width, height, seed))
]

const gardenFront = () => [
  [
    [60, 873, 50, 16, 3],
    [132, 878, 68, 19, 8],
    [212, 872, 48, 15, 14],
    [304, 878, 70, 20, 21],
    [384, 871, 52, 16, 27],
    [462, 877, 64, 18, 35],
    [546, 871, 48, 15, 41],
    [620, 878, 68, 20, 47],
    [702, 872, 54, 16, 53],
    [778, 877, 60, 18, 57],
    [844, 867, 42, 15, 59],
    [908, 857, 50, 17, 65]
  ].map(([cx, cy, width, height, seed]) => stone(cx, cy, width, height, seed)),
  leafClump(56, 828, [[-58, 50, 14, -10], [56, 54, 14, 10], [-30, 64, 14, -7], [28, 68, 14, 7], [0, 74, 14, 2]], LEAF_LIGHT, LEAF, 3.5),
  leafClump(452, 826, [[-60, 46, 13, -10], [58, 48, 13, 10], [-30, 58, 13, -7], [30, 60, 13, 7], [0, 66, 13, 2]], LEAF_LIGHT, LEAF, 3.5),
  leafClump(810, 832, [[-56, 40, 12, -9], [54, 42, 12, 9], [-26, 52, 12, -6], [26, 54, 12, 6], [0, 58, 12, 2]], LEAF_LIGHT, LEAF, 3.5)
]

const woodChairBack = (cx, y) => [
  shade(cx, y + 3, 34, 6, CONCRETE),
  rect(cx - 27, y - 42, 9, 42, WOOD, OBJECT),
  rect(cx + 18, y - 42, 9, 42, WOOD, OBJECT),
  rect(cx - 18, y - 24, 36, 6, WOOD, DETAIL),
  rect(cx - 25, y - 86, 50, 42, COPPER_DARK, DETAIL),
  g(FLAT, [-15, 0, 15].map(dx => rect(cx + dx - 5, y - 84, 10, 40, WOOD))),
  path(P('M', cx - 29, y - 84, 'Q', cx, y - 96, cx + 29, y - 84, 'v', 10, 'Q', cx, y - 85, cx - 29, y - 74, 'Z'), WOOD, DETAIL),
  rect(cx - 31, y - 48, 62, 13, WOOD, { 'stroke-width': 5, rx: 4 })
]

const woodChairSide = (x, y, dir) => [
  shade(x + 18 * dir, y + 3, 34, 6, CONCRETE),
  path(P('M', x + 30 * dir, y, 'h', 10 * dir, 'v', -40, 'h', -10 * dir, 'Z'), WOOD, OBJECT),
  path(P('M', x - 5 * dir, y, 'h', 10 * dir, 'L', x + 4 * dir, y - 46, 'L', x - 6 * dir, y - 92, 'L', x - 16 * dir, y - 90, 'L', x - 6 * dir, y - 46, 'Z'), WOOD, OBJECT),
  stroke(P('M', x + 6 * dir, y - 18, 'h', 23 * dir), INK, 3.5),
  path(P('M', x - 8 * dir, y - 49, 'h', 52 * dir, 'v', 12, 'h', -52 * dir, 'Z'), WOOD, OBJECT)
]

const woodTable = (cx, y, width) => [
  shade(cx, y + 3, width / 2, 6, CONCRETE),
  rect(cx - width / 2 + 12, y - 54, 10, 54, COPPER, OBJECT),
  rect(cx + width / 2 - 22, y - 54, 10, 54, COPPER, OBJECT),
  rect(cx - width / 2 + 8, y - 56, width - 16, 9, COPPER, DETAIL),
  rect(cx - width / 2, y - 66, width, 12, COPPER_LIGHT, { 'stroke-width': 5, rx: 4 })
]

const parasol = (x, y) => [
  shade(x, y + 2, 26, 6, CONCRETE),
  rect(x - 18, y - 9, 36, 9, CONCRETE_DARK, { 'stroke-width': 5, rx: 3 }),
  tube(P('M', x, y - 9, 'V', y - 246), CONCRETE_LIGHT, 11, 4),
  path(P('M', x, y - 232, 'C', x + 22, y - 196, x + 26, y - 110, x + 16, y - 66, 'L', x + 6, y - 78, 'L', x, y - 64, 'L', x - 6, y - 78, 'L', x - 16, y - 66, 'C', x - 26, y - 110, x - 22, y - 196, x, y - 232, 'Z'), LEAF, OBJECT),
  stroke(P('M', x - 3, y - 224, 'Q', x - 12, y - 150, x - 7, y - 84, 'M', x + 3, y - 224, 'Q', x + 12, y - 150, x + 7, y - 84), LEAF_DARK, 3),
  rect(x - 22, y - 132, 44, 9, CREAM, { 'stroke-width': 3.5, rx: 3 }),
  oval(x, y - 248, 5, 5, CREAM, DETAIL)
]

const pot = (cx, y, width, height, fill) => [
  shade(cx, y + 2, width / 2 + 6, 6, CONCRETE),
  path(P('M', cx - width / 2, y - height, 'h', width, 'l', -6, height, 'h', 12 - width, 'Z'), fill, OBJECT),
  rect(cx - width / 2 - 4, y - height - 7, width + 8, 10, fill, { 'stroke-width': 5, rx: 4 })
]

const spikyPot = (cx, y) => [
  leafClump(cx, y - 44, [[-68, 60, 17, -8], [66, 58, 17, 8], [-44, 68, 17, -6, LEAF], [42, 66, 17, 6, LEAF], [-18, 74, 17, -3], [16, 70, 17, 3, LEAF]], LEAF_DARK, LEAF_LIGHT, 3.5),
  pot(cx, y, 44, 42, CREAM)
]

const bigTree = () => [
  tube(P('M', 490, 816, 'L', 532, 656), AMBER, 14, 4),
  tube(P('M', 572, 816, 'L', 546, 656), AMBER, 14, 4),
  path(P('M', 506, 814, 'C', 516, 720, 516, 620, 532, 540, 'C', 540, 506, 556, 490, 560, 452, 'L', 590, 458, 'C', 584, 506, 562, 524, 556, 560, 'C', 546, 630, 548, 720, 542, 814, 'Z'), COPPER_LIGHT),
  stroke(P('M', 524, 768, 'q', 6, -14, 4, -30, 'M', 536, 716, 'q', -6, -12, -2, -28, 'M', 538, 590, 'q', 8, -16, 8, -34), COPPER, 3.5),
  tube(P('M', 528, 824, 'L', 539, 656), AMBER, 14, 4),
  rect(520, 646, 38, 13, CREAM, { 'stroke-width': 3.5, rx: 4 }),
  stroke(P('M', 521, 610, 'q', 15, 8, 31, 2), INK, 3.5),
  foliage(610, 356, 94, 116, LEAF_DARK, LEAF, 41, 13, 6, 6),
  foliage(572, 428, 60, 58, LEAF, LEAF_LIGHT, 42, 10, 4, 6),
  foliage(650, 306, 62, 60, LEAF, LEAF_LIGHT, 43, 10, 4, 6),
  foliage(654, 430, 44, 42, LEAF_DARK, LEAF, 44, 9, 2, 6),
  foliage(580, 286, 42, 36, LEAF_LIGHT, LEAF, 45, 9, 2, 6),
  lantern(560, 400, 14, AMBER, false, 1.1),
  lantern(616, 346, 16, CREAM, true, 1.1),
  lantern(660, 398, 12, WARM, false, 1.1),
  lantern(514, 440, 30, AMBER, true, 1)
]

const palm = () => [
  path(P('M', 1142, 814, 'C', 1154, 660, 1154, 500, 1128, 334, 'L', 1146, 330, 'C', 1170, 500, 1172, 660, 1170, 814, 'Z'), COPPER_LIGHT),
  stroke(P('M', 1149, 770, 'q', 10, 6, 20, 0, 'M', 1152, 706, 'q', 9, 6, 19, 0, 'M', 1153, 640, 'q', 9, 6, 18, 0, 'M', 1152, 574, 'q', 9, 6, 17, 0, 'M', 1149, 508, 'q', 8, 6, 16, 0, 'M', 1144, 442, 'q', 8, 6, 16, 0, 'M', 1137, 380, 'q', 7, 5, 14, 0), COPPER, 3.5),
  frond(1138, 332, 1040, 412, -46, 30, 6, LEAF_DARK, LEAF),
  frond(1138, 332, 1180, 448, 34, 18, 5, LEAF_DARK, LEAF),
  frond(1138, 332, 1024, 270, -38, 32, 7, LEAF, LEAF_LIGHT),
  frond(1138, 332, 1180, 246, 24, 16, 5, LEAF, LEAF_LIGHT),
  frond(1138, 332, 1096, 192, -24, 28, 6, LEAF, LEAF_LIGHT),
  frond(1138, 332, 1084, 474, -40, 24, 6, LEAF, LEAF_LIGHT),
  oval(1138, 332, 11, 11, COPPER, DETAIL)
]

const terrace = () => [
  woodChairSide(636, 818, 1),
  woodTable(716, 818, 96),
  cup(700, 752),
  cup(726, 752),
  woodChairSide(1040, 818, -1),
  woodTable(960, 818, 96),
  cup(972, 752),
  parasol(1106, 808),
  woodChairBack(738, 866),
  woodChairBack(938, 866),
  spikyPot(1122, 876)
]

const shop = (...kids) => g({ transform: `translate(${SHOP_SHIFT} 0)` }, ...kids)

const scene = () =>
  el(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 1600 900',
      preserveAspectRatio: 'xMaxYMax meet',
      fill: 'none',
      stroke: INK,
      'stroke-width': 6,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round'
    },
    [shop(sky(), building()), lawn(), gardenLeftOfFrame(), shop(paving()), garden(), shop(bigTree(), palm(), terrace()), gardenFront()]
  )

const MAP = { cx: 300, cy: 426, half: 252, rise: 126, depth: 26, round: 0.3 }

const onMap = (u, v) => [MAP.cx + ((u - v) * MAP.half) / 2, MAP.cy + ((u + v) * MAP.rise) / 2]

const between = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

const mapTop = () => {
  const r = MAP.round
  return P(
    'M', onMap(-1 + r, -1), 'L', onMap(1 - r, -1), 'Q', onMap(1, -1), onMap(1, -1 + r),
    'L', onMap(1, 1 - r), 'Q', onMap(1, 1), onMap(1 - r, 1),
    'L', onMap(-1 + r, 1), 'Q', onMap(-1, 1), onMap(-1, 1 - r),
    'L', onMap(-1, -1 + r), 'Q', onMap(-1, -1), onMap(-1 + r, -1), 'Z'
  )
}

const mapSide = () => {
  const r = MAP.round
  const drop = ([x, y]) => [x, y + MAP.depth]
  const leftStart = onMap(-1, 1 - r)
  const leftCorner = onMap(-1, 1)
  const leftEnd = onMap(-1 + r, 1)
  const leftMid = between(between(leftStart, leftCorner), between(leftCorner, leftEnd))
  const rightStart = onMap(1, -1 + r)
  const rightCorner = onMap(1, -1)
  const rightEnd = onMap(1 - r, -1)
  const rightMid = between(between(rightStart, rightCorner), between(rightCorner, rightEnd))
  return P(
    'M', leftMid, 'L', drop(leftMid), 'Q', drop(between(leftCorner, leftEnd)), drop(leftEnd),
    'L', drop(onMap(1 - r, 1)), 'Q', drop(onMap(1, 1)), drop(onMap(1, 1 - r)),
    'L', drop(rightStart), 'Q', drop(between(rightStart, rightCorner)), drop(rightMid),
    'L', rightMid, 'Z'
  )
}

const MAP_PATHS = [
  [[-1.2, 0.22], [-0.62, 0.02], [-0.18, 0.3], [0.3, 0.06], [0.62, -0.5], [0.5, -1.2]],
  [[0.62, 1.2], [0.78, 0.8], [0.46, 0.42], [0.3, 0.06]]
]

const mapPath = points => spline(points.map(([u, v]) => onMap(u, v)), false)

const treeTop = (x, y, r, fill, mark) => [
  shade(x, y + r * 0.95, r * 0.8, r * 0.26, LEAF_LIGHT),
  oval(x, y, r, r, fill, { 'stroke-width': 6 }),
  stroke(P('M', x - r * 0.5, y - r * 0.18, 'q', r * 0.14, -r * 0.4, r * 0.52, -r * 0.44), mark, 5)
]

const pin = () => [
  shade(300, 410, 40, 12, LEAF_LIGHT),
  path(P('M', 300, 410, 'C', 270, 350, 180, 264, 180, 166, 'A', 120, 120, 0, 1, 1, 420, 166, 'C', 420, 264, 330, 350, 300, 410, 'Z'), COPPER, { 'stroke-width': 7 }),
  g(
    FLAT,
    path(P('M', 300, 388, 'C', 340, 330, 398, 252, 400, 166, 'A', 100, 100, 0, 0, 0, 356, 84, 'A', 112, 112, 0, 0, 1, 366, 216, 'C', 346, 290, 318, 340, 300, 388, 'Z'), COPPER_DARK),
    path(P('M', 208, 158, 'A', 94, 94, 0, 0, 1, 268, 76, 'A', 106, 106, 0, 0, 0, 226, 162, 'A', 9, 9, 0, 0, 1, 208, 158, 'Z'), COPPER_LIGHT)
  ),
  oval(300, 166, 50, 50, CREAM, { 'stroke-width': 6 })
]

const findUs = () =>
  el(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '0 0 600 600',
      fill: 'none',
      stroke: INK,
      'stroke-width': 7,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round'
    },
    [
      el('clipPath', { id: 'dd-o' }, [el('path', { d: mapTop() })]),
      path(mapSide(), LEAF_LIGHT),
      path(mapTop(), MAP_TILE, FLAT),
      g(
        { 'clip-path': 'url(#dd-o)' },
        MAP_PATHS.map(points => stroke(mapPath(points), INK, 34)),
        MAP_PATHS.map(points => stroke(mapPath(points), CREAM, 26))
      ),
      path(mapTop()),
      oval(380, 488, 36, 18, GLASS_DEEP, { 'stroke-width': 5 }),
      stroke(P('M', 360, 485, 'q', 10, -8, 24, -7), WHITE, 5),
      treeTop(138, 394, 30, LEAF, LEAF_LIGHT),
      treeTop(196, 358, 22, LEAF_DARK, LEAF),
      treeTop(446, 362, 26, LEAF, LEAF_LIGHT),
      treeTop(214, 472, 26, LEAF_DARK, LEAF),
      treeTop(488, 414, 18, LEAF_DARK, LEAF),
      pin()
    ]
  )

export const matTien = () => render(scene())
export const diaDiem = () => render(findUs())
