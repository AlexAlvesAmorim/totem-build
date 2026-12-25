import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { CATALOGO_PRODUTOS, CATEGORIA_DOCES, MODOS } from '@shared/catalogo'
import type { ModoTotem } from '@shared/types'
import { imagemProduto } from '@/assets/produtos'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onSelecionar: (modo: ModoTotem) => void
  onVoltar: () => void
}

// Contagem e menor preço por modo — catálogo é estático, calcula uma vez só.
const RESUMO_POR_MODO = Object.fromEntries(
  MODOS.map((m) => {
    const itens = CATALOGO_PRODUTOS.filter((p) => p.modo === m.id)
    return [m.id, { qtd: itens.length, menorPreco: Math.min(...itens.map((p) => p.preco)) }]
  })
) as Record<ModoTotem, { qtd: number; menorPreco: number }>

export default function Modo({ onSelecionar, onVoltar }: Props) {
  return (
    <div className="totem-page">
      <div className="flex-1 min-h-0 overflow-y-auto px-6 lg:px-10 pb-8 pt-2">
        <div className="max-w-[1150px] w-full mx-auto">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-[clamp(2rem,4vw,3.2rem)] font-black tracking-tight leading-none text-balance">
                O que você vai pedir hoje?
              </h1>
              <p className="text-lg text-slate-400 font-semibold mt-2">
                Escolha o modo do pedido — todos incluem a aba {CATEGORIA_DOCES} com açaí em 3 tamanhos.
              </p>
            </div>
            <button
              onClick={onVoltar}
              className="btn-totem-secondary h-14 px-6 rounded-2xl text-lg font-bold inline-flex items-center gap-2 shrink-0"
            >
              <ArrowLeft size={22}  aria-hidden/> Voltar
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {MODOS.map((modo) => {
              const { qtd, menorPreco } = RESUMO_POR_MODO[modo.id]
              const url = imagemProduto(modo.imagem)
              return (
                <button
                  key={modo.id}
                  onClick={() => onSelecionar(modo.id)}
                  className="rounded-[2rem] border border-white/10 bg-white/[0.05] overflow-hidden text-left shadow-[0_25px_50px_-20px_rgba(0,0,0,0.65)] active:scale-[0.98] transition-transform duration-150"
                >
                  <div className="relative">
                    {url ? (
                      <img src={url} alt={modo.rotulo} width={800} height={600} className="h-52 w-full object-cover" draggable={false} />
                    ) : (
                      <div className="h-52" style={{ background: modo.cor }} />
                    )}
                    <span
                      className="absolute top-4 right-4 text-white text-sm font-black px-4 py-2 rounded-full shadow-lg"
                      style={{ background: modo.cor }}
                    >
                      {qtd} itens
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-3xl font-black leading-tight">{modo.rotulo}</div>
                      <span
                        className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-white shadow-lg"
                        style={{ background: modo.cor }}
                      >
                        <ArrowRight size={24} strokeWidth={2.6}  aria-hidden/>
                      </span>
                    </div>
                    <p className="text-slate-400 font-semibold mt-2 leading-snug">{modo.descricao}</p>
                    <div className="flex flex-wrap gap-2 mt-5">
                      <span className="glass-chip !py-1.5 text-emerald-300 tabular-nums">
                        a partir de {formatarMoeda(menorPreco)}
                      </span>
                      <span className="glass-chip !py-1.5 text-pink-200">
                        <Sparkles size={16}  aria-hidden/> {CATEGORIA_DOCES}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
