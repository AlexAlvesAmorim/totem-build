import { useState, useEffect, useCallback, useRef } from 'react'
import type { MouseEventHandler } from 'react'
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Copy,
  CreditCard,
  FlaskConical,
  Printer,
  QrCode,
  ReceiptText,
  X,
} from 'lucide-react'
import { pagamento } from '@/services/pagamento'
import { ProductArt, PseudoQRCode } from '@/components/primitives'
import { imagemProduto } from '@/assets/produtos'
import { formatarMoeda } from '@/utils/format'

interface FormaPagamento {
  id: string
  nome: string
  descricao: string
  cor: string
  Icone: typeof QrCode
}

const FORMAS_PAGAMENTO: FormaPagamento[] = [
  { id: 'pix', nome: 'PIX', descricao: 'Aprovação em segundos, direto no celular', cor: '#059669', Icone: QrCode },
  { id: 'cartao', nome: 'Cartão de Crédito', descricao: 'Crédito e débito na tela', cor: '#7c3aed', Icone: CreditCard },
  { id: 'dinheiro', nome: 'Dinheiro', descricao: 'Pague e retire seu troco', cor: '#d97706', Icone: Banknote },
]

interface Props {
  produto: string
  valor: number
  imagem?: string
  onConcluir: () => void
  onCancelar: () => void
  modoTeste: boolean
}

export default function Pagamento({
  produto,
  valor,
  imagem,
  onConcluir,
  onCancelar,
  modoTeste,
}: Props) {
  const [selecao, setSelecao] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [qrCode, setQrCode] = useState<{
    qrCode: string
    pixCopiaECola: string
    expiraEm: string
    idTransacao: string
    valor: number
  } | null>(null)
  const [tempoRestante, setTempoRestante] = useState<number>(0)
  const [confirmado, setConfirmado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const iniciarTimerExpiracao = useCallback((expiraEm: string) => {
    if (timerRef.current) clearInterval(timerRef.current)
    const fim = new Date(expiraEm).getTime()
    timerRef.current = setInterval(() => {
      const agora = new Date().getTime()
      const restante = Math.max(0, Math.ceil((fim - agora) / 1000))
      setTempoRestante(restante)
      if (restante <= 0) {
        if (timerRef.current) clearInterval(timerRef.current)
        setErro('O QR Code expirou. Gere um novo.')
      }
    }, 1000)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const gerarPix = async () => {
    setCarregando(true)
    setErro(null)
    try {
      const resultado = await pagamento.gerarCobrancaPix(produto, valor)
      if (resultado.sucesso && resultado.qrCode) {
        setQrCode(resultado.qrCode)
        iniciarTimerExpiracao(resultado.qrCode.expiraEm)
      } else {
        setErro(resultado.erro || 'Erro ao gerar QR Code Pix')
      }
    } catch {
      setErro('Erro ao gerar QR Code Pix')
    } finally {
      setCarregando(false)
    }
  }

  const copiarPix: MouseEventHandler<HTMLButtonElement> = () => {
    if (!qrCode) return
    navigator.clipboard.writeText(qrCode.pixCopiaECola).then(() => {
      // feedback visual poderia ser um toast simples
    })
  }

  const cancelarPix: MouseEventHandler<HTMLButtonElement> = async () => {
    if (!qrCode) return
    await pagamento.cancelarCobrancaPix()
    setQrCode(null)
    setTempoRestante(0)
    setErro(null)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const verificarPix = async () => {
    if (!qrCode) return
    setCarregando(true)
    try {
      const confirmacao = await pagamento.confirmarPagamentoPix(qrCode.idTransacao)
      if (confirmacao.aprovado) {
        // A venda é gravada uma única vez, aqui. Se falhar, não avança para o Sucesso.
        const salvo = await pagamento.registrarVendaLocal(produto, valor)
        if (!salvo) {
          setErro('Pagamento aprovado, mas falhou ao salvar a venda. Avise o suporte.')
          return
        }
        setConfirmado(true)
        setTimeout(() => {
          onConcluir()
        }, 1500)
      } else {
        setErro('Pagamento não confirmado. Tente novamente.')
      }
    } catch {
      setErro('Erro ao confirmar pagamento. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  const handleSelecionar: MouseEventHandler<HTMLButtonElement> = (event) => {
    setSelecao(event.currentTarget.dataset.id ?? '')
    setQrCode(null)
    setErro(null)
    setConfirmado(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }

  const handleConfirmar: MouseEventHandler<HTMLButtonElement> = async () => {
    if (!selecao) return

    if (selecao === 'pix') {
      if (!qrCode) {
        await gerarPix()
        return
      }
      if (confirmado) {
        onConcluir()
        return
      }
      await verificarPix()
      return
    }

    // Cartão ou Dinheiro: confirmação direta
    setCarregando(true)
    try {
      if (modoTeste) {
        await new Promise((resolve) => setTimeout(resolve, 1500))
      }
      const salvo = await pagamento.registrarVendaLocal(produto, valor)
      if (!salvo) {
        setErro('Falha ao salvar a venda. Tente novamente.')
        return
      }
      onConcluir()
    } catch {
      setErro('Erro ao processar pagamento. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  const formaSelecionada = FORMAS_PAGAMENTO.find((f) => f.id === selecao)
  const urlImagem = imagemProduto(imagem)

  return (
    <div className="totem-page">
      <div className="flex-1 min-h-0 overflow-y-auto px-6 lg:px-10 pb-8 pt-2">
        <div className="max-w-[1150px] w-full mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-[clamp(2rem,4vw,3.2rem)] font-black tracking-tight leading-none text-balance">
                Pagamento
              </h1>
              <p className="text-lg text-slate-400 font-semibold mt-2">
                Confira o pedido e escolha como pagar
              </p>
            </div>
            <button
              onClick={onCancelar}
              className="btn-totem-secondary h-14 px-6 rounded-2xl text-lg font-bold inline-flex items-center gap-2 shrink-0"
            >
              <ArrowLeft size={22} /> Voltar
            </button>
          </div>

          <div className="grid lg:grid-cols-[400px_1fr] gap-6 items-start pb-4">
            {/* Resumo do pedido / recibo */}
            <aside className="panel-totem !p-0 overflow-hidden animate-slide-up">
              {urlImagem ? (
                <img
                  src={urlImagem}
                  alt={produto}
                  width={800}
                  height={600}
                  className="h-40 w-full object-cover rounded-t-[2rem]"
                  draggable={false}
                />
              ) : (
                <ProductArt nome={produto} className="h-40 rounded-t-[2rem]" iconSize={84} />
              )}
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-400">
                    <ReceiptText size={18} aria-hidden /> Seu pedido
                  </span>
                  {modoTeste && (
                    <span className="glass-chip !py-1 text-amber-300 border-amber-400/40">
                      <FlaskConical size={16} /> Modo teste
                    </span>
                  )}
                </div>

                <div className="text-2xl font-black leading-tight">{produto}</div>
                <div className="text-slate-400 font-semibold mt-1">
                  {formaSelecionada ? `Pagamento via ${formaSelecionada.nome}` : 'Forma de pagamento pendente'}
                </div>

                <div className="border-t border-dashed border-white/15 my-5" />

                <div className="flex justify-between text-lg font-semibold text-slate-300">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatarMoeda(valor)}</span>
                </div>
                <div className="flex justify-between items-end mt-2">
                  <span className="text-lg font-semibold text-slate-300">Total</span>
                  <span className="text-4xl font-black tabular-nums">{formatarMoeda(valor)}</span>
                </div>

                <div className="flex items-center gap-2 mt-5 text-slate-400 font-semibold">
                  <Printer size={18} className="text-[var(--totem-accent)]" />
                  Comprovante impresso ao concluir
                </div>
              </div>
            </aside>

            {/* Métodos + fluxo PIX */}
            <section className="flex flex-col gap-4 animate-slide-up">
              {FORMAS_PAGAMENTO.map((forma) => {
                const selecionada = selecao === forma.id
                const Icone = forma.Icone
                return (
                  <button
                    key={forma.id}
                    data-id={forma.id}
                    onClick={handleSelecionar}
                    className={`w-full flex items-center gap-5 p-4 rounded-[1.75rem] border text-left transition-[transform,border-color,background-color,box-shadow] duration-200 active:scale-[0.99] backdrop-blur-xl ${
                      selecionada
                        ? 'border-emerald-400/70 bg-emerald-400/10 shadow-[0_22px_45px_-16px_rgba(16,185,129,0.5)]'
                        : 'border-white/12 bg-white/[0.05] hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-14 h-14 shrink-0 rounded-3xl flex items-center justify-center text-white shadow-lg"
                      style={{ background: `linear-gradient(135deg, ${forma.cor}, ${forma.cor}b3)` }}
                    >
                      <Icone size={28} strokeWidth={2} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-2xl font-black leading-tight">{forma.nome}</span>
                      <span className="block text-slate-400 font-semibold">{forma.descricao}</span>
                    </span>
                    {selecionada ? (
                      <CheckCircle2 size={34} className="text-emerald-400 shrink-0" />
                    ) : (
                      <span className="text-slate-400 font-black text-lg shrink-0">Selecionar</span>
                    )}
                  </button>
                )
              })}

              {/* PIX */}
              {selecao === 'pix' && (
                <div className="panel-totem !p-6 animate-pop">
                  {!qrCode && !carregando && (
                    <div className="flex flex-col items-center text-center py-2">
                      <div className="text-2xl font-black mb-2">Pague com PIX</div>
                      <p className="text-slate-400 font-semibold max-w-[420px]">
                        Gere o QR Code e pague direto pelo app do seu banco.
                      </p>
                      <button
                        onClick={gerarPix}
                        className="btn-totem-primary mt-5 h-[68px] px-9 rounded-[1.5rem] text-2xl font-black inline-flex items-center gap-3"
                        style={{
                          backgroundImage: 'linear-gradient(135deg, #059669, #10b981)',
                        }}
                      >
                        <QrCode size={28} /> Gerar QR Code Pix
                      </button>
                    </div>
                  )}

                  {carregando && !qrCode && (
                    <div className="text-2xl font-black text-center py-8 animate-pulse">Gerando QR Code…</div>
                  )}

                  {qrCode && (
                    <div className="flex flex-col items-center gap-5">
                      <div className="text-center">
                        <div className="text-2xl font-black">Escaneie o QR Code</div>
                        <div className="text-slate-400 font-semibold mt-1">
                          Ou copie a chave Pix abaixo
                        </div>
                      </div>

                      <div className="bg-white rounded-[1.75rem] p-4 shadow-[0_30px_60px_-18px_rgba(0,0,0,0.65)]">
                        <PseudoQRCode value={qrCode.pixCopiaECola} size={200} />
                      </div>

                      <div className="w-full max-w-[520px]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-slate-400 font-bold">Pix copia e cola</span>
                          <button
                            onClick={copiarPix}
                            className="inline-flex items-center gap-2 text-emerald-300 font-black text-lg active:scale-95 transition-transform"
                          >
                            <Copy size={18} /> Copiar
                          </button>
                        </div>
                        <div className="bg-black/35 border border-white/10 rounded-2xl px-4 py-3 font-mono text-sm text-emerald-200 break-all leading-relaxed">
                          {qrCode.pixCopiaECola}
                        </div>
                      </div>

                      <div className="w-full max-w-[520px] flex items-center justify-between">
                        <span className="text-slate-300 font-bold text-lg">Valor</span>
                        <span className="text-3xl font-black tabular-nums">{formatarMoeda(qrCode.valor)}</span>
                      </div>
                      <div className="w-full max-w-[520px] flex items-center justify-between">
                        <span className="text-slate-300 font-bold text-lg">Expira em</span>
                        <span
                          className={`text-2xl font-black ${tempoRestante <= 60 ? 'text-red-400' : 'text-emerald-300'}`}
                        >
                          {Math.floor(tempoRestante / 60)}m {tempoRestante % 60}s
                        </span>
                      </div>

                      {modoTeste && (
                        <div className="w-full max-w-[520px] p-4 rounded-2xl bg-amber-400/15 border border-amber-300/40 text-amber-200 text-lg font-bold text-center">
                          Modo teste — confirmação automática em 10s
                        </div>
                      )}

                      {!confirmado && !erro && (
                        <button
                          onClick={verificarPix}
                          disabled={carregando}
                          className="btn-totem-primary w-full max-w-[520px] h-[68px] rounded-[1.5rem] text-2xl font-black"
                          style={{ backgroundImage: 'linear-gradient(135deg, #059669, #10b981)' }}
                        >
                          {carregando ? 'Confirmando…' : 'Confirmar pagamento Pix'}
                        </button>
                      )}

                      {confirmado && (
                        <div className="w-full max-w-[520px] p-5 rounded-3xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xl font-black text-center inline-flex items-center justify-center gap-3">
                          <CheckCircle2 size={28} /> Pagamento confirmado!
                        </div>
                      )}

                      {erro && (
                        <div role="status" aria-live="polite" className="w-full max-w-[520px] p-5 rounded-3xl bg-red-500/15 border border-red-400/40 text-red-200 text-xl font-bold text-center inline-flex items-center justify-center gap-3">
                          <X size={24} className="shrink-0" /> {erro}
                        </div>
                      )}

                      <button
                        onClick={cancelarPix}
                        className="btn-totem-secondary h-14 px-8 rounded-2xl text-lg font-bold"
                      >
                        Cancelar PIX
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Confirmar cartão/dinheiro */}
              {selecao && selecao !== 'pix' && (
                <div className="animate-pop">
                  {erro && (
                    <div role="status" aria-live="polite" className="mb-4 p-5 rounded-3xl bg-red-500/15 border border-red-400/40 text-red-200 text-xl font-bold text-center">
                      {erro}
                    </div>
                  )}
                  <button
                    onClick={handleConfirmar}
                    className="btn-totem-primary w-full h-[72px] rounded-[1.75rem] text-2xl font-black"
                    disabled={carregando}
                  >
                    {carregando ? 'Processando…' : 'Confirmar pagamento'}
                  </button>
                </div>
              )}

              {selecao === 'pix' && erro && !qrCode && (
                <div role="status" aria-live="polite" className="p-5 rounded-3xl bg-red-500/15 border border-red-400/40 text-red-200 text-xl font-bold text-center animate-pop">
                  {erro}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
