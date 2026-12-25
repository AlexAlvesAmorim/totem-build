import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { Check, Croissant, CupSoda, Pizza, Sandwich, ShoppingBag, Sparkles } from 'lucide-react'

type IconeProduto = typeof Pizza

export function iconePorProduto(nome: string, categoria?: string): IconeProduto {
  const texto = `${nome} ${categoria ?? ''}`.toLowerCase()
  if (texto.includes('pizza')) return Pizza
  if (texto.includes('pastel')) return Croissant
  if (texto.includes('burger') || texto.includes('hamburguer') || texto.includes('sanduiche')) return Sandwich
  if (
    texto.includes('refrigerante') ||
    texto.includes('suco') ||
    texto.includes('milkshake') ||
    texto.includes('caldo de cana') ||
    texto.includes('bebida')
  )
    return CupSoda
  if (categoria === 'produto' || texto.includes('lanche')) return ShoppingBag
  return Sparkles
}

interface ProductArtProps {
  nome: string
  categoria?: string
  cor?: string
  className?: string
  iconSize?: number
}

/** Área de arte do produto: gradiente na cor do produto + ícone grande em relevo. */
export function ProductArt({ nome, categoria, cor = '#2563eb', className = '', iconSize = 92 }: ProductArtProps) {
  const Icone = iconePorProduto(nome, categoria)
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ background: `linear-gradient(135deg, ${cor}, ${cor}b3)` }}
    >
      <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/15" />
      <div className="absolute -left-8 -bottom-14 w-36 h-36 rounded-full border-[14px] border-white/10" />
      <div className="absolute right-10 bottom-5 w-16 h-16 rounded-full bg-white/10" />
      <Icone
        size={iconSize}
        strokeWidth={1.4}
        className="text-white relative drop-shadow-[0_16px_24px_rgba(0,0,0,0.35)]"
       aria-hidden/>
    </div>
  )
}

interface StepperProps {
  etapas: readonly string[]
  atual: number
}

/** Indicador de progresso do fluxo (1 · 2 · 3) como nas referências. */
export function Stepper({ etapas, atual }: StepperProps) {
  return (
    <ol className="flex items-center justify-center gap-3 w-full max-w-[560px] mx-auto px-4" aria-label="Progresso do pedido">
      {etapas.map((etapa, indice) => {
        const concluida = indice < atual
        const ativa = indice === atual
        return (
          <li key={etapa} className="flex items-center gap-3 flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                aria-current={ativa ? 'step' : undefined}
                className={`w-11 h-11 rounded-full flex items-center justify-center font-black text-lg transition-colors duration-200 ${
                  concluida
                    ? 'bg-emerald-500 text-white'
                    : ativa
                      ? 'text-white shadow-[0_12px_28px_-8px_rgba(0,0,0,0.6)]'
                      : 'bg-white/10 text-slate-400 border border-white/15'
                }`}
                style={
                  ativa
                    ? {
                        backgroundColor: 'var(--totem-primary, #2563eb)',
                      }
                    : undefined
                }
              >
                {concluida ? <Check size={22} strokeWidth={3}  aria-hidden/> : indice + 1}
              </div>
              <span
                className={`text-sm font-bold whitespace-nowrap ${ativa ? 'text-white' : 'text-slate-400'}`}
              >
                {etapa}
                {ativa && <span className="sr-only"> (etapa atual)</span>}
                {concluida && <span className="sr-only"> (concluída)</span>}
              </span>
            </div>
            {indice < etapas.length - 1 && (
              <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden mb-6" aria-hidden="true">
                <div
                  className="h-full w-full rounded-full bg-emerald-500 origin-left transition-transform duration-200"
                  style={{ transform: `scaleX(${indice < atual ? 1 : 0})` }}
                />
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * QR Code decorativo determinístico (testes visuais).
 * Em produção o PSP fornece o BR Code real e o QR deve ser gerado por
 * biblioteca própria a partir dele — este desenho apenas reproduz
 * fielmente o layout de um QR para o modo teste/demo.
 */
export function PseudoQRCode({ value, size = 240 }: { value: string; size?: number }) {
  const retangulos = useMemo(() => desenharPseudoQR(value, size), [value, size])
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-2xl bg-white p-2"
      role="img"
      aria-label="QR Code Pix"
    >
      {retangulos.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
    </svg>
  )
}

function desenharPseudoQR(value: string, size: number) {
  const N = 25
  let seed = 2166136261
  for (const ch of value) seed = Math.imul(seed ^ ch.codePointAt(0)!, 16777619)
  const proximo = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed % 100 < 45
  }

  const celulas: boolean[] = []
  for (let i = 0; i < N * N; i++) celulas.push(proximo())

  const noFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8)

  const cell = size / N
  const retangulos: Array<{ x: number; y: number; w: number; h: number; fill: string }> = []

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (noFinder(x, y)) continue
      if (celulas[y * N + x]) {
        retangulos.push({ x: x * cell, y: y * cell, w: cell, h: cell, fill: '#0f172a' })
      }
    }
  }

  const desenharFinder = (cx: number, cy: number) => {
    retangulos.push({ x: cx * cell, y: cy * cell, w: 7 * cell, h: 7 * cell, fill: '#0f172a' })
    retangulos.push({ x: (cx + 1) * cell, y: (cy + 1) * cell, w: 5 * cell, h: 5 * cell, fill: '#ffffff' })
    retangulos.push({ x: (cx + 2) * cell, y: (cy + 2) * cell, w: 3 * cell, h: 3 * cell, fill: '#0f172a' })
  }
  desenharFinder(0, 0)
  desenharFinder(N - 7, 0)
  desenharFinder(0, N - 7)

  return retangulos
}

/** Código de barras decorativo do recibo. */
export function Barcode({ seedText }: { seedText: string }) {
  const barras: number[] = []
  let seed = 5381
  for (const ch of seedText) seed = Math.imul(seed ^ ch.codePointAt(0)!, 33)
  for (let i = 0; i < 42; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    barras.push(1 + (seed % 3))
  }
  return (
    <div className="flex items-stretch justify-center gap-[2px] h-12" aria-hidden="true">
      {barras.map((w, i) => (
        <div key={i} className="bg-slate-900" style={{ width: `${w * 2}px` }} />
      ))}
    </div>
  )
}

export const floatStyle = (rot: number, delay = 0): CSSProperties =>
  ({ '--float-rot': `${rot}deg`, animationDelay: `${delay}s` }) as CSSProperties
