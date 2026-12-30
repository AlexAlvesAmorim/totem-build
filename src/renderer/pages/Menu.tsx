import { useMemo, useState, useEffect } from 'react'
import type { MouseEventHandler } from 'react'
import { ArrowLeft, ArrowRight, ShoppingBag, Sparkles } from 'lucide-react'
import { api } from '@/services/api'
import type { ModoTotem, Produto } from '@shared/types'
import { CATEGORIA_DOCES, infoModo } from '@shared/catalogo'
import { imagemProduto } from '@/assets/produtos'
import { ProductArt } from '@/components/primitives'
import { formatarMoeda } from '@/utils/format'

interface Props {
  modo: ModoTotem
  onSelecionarProduto: (produto: string, valor: number, imagem: string) => void
  onCancelar: () => void
}

export default function Menu({ modo, onSelecionarProduto, onCancelar }: Props) {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [carregando, setCarregando] = useState(true)
  const [categoriaAtiva, setCategoriaAtiva] = useState('Todos')

  useEffect(() => {
    const carregar = async () => {
      try {
        const lista = await api.listarProdutos()
        // Cardápio do modo selecionado (pizzaria, burgueria ou pastelaria)
        setProdutos((lista as Produto[]).filter((p) => p.modo === modo))
      } catch {
        setProdutos([])
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [modo])

  // Trocar de modo zera o filtro (categoria do modo anterior não existe no novo)
  useEffect(() => {
    setCategoriaAtiva('Todos')
  }, [modo])

  const categorias = useMemo(
    () => ['Todos', ...Array.from(new Set(produtos.map((p) => p.categoria)))],
    [produtos]
  )

  const visiveis =
    categoriaAtiva === 'Todos' ? produtos : produtos.filter((p) => p.categoria === categoriaAtiva)

  const handleSelecionar: MouseEventHandler<HTMLButtonElement> = (event) => {
    const produto = produtos.find((p) => p.id === event.currentTarget.dataset.id)
    if (produto) {
      onSelecionarProduto(produto.nome, produto.preco, produto.imagem)
    }
  }

  return (
    <div className="totem-page">
      <div className="flex-1 min-h-0 overflow-y-auto px-6 lg:px-10 pb-8 pt-2">
        <div className="max-w-[1150px] w-full mx-auto">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h1 className="text-[clamp(2rem,4vw,3.2rem)] font-black tracking-tight leading-none text-balance">
                O que você deseja?
              </h1>
              <p className="text-lg text-slate-400 font-semibold mt-2">
                Cardápio {infoModo(modo).rotulo} · Toque em um item para ir ao pagamento
              </p>
            </div>
            <button
              onClick={onCancelar}
              className="btn-totem-secondary h-14 px-6 rounded-2xl text-lg font-bold inline-flex items-center gap-2 shrink-0"
            >
              <ArrowLeft size={22}  aria-hidden/> Voltar
            </button>
          </div>

          {carregando ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-[2rem] border border-white/10 bg-white/[0.04] overflow-hidden animate-pulse">
                  <div className="h-44 bg-white/10" />
                  <div className="p-6 space-y-3">
                    <div className="h-7 bg-white/10 rounded-full w-3/4" />
                    <div className="h-5 bg-white/10 rounded-full w-1/2" />
                    <div className="h-9 bg-white/10 rounded-full w-2/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : produtos.length === 0 ? (
            <div className="panel-totem flex flex-col items-center justify-center text-center py-16 px-8">
              <span className="w-24 h-24 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center mb-5">
                <ShoppingBag size={44} className="text-slate-400"  aria-hidden/>
              </span>
              <div className="text-3xl font-black">Nenhum produto disponível</div>
              <p className="text-slate-400 text-lg font-semibold mt-2">
                Avise a equipe pelo botão abaixo.
              </p>
              <button
                onClick={onCancelar}
                className="btn-totem-secondary mt-7 h-16 px-8 rounded-3xl text-xl font-bold"
              >
                Voltar
              </button>
            </div>
          ) : (
            <>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 mb-5">
                {categorias.map((categoria) => (
                  <button
                    key={categoria}
                    type="button"
                    aria-pressed={categoriaAtiva === categoria}
                    onClick={() => setCategoriaAtiva(categoria)}
                    className={`chip-cat ${categoriaAtiva === categoria ? 'chip-cat-active' : ''}`}
                    style={
                      categoria === CATEGORIA_DOCES
                        ? { borderColor: 'rgba(244, 114, 182, 0.75)', color: '#fbcfe8' }
                        : undefined
                    }
                  >
                    {categoria}
                  </button>
                ))}
              </div>

              {visiveis.length === 0 ? (
                <div className="panel-totem text-center py-12 px-8" role="status">
                  <div className="text-2xl font-black">Nada nesta categoria</div>
                  <p className="text-slate-400 font-semibold mt-2">Escolha “Todos” para ver o cardápio completo.</p>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {visiveis.map((produto, indice) => {
                  const urlImagem = imagemProduto(produto.imagem)
                  return (
                  <button
                    key={produto.id}
                    data-id={produto.id}
                    onClick={handleSelecionar}
                    className="product-card animate-stagger"
                    style={{ animationDelay: `${Math.min(indice, 6) * 50}ms` }}
                  >
                    <div className="relative">
                      {urlImagem ? (
                        <img
                          src={urlImagem}
                          alt={produto.nome}
                          width={800}
                          height={600}
                          loading="lazy"
                          className="h-44 w-full object-cover"
                          draggable={false}
                        />
                      ) : (
                        <ProductArt
                          nome={produto.nome}
                          categoria={produto.categoria}
                          cor={produto.cor}
                          className="h-44"
                          iconSize={92}
                        />
                      )}
                      <span className="absolute top-4 left-4 glass-chip !py-1.5 text-white shadow-lg">
                        {produto.categoria}
                      </span>
                      {produto.tag && (
                        <span className="absolute top-4 right-4 glass-chip !py-1.5 bg-amber-400 text-slate-950 border-transparent shadow-lg">
                          <Sparkles size={16} aria-hidden /> {produto.tag}
                        </span>
                      )}
                      <span className="absolute bottom-4 right-4 bg-white text-slate-950 font-black text-xl px-4 py-2 rounded-full shadow-[0_16px_30px_-10px_rgba(0,0,0,0.5)] tabular-nums">
                        {formatarMoeda(produto.preco)}
                      </span>
                    </div>
                    <div className="p-6 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-2xl font-black leading-tight line-clamp-2">{produto.nome}</div>
                        {produto.descricao ? (
                          <div className="text-slate-300 font-semibold leading-snug mt-1 line-clamp-2">{produto.descricao}</div>
                        ) : (
                          <div className="text-slate-400 font-semibold mt-1">Toque para selecionar</div>
                        )}
                      </div>
                      <span
                        className="w-14 h-14 shrink-0 rounded-full flex items-center justify-center text-white shadow-[0_16px_30px_-10px_rgba(0,0,0,0.6)]"
                        style={{
                          backgroundImage:
                            'linear-gradient(135deg, var(--totem-primary, #2563eb), var(--totem-accent, #3b82f6))',
                        }}
                      >
                        <ArrowRight size={26} strokeWidth={2.6}  aria-hidden/>
                      </span>
                    </div>
                  </button>
                  )
                })}
              </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
