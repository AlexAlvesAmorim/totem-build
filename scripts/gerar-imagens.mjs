// Gera as ilustrações SVG dos produtos do catálogo fast-food (45 imagens: 15 por modo).
// Uso: node scripts/gerar-imagens.mjs
// Os ids abaixo devem bater com `imagem` em src/shared/catalogo.ts (arquivo = id + '.svg').
// Cada imagem é determinística (seed pelo id): pizza/burger/pastel/açaí variam
// por sabor, cobertura e tamanho — personagens de cada produto são diferentes.
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const saida = join(raiz, 'src', 'renderer', 'assets', 'produtos')

// ── utilidades ───────────────────────────────────────────────────────────────
function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.codePointAt(i), 16777619)
  return h >>> 0
}
function rng(seedStr) {
  let s = hashStr(seedStr)
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
const rr = (r, min, max) => min + r() * (max - min)
const escurecer = (hex, f) => {
  const n = parseInt(hex.slice(1), 16)
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)))
  return `#${[c(n >> 16 & 255), c(n >> 8 & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
const clarear = (hex, f) => {
  const n = parseInt(hex.slice(1), 16)
  const c = (v) => Math.min(255, Math.round(v + (255 - v) * f))
  return `#${[c(n >> 16 & 255), c(n >> 8 & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

function documento(id, cor, corpo) {
  const r = rng(`${id}-fundo`)
  let decor = ''
  for (let i = 0; i < 22; i++) {
    decor += `<circle cx="${rr(r, 0, 800).toFixed(0)}" cy="${rr(r, 0, 600).toFixed(0)}" r="${rr(r, 5, 26).toFixed(0)}" fill="#ffffff" opacity="${rr(r, 0.05, 0.13).toFixed(2)}"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" role="img" aria-label="${id}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${clarear(cor, 0.35)}"/><stop offset="1" stop-color="${escurecer(cor, 0.72)}"/>
</linearGradient>
<linearGradient id="dourado" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#f6c453"/><stop offset="1" stop-color="#d97706"/>
</linearGradient>
</defs>
<rect width="800" height="600" fill="url(#bg)"/>
${decor}
${corpo}
</svg>
`
}

// pontos dentro de um círculo (para as coberturas da pizza)
function pontosNoCirculo(r, cx, cy, raioMax, qtd) {
  const pts = []
  for (let i = 0; i < qtd; i++) {
    const ang = r() * Math.PI * 2
    const rad = raioMax * Math.sqrt(r())
    pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad])
  }
  return pts
}

// ── pizzas ───────────────────────────────────────────────────────────────────
function cobertura(r, tipo, x, y) {
  const rot = rr(r, 0, 360).toFixed(0)
  const t = (s) => `transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot})" ${s}`
  switch (tipo) {
    case 'pepperoni':
      return `<g ${t('')}><circle r="23" fill="#a52a2a" stroke="#7f1d1d" stroke-width="5"/><circle cx="-6" cy="-5" r="4" fill="#c45b4d"/><circle cx="7" cy="4" r="3" fill="#c45b4d"/><circle cx="0" cy="9" r="3" fill="#8f2424"/></g>`
    case 'calabresa':
      return `<g ${t('')}><circle r="21" fill="#b91c1c" stroke="#7f1d1d" stroke-width="4"/><circle cx="-6" cy="-4" r="4.5" fill="#f3e2c7"/><circle cx="6" cy="5" r="4" fill="#f3e2c7"/><circle cx="2" cy="-8" r="3" fill="#f3e2c7"/></g>`
    case 'bacon':
      return `<g ${t('')}><rect x="-19" y="-8" width="38" height="16" rx="7" fill="#8a4b2a"/><rect x="-19" y="-2" width="38" height="5" fill="#e8b4a0"/></g>`
    case 'frango':
      return `<g ${t('')}><ellipse rx="17" ry="12" fill="#e9c46a" stroke="#caa15a" stroke-width="3"/><circle cx="-12" cy="-12" r="6" fill="#fff7e6"/><circle cx="12" cy="-10" r="5" fill="#fff7e6"/></g>`
    case 'manjericao':
      return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="16" ry="9" fill="#16a34a" transform="rotate(${rot} ${x.toFixed(0)} ${y.toFixed(0)})"/>`
    case 'mussarela':
      return `<g ${t('')}><ellipse rx="20" ry="14" fill="#fff7e6" opacity="0.95"/><ellipse cx="-5" cy="-3" rx="9" ry="6" fill="#ffffff"/></g>`
    case 'presunto':
      return `<g ${t('')}><rect x="-15" y="-11" width="30" height="22" rx="8" fill="#f2a0b5" stroke="#dd7d99" stroke-width="3"/></g>`
    case 'ovo':
      return `<g ${t('')}><circle r="15" fill="#ffffff"/><circle r="7" fill="#fbbf24"/></g>`
    case 'azeitona':
      return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="#3f3f46"/><circle cx="${(x - 3).toFixed(0)}" cy="${(y - 3).toFixed(0)}" r="3" fill="#71717a"/>`
    case 'cebola':
      return `<path d="M ${(x - 14).toFixed(0)} ${y.toFixed(0)} A 14 14 0 0 1 ${(x + 14).toFixed(0)} ${y.toFixed(0)}" fill="none" stroke="#f5d0fe" stroke-width="5"/>`
    case 'pimentao':
      return `<rect x="${(x - 15).toFixed(0)}" y="${(y - 5).toFixed(0)}" width="30" height="10" rx="5" fill="#22c55e" transform="rotate(${rot} ${x.toFixed(0)} ${y.toFixed(0)})"/>`
    case 'queijo-manchado':
      return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr(r, 10, 18).toFixed(0)}" fill="${['#fbbf24', '#f59e0b', '#fde68a', '#d6c9a8'][Math.floor(r() * 4)]}" opacity="0.9"/>`
    default:
      return ''
  }
}

function pizza(r, sabor) {
  const cx = 400, cy = 300
  const molho = sabor === 'margherita' ? '#c0392b' : '#e8a34c'
  const molhoRaio = sabor === 'margherita' ? 186 : 168
  let cob = ''
  const colocar = (tipo, qtd) => {
    for (const [x, y] of pontosNoCirculo(r, cx, cy, 148, qtd)) cob += cobertura(r, tipo, x, y)
  }
  if (sabor === 'margherita') { colocar('mussarela', 7); colocar('manjericao', 8) }
  else if (sabor === 'pepperoni') colocar('pepperoni', 11)
  else if (sabor === 'calabresa') colocar('calabresa', 11)
  else if (sabor === 'frango') colocar('frango', 10)
  else if (sabor === 'queijos') colocar('queijo-manchado', 16)
  else if (sabor === 'portuguesa') { colocar('presunto', 6); colocar('ovo', 4); colocar('azeitona', 7); colocar('cebola', 5); colocar('pimentao', 5) }
  else if (sabor === 'bacon') {
    colocar('bacon', 12)
    let zig = `M ${cx - 130} ${cy - 60}`
    for (let i = 0; i < 8; i++) zig += ` L ${cx - 130 + (i + 0.5) * 34} ${cy - 60 + (i % 2 ? 22 : -6)} L ${cx - 130 + (i + 1) * 34} ${cy - 60}`
    cob += `<path d="${zig}" fill="none" stroke="#fb923c" stroke-width="9" stroke-linecap="round" opacity="0.9"/>`
  }
  return `
<ellipse cx="400" cy="512" rx="265" ry="34" fill="#000000" opacity="0.22"/>
<circle cx="400" cy="300" r="238" fill="#92400e"/>
<circle cx="400" cy="300" r="238" fill="none" stroke="#78350f" stroke-width="4"/>
<circle cx="400" cy="300" r="212" fill="#e8a34c"/>
<circle cx="400" cy="300" r="188" fill="${molho === '#c0392b' ? '#c0392b' : '#d98a1f'}"/>
<circle cx="400" cy="300" r="${molhoRaio}" fill="#f6c453"/>
${cob}`
}

// ── burgers ──────────────────────────────────────────────────────────────────
function burger(r, variante) {
  const cx = 400
  const duplo = variante === 'duplo'
  const bacon = ['bacon', 'duplo', 'casa'].includes(variante)
  const ovo = variante === 'casa'
  const corPatty = variante === 'frango' ? '#d99a35' : variante === 'veggie' ? '#7a5a36' : '#6b3f22'
  const grossura = variante === 'smash' ? 22 : 32
  let s = `<ellipse cx="400" cy="462" rx="255" ry="34" fill="#000000" opacity="0.22"/>
<ellipse cx="400" cy="438" rx="245" ry="36" fill="#e2e8f0"/>
<ellipse cx="400" cy="430" rx="245" ry="36" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="3"/>`
  // pão de baixo
  s += `<rect x="240" y="382" width="320" height="46" rx="23" fill="url(#dourado)"/>`
  // patty(s)
  const pattyY = 382 - grossura
  s += `<rect x="228" y="${pattyY}" width="344" height="${grossura}" rx="15" fill="${corPatty}"/>`
  if (variante === 'frango' || variante === 'veggie') {
    for (let i = 0; i < 16; i++) s += `<circle cx="${rr(r, 245, 555).toFixed(0)}" cy="${rr(r, pattyY + 5, pattyY + grossura - 5).toFixed(0)}" r="3.5" fill="${variante === 'frango' ? '#b45309' : '#4ade80'}"/>`
  }
  let topoQueijo = pattyY
  if (duplo) {
    s += `<rect x="228" y="${pattyY - grossura - 6}" width="344" height="${grossura}" rx="15" fill="${corPatty}"/>`
    topoQueijo = pattyY - grossura - 6
  }
  // queijo escorrendo
  if (variante !== 'veggie') {
    let drips = ''
    for (let i = 0; i < 5; i++) {
      const x = 255 + i * 68 + rr(r, -8, 8)
      drips += `M ${x.toFixed(0)} ${topoQueijo + 2} l 14 0 l -4 ${rr(r, 20, 38).toFixed(0)} l -6 ${rr(r, 18, 30).toFixed(0)} l -4 ${(-30).toFixed(0)} Z `
    }
    s += `<path d="M 222 ${topoQueijo} L 578 ${topoQueijo} L 578 ${topoQueijo + 14} L 222 ${topoQueijo + 14} Z M ${drips}" fill="#f59e0b"/>`
  }
  let y = topoQueijo - 6
  if (ovo) {
    s += `<ellipse cx="400" cy="${y - 6}" rx="52" ry="17" fill="#ffffff"/><circle cx="400" cy="${y - 8}" r="13" fill="#fbbf24"/>`
    y -= 14
  }
  if (bacon) {
    for (let i = 0; i < 3; i++) {
      const by = y - i * 13
      let onda = `M 245 ${by}`
      for (let x = 245; x < 555; x += 31) onda += ` q 15 ${i % 2 ? 9 : -9} 31 0`
      s += `<path d="${onda}" fill="none" stroke="#991b1b" stroke-width="13" stroke-linecap="round"/>`
      s += `<path d="${onda}" fill="none" stroke="#e8b4a0" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`
    }
    y -= 34
  }
  // alface ondulada + tomate
  let alface = `M 238 ${y} `
  for (let x = 238; x < 562; x += 27) alface += `q 13 -13 27 0 `
  s += `<path d="${alface} L 562 ${y + 16} L 238 ${y + 16} Z" fill="#4ade80"/>`
  s += `<rect x="258" y="${y - 24}" width="284" height="24" rx="12" fill="#ef4444"/>`
  // pão de cima com gergelim
  const topoY = y - 24
  s += `<path d="M 238 ${topoY} A 170 150 0 0 1 562 ${topoY} Z" fill="url(#dourado)"/>`
  for (let i = 0; i < 11; i++) {
    const ang = Math.PI * (0.15 + 0.7 * (i / 10))
    const sx = cx + Math.cos(ang) * 118, sy = topoY - Math.sin(ang) * 78
    s += `<ellipse cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" rx="9" ry="5" fill="#fff7e6" transform="rotate(${rr(r, -30, 30).toFixed(0)} ${sx.toFixed(0)} ${sy.toFixed(0)})"/>`
  }
  return s
}

// ── pastéis ──────────────────────────────────────────────────────────────────
function pastelMeio(r, sabor, cx = 400, base = 392, largura = 460) {
  const meia = largura / 2
  const topo = base - meia * 0.82
  let s = `<path d="M ${cx - meia} ${base} A ${meia} ${meia * 0.82} 0 0 1 ${cx + meia} ${base} Z" fill="url(#dourado)" stroke="#b45309" stroke-width="4"/>`
  // borda crocante (bolinhas ao redor do arco)
  for (let i = 0; i <= 14; i++) {
    const ang = Math.PI * (i / 14)
    const x = cx - Math.cos(ang) * meia, y = base - Math.sin(ang) * meia * 0.82
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(largura * 0.024).toFixed(0)}" fill="#d98a1f" stroke="#a55f16" stroke-width="2"/>`
  }
  // bolhas da massa
  for (let i = 0; i < 14; i++) {
    const x = rr(r, cx - meia + 40, cx + meia - 40), y = rr(r, topo + 46, base - 30)
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr(r, 5, 13).toFixed(0)}" fill="#f8cd7a" opacity="0.85"/>`
  }
  // recheio vazando na abertura
  const cores = { queijo: '#f6c453', carne: '#7c4a21', frango: '#e9c46a', pizza: '#e11d48', palmito: '#f5eeda', camarao: '#fb7185', chocolate: '#4a2c14', goiabada: '#e11d48' }
  const corRecheio = cores[sabor] ?? '#f6c453'
  s += `<path d="M ${cx - 130} ${base} Q ${cx} ${base + 26} ${cx + 130} ${base} Q ${cx} ${base - 22} ${cx - 130} ${base} Z" fill="${corRecheio}"/>`
  if (sabor === 'queijo' || sabor === 'pizza') s += `<path d="M ${cx - 60} ${base + 8} q 10 26 22 4 q 8 20 20 2" fill="none" stroke="#f6c453" stroke-width="10" stroke-linecap="round"/>`
  if (sabor === 'carne') for (let i = 0; i < 7; i++) s += `<ellipse cx="${rr(r, cx - 90, cx + 90).toFixed(0)}" cy="${base + rr(r, -4, 12).toFixed(0)}" rx="13" ry="8" fill="#5d3a17"/>`
  if (sabor === 'frango') for (let i = 0; i < 6; i++) s += `<circle cx="${rr(r, cx - 95, cx + 95).toFixed(0)}" cy="${(base + rr(r, -6, 8)).toFixed(0)}" r="7" fill="#fff7e6"/>`
  if (sabor === 'camarao') for (let i = 0; i < 3; i++) s += `<path d="M ${cx - 70 + i * 70} ${base - 8} q 18 -14 30 2 q -16 12 -30 -2 Z" fill="#fda4af" stroke="#e11d48" stroke-width="3"/>`
  if (sabor === 'goiabada') s += `<rect x="${cx - 105}" y="${base - 6}" width="210" height="13" rx="6" fill="#be123c"/>`
  if (sabor === 'chocolate') for (let i = 0; i < 12; i++) s += `<circle cx="${rr(r, cx - meia + 60, cx + meia - 60).toFixed(0)}" cy="${rr(r, topo + 60, base - 40).toFixed(0)}" r="4" fill="#ffffff" opacity="0.9"/>`
  return s
}
function pastel(r, sabor) {
  return `<ellipse cx="400" cy="452" rx="270" ry="34" fill="#000000" opacity="0.22"/>
<ellipse cx="400" cy="428" rx="260" ry="34" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="3"/>
<g transform="rotate(-7 400 300)">${pastelMeio(r, sabor)}</g>`
}
function miniPasteis(r) {
  let s = `<ellipse cx="400" cy="448" rx="280" ry="36" fill="#000000" opacity="0.22"/>
<ellipse cx="400" cy="424" rx="270" ry="36" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="3"/>`
  const pos = [[250, 300], [400, 272], [550, 300], [322, 372], [478, 372], [400, 392]]
  for (const [x, y] of pos) s += pastelMeio(r, 'queijo', x, y + 34, 158)
  return s
}

// ── açaí (tamanhos) ──────────────────────────────────────────────────────────
function acai(r, rotulo, escala) {
  let s = `<ellipse cx="400" cy="492" rx="${(200 * escala).toFixed(0)}" ry="26" fill="#000000" opacity="0.25"/>
<g transform="translate(400 478) scale(${escala}) translate(-400 -478)">`
  // tigela
  s += `<path d="M 252 296 L 548 296 L 506 448 Q 400 486 294 448 Z" fill="#4c1d95"/>
<path d="M 252 296 L 548 296 L 538 348 L 262 348 Z" fill="#5b21b6" opacity="0.85"/>
<ellipse cx="400" cy="296" rx="150" ry="27" fill="#7c3aed"/>
<ellipse cx="400" cy="293" rx="136" ry="21" fill="#3b0764"/>
<path d="M 320 290 q 40 -12 80 0 q 40 12 80 0" fill="none" stroke="#c4b5fd" stroke-width="5" opacity="0.5" stroke-linecap="round"/>`
  // coberturas sobre a superfície
  for (let i = 0; i < 5; i++) { // banana
    const x = rr(r, 295, 505), y = rr(r, 262, 292)
    s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rr(r, 0, 360).toFixed(0)})"><circle r="16" fill="#fef3c7" stroke="#fde68a" stroke-width="3"/><circle r="8" fill="#fde68a"/></g>`
  }
  for (let i = 0; i < 4; i++) { // morango
    const x = rr(r, 300, 500), y = rr(r, 254, 286), rot = rr(r, -24, 24).toFixed(0)
    s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot})"><path d="M 0 16 C -15 2 -13 -14 0 -10 C 13 -14 15 2 0 16 Z" fill="#e11d48"/><path d="M -8 -13 L 0 -19 L 8 -13 L 3 -9 L -3 -9 Z" fill="#16a34a"/></g>`
  }
  for (let i = 0; i < 16; i++) { // granola
    const x = rr(r, 285, 515), y = rr(r, 256, 294)
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr(r, 3.5, 6).toFixed(0)}" fill="#d6a860"/>`
  }
  for (let i = 0; i < 4; i++) { // leite ninho (bolotinhas brancas)
    const x = rr(r, 300, 500), y = rr(r, 258, 288)
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr(r, 8, 12).toFixed(0)}" fill="#ffffff" opacity="0.95"/>`
  }
  // calda de morango + colher
  let calda = `M 292 282 `
  for (let x = 292; x < 508; x += 27) calda += `q 13 ${rr(r, -8, 10).toFixed(0)} 27 0 `
  s += `<path d="${calda}" fill="none" stroke="#f472b6" stroke-width="6" stroke-linecap="round" opacity="0.9"/>
<rect x="512" y="196" width="19" height="118" rx="9" fill="#cbd5e1" transform="rotate(24 521 255)"/>
<ellipse cx="482" cy="300" rx="24" ry="15" fill="#e2e8f0" transform="rotate(24 482 300)"/>
</g>`
  s += `<text x="400" y="552" text-anchor="middle" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#ffffff" opacity="0.92">${rotulo}</text>`
  return s
}

// ── bebidas e acompanhamentos ────────────────────────────────────────────────
function refrigerante(r) {
  let bolhas = ''
  for (let i = 0; i < 10; i++) bolhas += `<circle cx="${rr(r, 348, 452).toFixed(0)}" cy="${rr(r, 210, 440).toFixed(0)}" r="${rr(r, 3, 8).toFixed(0)}" fill="#ffffff" opacity="0.35"/>`
  return `<ellipse cx="400" cy="478" rx="110" ry="18" fill="#000000" opacity="0.22"/>
<rect x="335" y="150" width="130" height="322" rx="16" fill="#dc2626"/>
<rect x="335" y="150" width="130" height="322" rx="16" fill="url(#bg)" opacity="0.35"/>
<ellipse cx="400" cy="152" rx="65" ry="13" fill="#cbd5e1"/>
<ellipse cx="400" cy="150" rx="52" ry="10" fill="#e2e8f0"/>
<rect x="386" y="144" width="28" height="10" rx="4" fill="#94a3b8"/>
<rect x="335" y="262" width="130" height="84" fill="#ffffff" opacity="0.92"/>
<circle cx="400" cy="304" r="24" fill="none" stroke="#dc2626" stroke-width="7"/>
<rect x="352" y="162" width="16" height="300" rx="8" fill="#ffffff" opacity="0.3"/>
${bolhas}`
}
function suco(r) {
  let s = `<ellipse cx="400" cy="472" rx="120" ry="18" fill="#000000" opacity="0.22"/>
<path d="M 318 206 L 482 206 L 456 456 Q 400 470 344 456 Z" fill="#fb923c" stroke="#ea580c" stroke-width="4"/>
<ellipse cx="400" cy="206" rx="82" ry="14" fill="#fdba74"/>`
  for (let i = 0; i < 14; i++) s += `<circle cx="${rr(r, 340, 460).toFixed(0)}" cy="${rr(r, 230, 440).toFixed(0)}" r="${rr(r, 3, 7).toFixed(0)}" fill="#ea580c" opacity="0.55"/>`
  s += `<rect x="428" y="104" width="17" height="128" rx="8" fill="#ef4444" transform="rotate(16 436 168)"/>
<rect x="434" y="104" width="7" height="128" fill="#ffffff" opacity="0.75" transform="rotate(16 436 168)"/>
<g transform="translate(322 196) rotate(-18)"><circle r="27" fill="#ffedd5" stroke="#f97316" stroke-width="6"/><path d="M 0 0 L 0 -22 M 0 0 L 19 -11 M 0 0 L 19 11 M 0 0 L 0 22 M 0 0 L -19 11 M 0 0 L -19 -11" stroke="#f97316" stroke-width="3"/></g>`
  return s
}
function milkshake(r) {
  let s = `<ellipse cx="400" cy="476" rx="115" ry="18" fill="#000000" opacity="0.22"/>
<path d="M 462 140 L 488 96 L 508 106 L 482 152 Z" fill="#f9a8d4"/>`
  s += `<path d="M 330 214 L 470 214 L 448 452 Q 400 466 352 452 Z" fill="#fbcfe8" stroke="#f9a8d4" stroke-width="4"/>
<ellipse cx="400" cy="214" rx="70" ry="12" fill="#f9a8d4"/>`
  for (let i = 0; i < 10; i++) s += `<circle cx="${rr(r, 350, 450).toFixed(0)}" cy="${rr(r, 240, 430).toFixed(0)}" r="${rr(r, 4, 9).toFixed(0)}" fill="#ffffff" opacity="0.7"/>`
  s += `<ellipse cx="400" cy="196" rx="76" ry="24" fill="#ffffff"/>
<ellipse cx="400" cy="172" rx="56" ry="20" fill="#ffffff"/>
<ellipse cx="400" cy="150" rx="34" ry="15" fill="#ffffff"/>
<circle cx="400" cy="130" r="15" fill="#e11d48"/>
<path d="M 400 118 q 10 -16 24 -18" fill="none" stroke="#65a30d" stroke-width="4" stroke-linecap="round"/>
<rect x="452" y="196" width="17" height="120" rx="8" fill="#db2777" transform="rotate(-18 460 256)"/>
<rect x="458" y="196" width="7" height="120" fill="#ffffff" opacity="0.75" transform="rotate(-18 460 256)"/>`
  return s
}
function caldoCana(r) {
  let s = `<ellipse cx="400" cy="474" rx="118" ry="18" fill="#000000" opacity="0.22"/>`
  for (const [x, rot] of [[318, -14], [338, -5], [478, 10]]) {
    s += `<g transform="rotate(${rot} ${x} 400)"><rect x="${x - 11}" y="96" width="22" height="330" rx="10" fill="#84cc16"/>
<path d="M ${x - 11} 160 L ${x + 11} 160 M ${x - 11} 230 L ${x + 11} 230 M ${x - 11} 300 L ${x + 11} 300" stroke="#65a30d" stroke-width="5"/></g>`
  }
  s += `<path d="M 326 214 L 462 214 L 444 452 Q 400 464 356 452 Z" fill="#d9f99d" stroke="#84cc16" stroke-width="4"/>
<ellipse cx="400" cy="214" rx="68" ry="12" fill="#ecfccb"/>
<rect x="428" y="112" width="16" height="124" rx="8" fill="#65a30d" transform="rotate(14 436 174)"/>`
  for (let i = 0; i < 8; i++) s += `<circle cx="${rr(r, 352, 448).toFixed(0)}" cy="${rr(r, 240, 430).toFixed(0)}" r="${rr(r, 3, 7).toFixed(0)}" fill="#ffffff" opacity="0.65"/>`
  return s
}
function fritas(r) {
  let s = `<ellipse cx="400" cy="478" rx="150" ry="20" fill="#000000" opacity="0.22"/>`
  for (let i = 0; i < 13; i++) {
    const x = 308 + i * 15.5 + rr(r, -3, 3), h = rr(r, 105, 185), rot = rr(r, -13, 13)
    s += `<rect x="${x.toFixed(0)}" y="${(330 - h).toFixed(0)}" width="24" height="${h.toFixed(0)}" rx="8" fill="#fbbf24" stroke="#d97706" stroke-width="3" transform="rotate(${rot.toFixed(0)} ${x.toFixed(0)} 330)"/>`
  }
  s += `<path d="M 292 318 Q 400 268 508 318 L 478 462 Q 400 480 322 462 Z" fill="#dc2626"/>
<path d="M 292 318 Q 400 268 508 318 L 500 356 Q 400 312 300 356 Z" fill="#b91c1c"/>
<circle cx="400" cy="404" r="34" fill="#ffffff"/>
<path d="M 400 384 l 6 13 14 2 -10 10 2 14 -12 -7 -12 7 2 -14 -10 -10 14 -2 Z" fill="#dc2626"/>`
  return s
}
function onionRings(r) {
  let s = `<ellipse cx="400" cy="466" rx="235" ry="32" fill="#000000" opacity="0.22"/>
<ellipse cx="400" cy="442" rx="225" ry="32" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="3"/>`
  for (let i = 0; i < 9; i++) {
    const x = rr(r, 285, 515), y = rr(r, 300, 415), rad = rr(r, 30, 48)
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(0)}" fill="none" stroke="#d99a35" stroke-width="17"/>
<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(0)}" fill="none" stroke="#f4c26a" stroke-width="7" stroke-dasharray="70 400" transform="rotate(${rr(r, 0, 360).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`
  }
  return s
}
function nuggets(r) {
  let s = `<ellipse cx="400" cy="472" rx="210" ry="24" fill="#000000" opacity="0.22"/>`
  for (let i = 0; i < 8; i++) {
    const x = rr(r, 300, 500), y = rr(r, 252, 330), rot = rr(r, 0, 360).toFixed(0)
    s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot})"><ellipse rx="42" ry="29" fill="#d99a35" stroke="#92400e" stroke-width="4"/><circle cx="-12" cy="-6" r="4" fill="#b45309"/><circle cx="10" cy="6" r="4" fill="#b45309"/><circle cx="4" cy="-12" r="3" fill="#f4c26a"/></g>`
  }
  s += `<path d="M 278 322 L 522 322 L 500 458 Q 400 476 300 458 Z" fill="#b45309"/>
<path d="M 278 322 L 522 322 L 516 362 L 284 362 Z" fill="#92400e"/>
<circle cx="400" cy="408" r="26" fill="#fde68a"/>`
  return s
}
function paoAlho(r) {
  let s = `<ellipse cx="400" cy="452" rx="275" ry="34" fill="#000000" opacity="0.22"/>
<ellipse cx="400" cy="418" rx="262" ry="56" fill="#92400e"/>
<ellipse cx="400" cy="408" rx="262" ry="56" fill="#b45309"/>`
  for (let i = 0; i < 4; i++) {
    const x = 272 + i * 86, y = 372
    s += `<g transform="translate(${x} ${y}) rotate(-18)"><ellipse rx="47" ry="34" fill="#f3d9a4" stroke="#c98a3d" stroke-width="5"/><ellipse rx="33" ry="22" fill="#fde68a"/>`
    for (let j = 0; j < 6; j++) s += `<circle cx="${rr(r, -24, 24).toFixed(0)}" cy="${rr(r, -13, 13).toFixed(0)}" r="3" fill="#65a30d"/>`
    s += `</g>`
  }
  return s
}

// ── catálogo de imagens (espelha src/shared/catalogo.ts) ─────────────────────
const ITENS = []
const add = (id, cor, desenhar) => ITENS.push({ id, cor, desenhar })

const PIZZAS = [
  ['margherita', 'margherita', '#c2410c'],
  ['pepperoni', 'pepperoni', '#b91c1c'],
  ['calabresa', 'calabresa', '#9a3412'],
  ['frango-catupiry', 'frango', '#d97706'],
  ['quatro-queijos', 'queijos', '#eab308'],
  ['portuguesa', 'portuguesa', '#15803d'],
  ['bacon-cheddar', 'bacon', '#7c2d12'],
]
for (const [slug, sabor, cor] of PIZZAS) add(`pizzaria-${slug}`, cor, (r) => pizza(r, sabor))

const BURGERS = [
  ['smash', 'smash', '#d97706'],
  ['cheeseburger', 'cheese', '#dc2626'],
  ['bacon-burger', 'bacon', '#991b1b'],
  ['duplo', 'duplo', '#7c2d12'],
  ['frango', 'frango', '#f59e0b'],
  ['veggie', 'veggie', '#16a34a'],
  ['da-casa', 'casa', '#b45309'],
]
for (const [slug, variante, cor] of BURGERS) add(`burgueria-${slug}`, cor, (r) => burger(r, variante))

const PASTEIS = [
  ['queijo', 'queijo', '#d97706'],
  ['carne', 'carne', '#b45309'],
  ['frango-catupiry', 'frango', '#f59e0b'],
  ['pizza', 'pizza', '#dc2626'],
  ['palmito', 'palmito', '#65a30d'],
  ['camarao', 'camarao', '#ea580c'],
  ['chocolate', 'chocolate', '#78350f'],
  ['goiabada-queijo', 'goiabada', '#db2777'],
]
for (const [slug, sabor, cor] of PASTEIS) add(`pastelaria-${slug}`, cor, (r) => pastel(r, sabor))

add('pastelaria-mini-pasteis', '#92400e', (r) => miniPasteis(r))
add('pizzaria-batata-frita', '#f59e0b', (r) => fritas(r))
add('burgueria-batata-frita', '#f59e0b', (r) => fritas(r))
add('pizzaria-pao-de-alho', '#a16207', (r) => paoAlho(r))
add('burgueria-onion-rings', '#d97706', (r) => onionRings(r))
add('burgueria-nuggets', '#b45309', (r) => nuggets(r))
for (const modo of ['pizzaria', 'burgueria', 'pastelaria']) add(`${modo}-refrigerante-lata`, '#dc2626', (r) => refrigerante(r))
add('pizzaria-suco-natural', '#ea580c', (r) => suco(r))
add('pastelaria-suco-laranja', '#f97316', (r) => suco(r))
add('pastelaria-caldo-de-cana', '#84cc16', (r) => caldoCana(r))
add('pizzaria-milkshake', '#db2777', (r) => milkshake(r))
add('burgueria-milkshake', '#db2777', (r) => milkshake(r))
for (const modo of ['pizzaria', 'burgueria', 'pastelaria']) {
  add(`${modo}-acai-300`, '#7c3aed', (r) => acai(r, '300ml', 0.82))
  add(`${modo}-acai-500`, '#6d28d9', (r) => acai(r, '500ml', 1))
  add(`${modo}-acai-700`, '#5b21b6', (r) => acai(r, '700ml', 1.16))
}

// ── escrita ──────────────────────────────────────────────────────────────────
if (existsSync(saida)) rmSync(saida, { recursive: true })
mkdirSync(saida, { recursive: true })
for (const item of ITENS) {
  const r = rng(item.id)
  writeFileSync(join(saida, `${item.id}.svg`), documento(item.id, item.cor, item.desenhar(r)))
}
console.log(`OK: ${ITENS.length} imagens geradas em src/renderer/assets/produtos`)
