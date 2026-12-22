import { useEffect, useRef, useState } from 'react'
import type { MouseEventHandler } from 'react'
import { Check, Printer, ReceiptText, Wifi, WifiOff } from 'lucide-react'
import { api } from '@/services/api'
import { Barcode } from '@/components/primitives'

interface Props {
  produto: string
  valor: number
  onFinalizar: () => void
  tempoRestante: number
}

type StatusImpressao = 'pendente' | 'impresso' | 'erro'

export default function Sucesso({
  produto,
  valor,
  onFinalizar,
  tempoRestante,
}: Props) {
  const [statusImpressao, setStatusImpressao] = useState<StatusImpressao>('pendente')
  const [online, setOnline] = useState<boolean>(api.estaOnline())
  const [segundosRestantes, setSegundosRestantes] = useState<number>(tempoRestante)
  const jaImprimiu = useRef(false)

  // Solicita impressão do comprovante assim que a tela monta (funciona offline).
  // A venda NÃO é salva aqui: quem grava é a tela Pagamento, uma única vez.
  useEffect(() => {
    if (jaImprimiu.current) return
    jaImprimiu.current = true

    const imprimir = async () => {
      try {
        const resultado = await api.imprimirComprovante({
          produto,
          valor,
          data: new Date().toISOString(),
        })
        setStatusImpressao(resultado.sucesso ? 'impresso' : 'erro')
      } catch {
        setStatusImpressao('erro')
      }
    }
    imprimir()

    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [produto, valor])

  // Contagem regressiva real até voltar ao início
  useEffect(() => {
    if (segundosRestantes <= 0) {
      onFinalizar()
      return
    }
    const timer = setTimeout(() => setSegundosRestantes((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [segundosRestantes, onFinalizar])

  const handleFinalizar: MouseEventHandler<HTMLButtonElement> = () => {
    onFinalizar()
  }

  const progresso = tempoRestante > 0 ? Math.max(0, Math.min(100, (segundosRestantes / tempoRestante) * 100)) : 0

  return (
    <div className="totem-page">
      <div className="absolute top-24 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

      <div className="relative flex-1 min-h-0 overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-6 py-6">
        <div className="relative mb-5 animate-pop">
          <div className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping-soft" />
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-[0_30px_60px_-14px_rgba(16,185,129,0.65)]">
            <Check size={50} strokeWidth={3.2} />
          </div>
        </div>

        <h1 className="text-[clamp(2rem,4.5vw,3.4rem)] font-black tracking-tight text-center leading-tight">
          Pagamento <span className="text-gradient">confirmado!</span>
        </h1>

        {/* Recibo */}
        <div className="receipt-paper w-full max-w-[440px] rounded-[1.75rem] px-7 pt-6 pb-5 mt-7 -rotate-1 animate-slide-up">
          <div className="flex flex-col items-center pb-4 border-b border-dashed border-slate-300">
            <span className="inline-flex items-center gap-2 font-black tracking-[0.2em] text-slate-500 text-sm">
              <ReceiptText size={18} /> COMPROVANTE
            </span>
            <span className="text-2xl font-black mt-1">TOTEM BUILD</span>
          </div>

          <div className="py-4 space-y-3 text-lg">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-bold">Produto</span>
              <span className="font-black text-right">{produto}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-bold">Valor</span>
              <span className="font-black text-emerald-600 text-2xl">R$ {valor.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-slate-500 font-bold inline-flex items-center gap-2">
                <Printer size={19} /> Impressão
              </span>
              <span
                className={`font-black ${
                  statusImpressao === 'impresso'
                    ? 'text-emerald-600'
                    : statusImpressao === 'erro'
                      ? 'text-red-500'
                      : 'text-amber-600'
                }`}
              >
                {statusImpressao === 'impresso'
                  ? 'Impresso'
                  : statusImpressao === 'erro'
                    ? 'Erro ao imprimir'
                    : 'Imprimindo…'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 font-bold">Venda salva</span>
              <span className="font-black text-emerald-600">Localmente</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-slate-500 font-bold">Conexão</span>
              <span className={`font-black inline-flex items-center gap-2 ${online ? 'text-emerald-600' : 'text-amber-600'}`}>
                {online ? <Wifi size={19} /> : <WifiOff size={19} />}
                {online ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-300 pt-4">
            <Barcode seedText={`${produto}|${valor.toFixed(2)}`} />
            <div className="text-center text-slate-400 font-mono text-sm mt-2 tracking-[0.3em]">
              OBRIGADO PELA COMPRA
            </div>
          </div>
        </div>

        {!online && (
          <div className="mt-5 max-w-[520px] w-full p-4 rounded-3xl bg-amber-400/15 border border-amber-300/40 text-amber-200 text-lg font-bold text-center">
            Sem internet. Venda salva localmente e sincroniza quando a conexão voltar.
          </div>
        )}

        <div className="w-full max-w-[440px] mt-7">
          <div className="flex justify-between text-slate-400 font-bold mb-2">
            <span>Retornando ao início</span>
            <span className="text-white font-black">{segundosRestantes}s</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-1000 ease-linear"
              style={{ width: `${progresso}%` }}
            />
          </div>
        </div>

        <button
          onClick={handleFinalizar}
          className="btn-totem-secondary mt-6 h-[64px] px-10 rounded-[1.5rem] text-xl font-black"
        >
          FINALIZAR AGORA
        </button>
        </div>
      </div>
    </div>
  )
}
