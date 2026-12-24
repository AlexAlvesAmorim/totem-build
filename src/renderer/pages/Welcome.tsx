import { useState } from 'react'
import type { KeyboardEventHandler, MouseEventHandler } from 'react'
import { ArrowRight, Clock, Play, Printer, QrCode, UtensilsCrossed } from 'lucide-react'
import { floatStyle } from '@/components/primitives'
import { imagemProduto } from '@/assets/produtos'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onIniciar: () => void
  onAdmin: () => void
}

export default function Welcome({ onIniciar, onAdmin }: Props) {
  const [, setToques] = useState(0)
  const [mostraAdmin, setMostraAdmin] = useState(false)

  const handleIniciar: MouseEventHandler<HTMLButtonElement> = () => {
    onIniciar()
  }

  // 5 toques no logo revelam o acesso administrativo
  const registrarToque = () => {
    setToques((t) => {
      const proximo = t + 1
      if (proximo >= 5) {
        setMostraAdmin(true)
        return 0
      }
      return proximo
    })
  }
  const handleLogo: MouseEventHandler<HTMLDivElement> = registrarToque
  const handleLogoKey: KeyboardEventHandler<HTMLDivElement> = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      registrarToque()
    }
  }

  return (
    <div className="totem-page">

      <div className="relative flex-1 min-h-0 grid lg:grid-cols-[1.05fr_0.95fr] items-center gap-10 max-w-[1200px] w-full mx-auto px-8 lg:px-12 py-10 overflow-y-auto">
        {/* Coluna principal */}
        <div className="flex flex-col items-start animate-slide-up">
          <span className="glass-chip text-slate-200 mb-6">
            <UtensilsCrossed size={18} className="text-[var(--totem-accent)]" />
            Autoatendimento fast-food
          </span>

          <div
            onClick={handleLogo}
            onKeyDown={handleLogoKey}
            role="button"
            tabIndex={0}
            aria-label="Totem Build — 5 toques revelam a administração"
            className="cursor-pointer active:scale-[0.98] transition-transform duration-150 select-none text-left"
          >
            <div className="text-[clamp(4rem,9vw,7.5rem)] font-black leading-[0.95] tracking-tight">
              TOTEM<span className="text-[var(--totem-accent)]">.</span>
            </div>
            <div className="text-[clamp(1.6rem,3vw,2.6rem)] font-bold text-slate-300 leading-snug mt-2">
              Pizza, burger, pastel e açaí, <span className="text-white">sem fila.</span>
            </div>
          </div>

          <p className="text-xl text-slate-400 mt-5 max-w-[520px] leading-relaxed">
            Escolha o modo do seu pedido, pague com PIX em segundos e retire no balcão.
          </p>

          <button
            onClick={handleIniciar}
            className="btn-totem-primary mt-9 h-[76px] px-10 rounded-[1.75rem] text-[1.7rem] font-black inline-flex items-center gap-4"
          >
            <Play size={30} fill="currentColor" />
            Iniciar atendimento
            <ArrowRight size={28} />
          </button>
          <span className="mt-4 text-slate-500 text-lg font-semibold animate-pulse">
            Toque para começar
          </span>

          {mostraAdmin && (
            <button
              onClick={onAdmin}
              className="mt-6 btn-totem-secondary h-16 px-8 rounded-3xl text-xl font-bold"
            >
              ADMINISTRAÇÃO
            </button>
          )}

          <div className="flex flex-wrap gap-3 mt-10">
            <span className="glass-chip text-slate-200">
              <QrCode size={18} className="text-emerald-300" /> PIX em segundos
            </span>
            <span className="glass-chip text-slate-200">
              <Printer size={18} className="text-[var(--totem-accent)]" /> Comprovante do pedido
            </span>
            <span className="glass-chip text-slate-200">
              <Clock size={18} className="text-amber-300" /> Pronto em poucos minutos
            </span>
          </div>
        </div>

        {/* Colagem de produtos (vitrine) */}
        <div className="relative hidden md:block h-[520px]">
          <div
            className="absolute left-0 top-6 w-[340px] rounded-[2rem] overflow-hidden border border-white/15 shadow-[0_35px_70px_-20px_rgba(0,0,0,0.7)] animate-floaty"
            style={floatStyle(-3)}
          >
            <img
              src={imagemProduto('pizzaria-pepperoni.svg')}
              alt="Pizza Pepperoni"
              width={800}
              height={600}
              className="h-44 w-full object-cover"
              draggable={false}
            />
            <div className="bg-white/[0.07] backdrop-blur-xl px-6 py-5 flex items-end justify-between">
              <div>
                <div className="text-xl font-black leading-tight">Pizza Pepperoni</div>
                <div className="text-slate-400 font-semibold">Pizzaria · no forno</div>
              </div>
              <div className="text-2xl font-black text-emerald-300 tabular-nums">{formatarMoeda(44.9)}</div>
            </div>
          </div>

          <div
            className="absolute right-0 top-[240px] w-[300px] rounded-[2rem] overflow-hidden border border-white/15 shadow-[0_35px_70px_-20px_rgba(0,0,0,0.7)] animate-floaty"
            style={floatStyle(3, 1.2)}
          >
            <img
              src={imagemProduto('burgueria-bacon-burger.svg')}
              alt="Bacon Burger"
              width={800}
              height={600}
              className="h-40 w-full object-cover"
              draggable={false}
            />
            <div className="bg-white/[0.07] backdrop-blur-xl px-6 py-5 flex items-end justify-between">
              <div>
                <div className="text-xl font-black leading-tight">Bacon Burger</div>
                <div className="text-slate-400 font-semibold">Burgueria · artesanal</div>
              </div>
              <div className="text-2xl font-black text-emerald-300 tabular-nums">{formatarMoeda(28.9)}</div>
            </div>
          </div>

          <div
            className="absolute left-2 bottom-0 z-10 glass-chip !px-6 !py-4 text-lg text-white shadow-[0_25px_50px_-15px_rgba(0,0,0,0.7)] animate-floaty"
            style={floatStyle(-1, 2.1)}
          >
            <span className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
              <QrCode size={22} />
            </span>
            Pague com PIX e retire na hora
          </div>
        </div>
      </div>
    </div>
  )
}
