import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEventHandler } from 'react'
import { Check, Printer, ReceiptText, Wifi, WifiOff } from 'lucide-react'
import { api } from '@/services/api'
import { Barcode } from '@/components/primitives'
import { formatarMoeda } from '@/utils/format'

interface Props {
  produto: string
  valor: number
  onFinalizar: () => void
  tempoRestante: number
}

type StatusImpressao = 'pendente' | 'impresso' | 'erro'

/**
 * Contagem regressiva isolada: o tick de 1s re-renderiza só esta barra,
 * não o recibo inteiro (rerender-split, vercel-react-best-practices).
 */
function ContagemRegressivaInicio({ totalSegundos, onFinalizar }: { totalSegundos: number; onFinalizar: () => void }) {
  const [restantes, setRestantes] = useState(totalSegundos)
  const finalizouRef = useRef(false)
  const onFinalizarRef = useRef(onFinalizar)
  useEffect(() => {
    onFinalizarRef.current = onFinalizar
  }, [onFinalizar])

  useEffect(() => {
    if (restantes <= 0) {
      if (!finalizouRef.current) {
        finalizouRef.current = true
        onFinalizarRef.current()
      }
      return
    }
    const timer = setTimeout(() => setRestantes((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [restantes])

  const progresso = totalSegundos > 0 ? Math.max(0, Math.min(100, (restantes / totalSegundos) * 100)) : 0
  return (
    <div className="w-full max-w-[440px] mt-7">
      <div className="flex justify-between text-slate-400 font-bold mb-2">
        <span>Retornando ao início</span>
        <span className="text-white font-black tabular-nums">{restantes}s</span>
      </div>
      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden" aria-hidden="true">
        <div
          className="h-full w-full rounded-full bg-emerald-500 origin-left transition-transform duration-1000 ease-linear"
          style={{ transform: `scaleX(${progresso / 100})` }}
        />
      </div>
    </div>
  )
}

export default function Sucesso({
  produto,
  valor,
  onFinalizar,
  tempoRestante,
}: Props) {
  const [statusImpressao, setStatusImpressao] = useState<StatusImpressao>('pendente')
  const [online, setOnline] = useState<boolean>(api.estaOnline())
  const jaImprimiu = useRef(false)

  const imprimirComprovante = useCallback(async () => {
    setStatusImpressao('pendente')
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
  }, [produto, valor])

  // Solicita impressão do comprovante assim que a tela monta (funciona offline).
  // A venda NÃO é salva aqui: quem grava é a tela Pagamento, uma única vez.
  useEffect(() => {
    if (jaImprimiu.current) return
    jaImprimiu.current = true
    void imprimirComprovante()
  }, [imprimirComprovante])

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleFinalizar: MouseEventHandler<HTMLButtonElement> = () => {
    onFinalizar()
  }

  return (
    <div className="totem-page">

      <div className="relative flex-1 min-h-0 overflow-y-auto">
        <div className="min-h-full flex flex-col items-center justify-center px-6 py-6">
        <div className="relative mb-5 animate-pop">
          <div className="absolute inset-0 rounded-full bg-emerald-400/30 animate-ping-soft" />
          <div className="relative w-24 h-24 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_20px_40px_-14px_rgba(16,185,129,0.45)]">
            <Check size={50} strokeWidth={3.2}  aria-hidden/>
          </div>
        </div>

        <h1 className="text-[clamp(2rem,4.5vw,3.4rem)] font-black tracking-tight text-center leading-tight text-balance">
          Pagamento confirmado!
        </h1>

        {/* Recibo */}
        <div className="receipt-paper w-full max-w-[440px] rounded-[1.75rem] px-7 pt-6 pb-5 mt-7 -rotate-1 animate-slide-up">
          <div className="flex flex-col items-center pb-4 border-b border-dashed border-slate-300">
            <span className="inline-flex items-center gap-2 font-bold text-slate-500 text-sm">
              <ReceiptText size={18} aria-hidden /> Comprovante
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
              <span className="font-black text-emerald-600 text-2xl tabular-nums">{formatarMoeda(valor)}</span>
            </div>
            <div className="flex justify-between items-center gap-4">
              <span className="text-slate-500 font-bold inline-flex items-center gap-2">
                <Printer size={19}  aria-hidden/> Impressão
              </span>
              <span
                role="status"
                aria-live="polite"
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
                {online ? <Wifi size={19}  aria-hidden/> : <WifiOff size={19}  aria-hidden/>}
                {online ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-300 pt-4">
            <Barcode seedText={`${produto}|${valor}`} />
            <div className="text-center text-slate-400 font-mono text-sm mt-2 tracking-[0.3em]">
              Obrigado pela compra
            </div>
          </div>
        </div>

        {!online && (
          <div role="status" aria-live="polite" className="mt-5 max-w-[520px] w-full p-4 rounded-3xl bg-amber-400/15 border border-amber-300/40 text-amber-200 text-lg font-bold text-center">
            Sem internet. Venda salva localmente e sincroniza quando a conexão voltar.
          </div>
        )}

        {statusImpressao === 'erro' && (
          <div className="mt-6 flex flex-col items-center gap-3" role="alert">
            <p className="text-amber-200 text-lg font-bold text-center max-w-[440px]">
              Não foi possível imprimir o comprovante. Confira a impressora e tente de novo.
            </p>
            <button
              onClick={() => void imprimirComprovante()}
              className="btn-totem-primary h-[60px] px-10 rounded-[1.5rem] text-xl font-black inline-flex items-center gap-3"
            >
              <Printer size={24} aria-hidden /> Imprimir comprovante de novo
            </button>
          </div>
        )}

        <ContagemRegressivaInicio totalSegundos={tempoRestante} onFinalizar={onFinalizar} />

        <button
          onClick={handleFinalizar}
          className="btn-totem-secondary mt-6 h-[64px] px-10 rounded-[1.5rem] text-xl font-black"
        >
          Finalizar agora
        </button>
        </div>
      </div>
    </div>
  )
}
