import { useState } from 'react'
import type { MouseEventHandler } from 'react'
import { Check, ShieldCheck, X } from 'lucide-react'

interface Props {
  onLiberado: () => void
  onBloqueado: () => void
}

export default function Idade({ onLiberado, onBloqueado }: Props) {
  const [selecao, setSelecao] = useState<'sim' | 'nao' | null>(null)

  const handleSim: MouseEventHandler<HTMLButtonElement> = () => {
    setSelecao('sim')
    setTimeout(onLiberado, 600)
  }

  const handleNao: MouseEventHandler<HTMLButtonElement> = () => {
    setSelecao('nao')
    setTimeout(onBloqueado, 600)
  }

  return (
    <div className="totem-page">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

      <div className="relative flex-1 min-h-0 overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-8 py-8">
        <div className="relative mb-7 animate-pop">
          <div className="absolute inset-0 rounded-full bg-amber-500/20 animate-ping-soft" />
          <div className="relative w-36 h-36 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl flex items-center justify-center shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)]">
            <ShieldCheck size={76} strokeWidth={1.6} className="text-amber-300" />
          </div>
          <span className="absolute -bottom-2 -right-2 bg-amber-500 text-slate-950 text-lg font-black px-3 py-1 rounded-full shadow-lg">
            18+
          </span>
        </div>

        <span className="glass-chip text-slate-300 mb-4">VERIFICAÇÃO DE MAIORIDADE</span>

        <h1 className="text-[clamp(2.4rem,5vw,4rem)] font-black text-center leading-tight tracking-tight">
          Você tem 18 anos ou mais?
        </h1>
        <p className="text-xl text-slate-400 text-center mt-3 max-w-[560px]">
          Alguns itens têm venda restrita por lei. Confirme para continuar.
        </p>

        <div className="grid sm:grid-cols-2 gap-5 w-full max-w-[720px] mt-10">
          <button
            onClick={handleSim}
            disabled={selecao === 'nao'}
            className={`rounded-[2rem] p-7 border text-left transition-all duration-200 active:scale-[0.98] backdrop-blur-xl ${
              selecao === 'sim'
                ? 'border-emerald-400 bg-emerald-500/20 shadow-[0_24px_50px_-14px_rgba(16,185,129,0.55)] scale-[1.02]'
                : 'border-white/12 bg-white/[0.06] hover:border-emerald-400/60'
            } ${selecao === 'nao' ? 'opacity-40' : ''}`}
          >
            <span className="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center mb-4 shadow-[0_16px_30px_-10px_rgba(16,185,129,0.7)]">
              <Check size={30} strokeWidth={3} />
            </span>
            <span className="block text-2xl font-black leading-tight">Sim, tenho 18+</span>
            <span className="block text-slate-400 font-semibold mt-1">Quero continuar</span>
          </button>

          <button
            onClick={handleNao}
            disabled={selecao === 'sim'}
            className={`rounded-[2rem] p-7 border text-left transition-all duration-200 active:scale-[0.98] backdrop-blur-xl ${
              selecao === 'nao'
                ? 'border-red-400 bg-red-500/20 shadow-[0_24px_50px_-14px_rgba(239,68,68,0.55)] scale-[1.02]'
                : 'border-white/12 bg-white/[0.06] hover:border-red-400/60'
            } ${selecao === 'sim' ? 'opacity-40' : ''}`}
          >
            <span className="w-14 h-14 rounded-2xl bg-red-500 flex items-center justify-center mb-4 shadow-[0_16px_30px_-10px_rgba(239,68,68,0.7)]">
              <X size={30} strokeWidth={3} />
            </span>
            <span className="block text-2xl font-black leading-tight">Não, sou menor</span>
            <span className="block text-slate-400 font-semibold mt-1">Encerrar atendimento</span>
          </button>
        </div>

        {selecao === 'nao' && (
          <div className="mt-8 max-w-[640px] w-full p-5 rounded-3xl bg-red-500/15 border border-red-400/40 text-red-200 text-xl font-semibold text-center animate-pop">
            Acesso negado. Este conteúdo é restrito a maiores de 18 anos.
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
