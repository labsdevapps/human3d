// MakeHuman makro hedef karışımı (hedef verisi CC0, formüller MakeHuman human.py'den).
export const MIN_AGE = 1, MID_AGE = 25, MAX_AGE = 90;
export const ageFromYears = y => y < MID_AGE ? (y - MIN_AGE) / ((MID_AGE - MIN_AGE) * 2)
  : (y - MID_AGE) / ((MAX_AGE - MID_AGE) * 2) + 0.5;
export const yearsFromAge = a => a < 0.5 ? MIN_AGE + (MID_AGE - MIN_AGE) * 2 * a
  : MID_AGE + (MAX_AGE - MID_AGE) * 2 * (a - 0.5);

export function ageWeights(age) {
  if (age < 0.5) {
    const young = Math.max(0, (age - 0.1875) * 3.2);
    return { baby: Math.max(0, 1 - age * 5.333), child: Math.max(0, Math.min(1, 5.333 * age) - young), young, old: 0 };
  }
  const old = Math.max(0, age * 2 - 1);
  return { baby: 0, child: 0, young: 1 - old, old };
}
const triple = (v, a, b, c) => {
  const hi = Math.max(0, v * 2 - 1), lo = Math.max(0, 1 - v * 2);
  return { [a]: lo, [b]: 1 - hi - lo, [c]: hi };
};

async function loadGzip(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Veri indirilemedi: ${url} (${response.status})`);
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Bu tarayıcı sıkıştırılmış kıyafet verisini açmayı desteklemiyor.');
  }
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export async function loadData(base = 'data/') {
  const [m, t, idx, skel, skin, mo, ha, cb, bdb] = await Promise.all([
    fetch(base + 'body_mesh.bin').then(r => r.arrayBuffer()),
    fetch(base + 'targets.bin').then(r => r.arrayBuffer()),
    fetch(base + 'targets.json').then(r => r.json()),
    fetch(base + 'skeleton.json').then(r => r.json()),
    fetch(base + 'skin.bin').then(r => r.arrayBuffer()),
    fetch(base + 'mouth.bin').then(r => r.arrayBuffer()),
    fetch(base + 'hair.bin').then(r => r.arrayBuffer()),
    loadGzip(base + 'clothes.bin.gz'),
    fetch(base + 'bodies.bin').then(r => r.arrayBuffer()),
  ]);
  // kaş + kirpik varyantları (hepsi tek dosyada; köşe = gövde yüzeyine 3 referans + ağırlık + ofset)
  const hl = new DataView(ha).getUint32(0, true), hh = JSON.parse(new TextDecoder().decode(new Uint8Array(ha, 4, hl)));
  const hb = 4 + hl, hf = hh.offsets, hn = hh.variants.reduce((a, v) => Math.max(a, v.vOff + v.nV), 0);
  const hair = { ...hh, refs: new Uint16Array(ha, hb + hf.refs, hn * 3), wts: new Float32Array(ha, hb + hf.wts, hn * 3),
    offs: new Float32Array(ha, hb + hf.offs, hn * 3), cols: new Uint8Array(ha, hb + hf.cols, hn), tris: new Uint32Array(ha, hb + hf.tris, hh.variants.reduce((a, v) => Math.max(a, (v.tOff + v.nTri) * 3), 0)) };
  // ağız: diş + dil + boşluk (köşe = 3 referans köşe + ağırlık + ofset; bkz. tools/convert_makehuman.py)
  const ml = new DataView(mo).getUint32(0, true), mh = JSON.parse(new TextDecoder().decode(new Uint8Array(mo, 4, ml)));
  const mb = 4 + ml, mf = mh.offsets, mn = mh.nT + mh.nG + mh.nC;
  const mouth = { ...mh, n: mn,
    refs: new Uint16Array(mo, mb + mf.refs, mn * 3), wts: new Float32Array(mo, mb + mf.wts, mn * 3),
    offs: new Float32Array(mo, mb + mf.offs, mn * 3), cols: new Uint8Array(mo, mb + mf.cols, mn * 3),
    jaws: new Uint8Array(mo, mb + mf.jaws, mn), tris: new Uint16Array(mo, mb + mf.tris, mh.nTri * 3) };
  // giysiler (clothes.bin): saç ile aynı düzen, renkler RGB (3 bayt/köşe)
  const cl = new DataView(cb).getUint32(0, true), cjson = JSON.parse(new TextDecoder().decode(new Uint8Array(cb, 4, cl)));
  const cbase = 4 + cl, cof = cjson.offsets, cnV = cjson.variants.reduce((a, v) => Math.max(a, v.vOff + v.nV), 0);
  const clothes = { ...cjson, refs: new Uint16Array(cb, cbase + cof.refs, cnV * 3), wts: new Float32Array(cb, cbase + cof.wts, cnV * 3),
    offs: new Float32Array(cb, cbase + cof.offs, cnV * 3), cols: new Uint8Array(cb, cbase + cof.cols, cnV * 3), skidx: new Uint8Array(cb, cbase + cof.skidx, cnV * 4), skwt: new Uint8Array(cb, cbase + cof.skwt, cnV * 4),
    tris: new Uint32Array(cb, cbase + cof.tris, cjson.variants.reduce((a, v) => Math.max(a, (v.tOff + v.nTri) * 3), 0)) };
  // kas gövdeleri (bodies.bin): giysilerle aynı düzen, ek olarak uv
  const bdl = new DataView(bdb).getUint32(0, true), bjson = JSON.parse(new TextDecoder().decode(new Uint8Array(bdb, 4, bdl)));
  const bbase = 4 + bdl, bof = bjson.offsets, bnV = bjson.variants.reduce((a, v) => Math.max(a, v.vOff + v.nV), 0);
  const bodies = { ...bjson, refs: new Uint16Array(bdb, bbase + bof.refs, bnV * 3), wts: new Float32Array(bdb, bbase + bof.wts, bnV * 3),
    offs: new Float32Array(bdb, bbase + bof.offs, bnV * 3), uv: new Float32Array(bdb, bbase + bof.uv, bnV * 2),
    skidx: new Uint8Array(bdb, bbase + bof.skidx, bnV * 4), skwt: new Uint8Array(bdb, bbase + bof.skwt, bnV * 4),
    tris: new Uint32Array(bdb, bbase + bof.tris, bjson.variants.reduce((a, v) => Math.max(a, (v.tOff + v.nTri) * 3), 0)) };
  const bl = new DataView(m).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(m, 4, bl)));
  const b = 4 + bl, o = h.offsets;
  return {
    nKept: h.nKept, nBody: h.nBody, nExp: h.nExp, nTri: h.nTri,
    basePos: new Float32Array(m, b + o.basePos, h.nKept * 3),
    expPos: new Uint16Array(m, b + o.expPos, h.nExp),
    expUV: new Float32Array(m, b + o.expUV, h.nExp * 2),
    tris: new Uint16Array(m, b + o.tris, h.nTri * 3),
    targets: new Int16Array(t), index: idx,
    skel: skel.bones, mouth, hair, clothes, bodies,
    skinIdx: new Uint8Array(skin, 0, h.nBody * 4), skinW: new Uint8Array(skin, h.nBody * 4, h.nBody * 4),
  };
}


const REGION_SHAPES = {
  shoulders: { y: 0.705, sigma: 0.060, x: 0.22, z: 0.045, side: 0 },
  chest:     { y: 0.625, sigma: 0.060, x: 0.105, z: 0.18, side: 0 },
  waist:     { y: 0.525, sigma: 0.060, x: 0.16, z: 0.12, side: 0 },
  hips:      { y: 0.435, sigma: 0.060, x: 0.17, z: 0.10, side: 0 },
  arms:      { y: 0.615, sigma: 0.105, x: 0.17, z: 0.11, side: 1 },
  thighs:    { y: 0.315, sigma: 0.095, x: 0.18, z: 0.10, side: 2 },
  calves:    { y: 0.145, sigma: 0.075, x: 0.15, z: 0.085, side: 2 }
};
function makeRegionTargets(data) {
  const { basePos, nBody } = data;
  let minY = Infinity, maxY = -Infinity, zCenter = 0;
  for (let i = 0; i < nBody; i++) {
    const y = basePos[i * 3 + 1];
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    zCenter += basePos[i * 3 + 2];
  }
  zCenter /= nBody;
  const height = Math.max(1e-5, maxY - minY);
  const targets = {};
  for (const [name, cfg] of Object.entries(REGION_SHAPES)) {
    const delta = new Float32Array(nBody * 3);
    for (let i = 0; i < nBody; i++) {
      const k = i * 3, x = basePos[k], y = (basePos[k + 1] - minY) / height, z = basePos[k + 2] - zCenter;
      let mask = Math.exp(-0.5 * ((y - cfg.y) / cfg.sigma) ** 2);
      const ax = Math.abs(x);
      if (cfg.side === 1) mask *= Math.max(0, Math.min(1, (ax - 0.22) / 0.32));
      if (cfg.side === 2) mask *= Math.max(0, Math.min(1, (ax - 0.08) / 0.24));
      delta[k] = x * cfg.x * mask;
      delta[k + 2] = z * cfg.z * mask;
    }
    targets[name] = delta;
  }
  return targets;
}

export class Body {
  constructor(data) {
    this.d = data;
    this.p = { gender: 0.5, age: ageFromYears(30), muscle: 0.5, weight: 0.5, race: [0, 0, 1], face: {}, regions: { shoulders: 50, chest: 50, waist: 50, hips: 50, arms: 50, thighs: 50, calves: 50 } };
    this.regionTargets = makeRegionTargets(data);   // face: özellik -> -1..1
    this.pos = new Float32Array(data.nKept * 3);
  }
  weights() {
    const { gender, age, muscle, weight, race } = this.p;
    const G = { male: gender, female: 1 - gender }, A = ageWeights(age);
    const M = triple(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle');
    const W = triple(weight, 'minweight', 'averageweight', 'maxweight');
    const R = { african: race[0], asian: race[1], caucasian: race[2] };
    const out = [];
    for (const [g, gv] of Object.entries(G)) for (const [a, av] of Object.entries(A)) {
      const ga = gv * av; if (ga < 1e-4) continue;
      for (const [r, rv] of Object.entries(R)) if (rv > 1e-4) out.push([`${r}-${g}-${a}`, ga * rv]);
      for (const [m, mv] of Object.entries(M)) for (const [w, wv] of Object.entries(W)) {
        const x = ga * mv * wv; if (x > 1e-4) out.push([`universal-${g}-${a}-${m}-${w}`, x]);
      }
    }
    for (const [k, v] of Object.entries(this.p.face)) if (Math.abs(v) > 1e-3) out.push([`face-${k}-${v < 0 ? 'neg' : 'pos'}`, Math.abs(v)]);
    return out;
  }
  apply() {
    const { nKept, basePos, targets, index } = this.d, pos = this.pos;
    pos.set(basePos);
    for (const [name, w] of this.weights()) {
      const e = index[name]; if (!e) continue;
      const k = w * e.scale, off = e.offset >> 1;
      for (let i = 0, n = nKept * 3; i < n; i++) pos[i] += k * targets[off + i];
    }
    // Bölgesel hedefler aynı gerçek gövde köşelerine delta ekler; animasyon/iskelet akışını korur.
    for (const [name, amount] of Object.entries(this.p.regions || {})) {
      const target = this.regionTargets[name], strength = (amount - 50) / 50;
      if (!target || Math.abs(strength) < 1e-3) continue;
      for (let i = 0; i < target.length; i++) pos[i] += target[i] * strength;
    }
    return pos;
  }
  years() { return yearsFromAge(this.p.age); }
}
