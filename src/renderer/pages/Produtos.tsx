import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Copy, Croissant, Pencil, Pizza, Plus, Sandwich, Search, ShoppingBag, Sparkles, Trash2, X,
} from 'lucide-react'
import { api } from '@/services/api'
import type { ModoTotem, Produto } from '@shared/types'
import { CATEGORIA_DOCES, MODOS, infoModo } from '@shared/catalogo'
import { imagemProduto, listarImagensProdutos } from '@/assets/produtos'
import { ProductArt } from '@/components/primitives'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onVoltar: () => void
}

// ---------------------------------------------------------------------------
// Painel de produtos (Admin · PIN): um cardápio por aba — Pizzaria, Burgueria
// e Pastelaria nunca se misturam. Edição em painel lateral com prévia fiel ao
// cardápio do cliente; o restaurante do item é o da aba (sem seletor de modo).
// ---------------------------------------------------------------------------

const ICONE_MODO: Record<ModoTotem, typeof Pizza> = {
  pizzaria: Pizza,
  burgueria: Sandwich,
  pastelaria: Croissant,
}

const CATEGORIAS_PADRAO: Record<ModoTotem, string[]> = {
  pizzaria: ['Pizzas Salgadas', 'Acompanhamentos', 'Bebidas', CATEGORIA_DOCES],
  burgueria: ['Burgers', 'Acompanhamentos', 'Bebidas', CATEGORIA_DOCES],
  pastelaria: ['Pastéis Salgados', 'Acompanhamentos', 'Bebidas', CATEGORIA_DOCES],
}

const TAGS_SUGERIDAS = ['Mais pedido', 'Novo', 'Chef indica', 'Picante', 'Promoção']

const CORES_PREDEFINIDAS = [
  '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed',
  '#4338ca', '#db2777', '#0891b2', '#475569', '#ea580c',
  '#334155', '#6d28d9',
]

// Imagens que de fato estão no pacote (src/renderer/assets/produtos/*.svg)
const IMAGENS_DISPONIVEIS = listarImagensProdutos()

const TODAS_CATEGORIAS = 'Todas'
type FiltroStatus = 'todos' | 'ativos' | 'inativos'

interface ProdutoForm {
  nome: string
  descricao: string
  tag: string
  preco: string // texto pt-BR; parse só no salvar
  categoria: string
  cor: string
  imagem: string
  ativo: boolean
  ordem: string
}

type ErrosForm = Partial<Record<'nome' | 'preco' | 'categoria' | 'ordem', string>>

/** Aceita "12,50", "1.234,56" (pt-BR) e "12.50". */
function parsePreco(texto: string): number {
  const limpo = texto.replace(/R\$\s?/g, '').trim()
  if (!limpo) return NaN
  return limpo.includes(',')
    ? parseFloat(limpo.replace(/\./g, '').replace(',', '.'))
    : parseFloat(limpo)
}

function formatarPrecoTexto(valor: number): string {
  return valor.toFixed(2).replace('.', ',')
}

/** Busca tolerante a acento/caixa ("acai" encontra "Açaí"). */
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function Switch({
  checked, onChange, label,
}: {
  checked: boolean
  onChange: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        onChange()
      }}
      className={`relative w-[72px] h-11 rounded-full shrink-0 transition-colors duration-200 ${
        checked ? 'bg-emerald-500' : 'bg-slate-600'
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-9 h-9 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? 'translate-x-[28px]' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function Campo({
  id, label, dica, erro, children,
}: {
  id: string
  label: string
  dica?: string
  erro?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[1.25rem] font-bold text-slate-300 mb-2">
        {label}
      </label>
      {children}
      {erro ? (
        <p className="text-red-400 text-[1.1rem] font-semibold mt-2" role="alert">{erro}</p>
      ) : dica ? (
        <p className="text-slate-500 text-[1.05rem] font-medium mt-2">{dica}</p>
      ) : null}
    </div>
  )
}

function TituloSecao({ children }: { children: ReactNode }) {
  return <h3 className="text-2xl font-black text-white mb-4">{children}</h3>
}

export default function Produtos({ onVoltar }: Props) {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [carregando, setCarregando] = useState(true)
  const [aba, setAba] = useState<ModoTotem>('pizzaria')
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('todos')
  const [filtroCategoria, setFiltroCategoria] = useState<string>(TODAS_CATEGORIAS)
  const [toast, setToast] = useState<{ msg: string; erro?: boolean } | null>(null)
  const [alternandoId, setAlternandoId] = useState<string | null>(null)

  // Editor (painel lateral)
  const [editorAberto, setEditorAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<ProdutoForm | null>(null)
  const [formInicial, setFormInicial] = useState('')
  const [erros, setErros] = useState<ErrosForm>({})
  const [salvando, setSalvando] = useState(false)
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)

  // Exclusão
  const [produtoExcluindo, setProdutoExcluindo] = useState<Produto | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    void carregarProdutos()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])

  const carregarProdutos = async (mostrarCarregando = true) => {
    if (mostrarCarregando) setCarregando(true)
    try {
      const lista = await api.listarProdutosTodos()
      setProdutos(lista as Produto[])
    } catch {
      setProdutos([])
      if (mostrarCarregando) setToast({ msg: 'Não foi possível carregar os produtos.', erro: true })
    } finally {
      if (mostrarCarregando) setCarregando(false)
    }
  }

  // ---- derivados da aba ativa ---------------------------------------------
  const produtosDaAba = useMemo(() => produtos.filter((p) => p.modo === aba), [produtos, aba])
  const infoAba = infoModo(aba)

  const categoriasDaAba = useMemo(() => {
    const vistas = new Set<string>()
    const ordenadas = [...produtosDaAba].sort((a, b) => a.ordem - b.ordem)
    for (const p of ordenadas) vistas.add(p.categoria)
    return [TODAS_CATEGORIAS, ...vistas]
  }, [produtosDaAba])

  const sugestoesCategoria = useMemo(() => {
    const lista = new Set<string>([...CATEGORIAS_PADRAO[aba], ...produtosDaAba.map((p) => p.categoria)])
    return [...lista]
  }, [aba, produtosDaAba])

  const estatisticas = useMemo(() => {
    const ativos = produtosDaAba.filter((p) => p.ativo === 1)
    const precos = ativos.map((p) => p.preco)
    return {
      total: produtosDaAba.length,
      ativos: ativos.length,
      inativos: produtosDaAba.length - ativos.length,
      categorias: new Set(produtosDaAba.map((p) => p.categoria)).size,
      minimo: precos.length ? Math.min(...precos) : null,
      maximo: precos.length ? Math.max(...precos) : null,
      medio: precos.length ? precos.reduce((s, v) => s + v, 0) / precos.length : null,
    }
  }, [produtosDaAba])

  const contagemPorModo = useMemo(() => {
    const mapa = new Map<ModoTotem, { total: number; ativos: number }>()
    for (const m of MODOS) mapa.set(m.id, { total: 0, ativos: 0 })
    for (const p of produtos) {
      const c = mapa.get(p.modo)
      if (!c) continue
      c.total += 1
      if (p.ativo === 1) c.ativos += 1
    }
    return mapa
  }, [produtos])

  const gruposFiltrados = useMemo(() => {
    const termo = normalizar(busca.trim())
    const filtrados = produtosDaAba.filter((p) => {
      if (filtroStatus === 'ativos' && p.ativo !== 1) return false
      if (filtroStatus === 'inativos' && p.ativo !== 0) return false
      if (filtroCategoria !== TODAS_CATEGORIAS && p.categoria !== filtroCategoria) return false
      if (termo) {
        const alvo = normalizar(`${p.nome} ${p.descricao ?? ''} ${p.categoria} ${p.tag ?? ''}`)
        if (!alvo.includes(termo)) return false
      }
      return true
    })
    const grupos = new Map<string, Produto[]>()
    const ordenados = [...filtrados].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))
    for (const p of ordenados) {
      const lista = grupos.get(p.categoria) ?? []
      lista.push(p)
      grupos.set(p.categoria, lista)
    }
    return [...grupos.entries()]
  }, [produtosDaAba, busca, filtroStatus, filtroCategoria])

  const totalFiltrado = gruposFiltrados.reduce((s, [, itens]) => s + itens.length, 0)

  const limparFiltros = () => {
    setBusca('')
    setFiltroStatus('todos')
    setFiltroCategoria(TODAS_CATEGORIAS)
  }

  const trocarAba = (modo: ModoTotem) => {
    setAba(modo)
    limparFiltros()
  }

  // ---- editor ---------------------------------------------------------------
  const proximaOrdem = (modo: ModoTotem) =>
    produtos.filter((p) => p.modo === modo).reduce((max, p) => Math.max(max, p.ordem), 0) + 1

  const formDeProduto = (p: Produto): ProdutoForm => ({
    nome: p.nome,
    descricao: p.descricao ?? '',
    tag: p.tag ?? '',
    preco: formatarPrecoTexto(p.preco),
    categoria: p.categoria,
    cor: p.cor || infoModo(p.modo).cor,
    imagem: p.imagem ?? '',
    ativo: p.ativo === 1 || (p.ativo as unknown) === true,
    ordem: String(p.ordem ?? 0),
  })

  const abrirEditor = (inicial: ProdutoForm, id: string | null) => {
    setForm(inicial)
    setFormInicial(JSON.stringify(inicial))
    setEditandoId(id)
    setErros({})
    setConfirmarDescarte(false)
    setEditorAberto(true)
  }

  const abrirNovo = () => {
    abrirEditor(
      {
        nome: '',
        descricao: '',
        tag: '',
        preco: '',
        categoria: '',
        cor: infoAba.cor,
        imagem: '',
        ativo: true,
        ordem: String(proximaOrdem(aba)),
      },
      null
    )
  }

  const abrirEdicao = (p: Produto) => abrirEditor(formDeProduto(p), p.id)

  const formSujo = form !== null && JSON.stringify(form) !== formInicial

  const fecharEditor = () => {
    setEditorAberto(false)
    setForm(null)
    setEditandoId(null)
    setErros({})
    setConfirmarDescarte(false)
  }

  const tentarFecharEditor = () => {
    if (salvando) return
    if (formSujo && !confirmarDescarte) {
      setConfirmarDescarte(true)
      return
    }
    fecharEditor()
  }

  // Esc fecha o editor (respeitando o descarte)
  const tentarFecharRef = useRef(tentarFecharEditor)
  tentarFecharRef.current = tentarFecharEditor
  useEffect(() => {
    if (!editorAberto) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tentarFecharRef.current()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [editorAberto])

  const atualizarCampo = <K extends keyof ProdutoForm>(campo: K, valor: ProdutoForm[K]) => {
    setForm((atual) => (atual ? { ...atual, [campo]: valor } : atual))
    setErros((atual) => (atual[campo as keyof ErrosForm] ? { ...atual, [campo as keyof ErrosForm]: undefined } : atual))
  }

  const validar = (f: ProdutoForm): ErrosForm => {
    const errosForm: ErrosForm = {}
    if (!f.nome.trim()) errosForm.nome = 'Informe o nome do produto.'
    if (!f.categoria.trim()) errosForm.categoria = 'Informe a categoria (ela vira uma aba no cardápio).'
    const preco = parsePreco(f.preco)
    if (!Number.isFinite(preco) || preco <= 0) errosForm.preco = 'Informe um preço válido maior que zero (ex.: 12,50).'
    else if (preco > 10000) errosForm.preco = 'Preço acima de R$ 10.000 — confira o valor digitado.'
    const ordem = Number(f.ordem)
    if (!f.ordem.trim() || !Number.isInteger(ordem) || ordem < 0) errosForm.ordem = 'Ordem deve ser um número inteiro 0 ou maior.'
    return errosForm
  }

  const salvarProduto = async () => {
    if (!form || salvando) return
    const errosForm = validar(form)
    setErros(errosForm)
    if (Object.keys(errosForm).length > 0) return

    const produto = {
      id: editandoId ?? `prod_${Date.now()}`,
      nome: form.nome.trim(),
      descricao: form.descricao.trim(),
      tag: form.tag.trim(),
      preco: parsePreco(form.preco),
      categoria: form.categoria.trim(),
      cor: form.cor || '#2563eb',
      modo: aba,
      imagem: form.imagem.trim(),
      ativo: form.ativo,
      ordem: parseInt(form.ordem, 10),
    }

    setSalvando(true)
    try {
      await api.salvarProduto(produto)
      await carregarProdutos(false)
      fecharEditor()
      setToast({ msg: `"${produto.nome}" salvo em ${infoAba.rotulo}.` })
    } catch {
      setToast({ msg: 'Erro ao salvar o produto. Tente novamente.', erro: true })
    } finally {
      setSalvando(false)
    }
  }

  const alternarAtivo = async (p: Produto) => {
    if (alternandoId) return
    setAlternandoId(p.id)
    try {
      await api.salvarProduto({ ...p, tag: p.tag ?? '', ativo: p.ativo !== 1 })
      await carregarProdutos(false)
    } catch {
      setToast({ msg: `Erro ao ${p.ativo === 1 ? 'desativar' : 'ativar'} "${p.nome}".`, erro: true })
    } finally {
      setAlternandoId(null)
    }
  }

  const duplicarProduto = async (p: Produto) => {
    const copia: Produto = {
      ...p,
      id: `prod_${Date.now()}`,
      nome: `${p.nome} (cópia)`.slice(0, 80),
      tag: p.tag ?? '',
      descricao: p.descricao ?? '',
      ativo: 0, // cópia nasce inativa: revise antes de publicar
      ordem: proximaOrdem(p.modo),
    }
    try {
      await api.salvarProduto({ ...copia, ativo: false })
      await carregarProdutos(false)
      setToast({ msg: `Cópia de "${p.nome}" criada como inativa. Revise os detalhes abaixo.` })
      abrirEditor(formDeProduto(copia), copia.id)
    } catch {
      setToast({ msg: 'Erro ao duplicar o produto.', erro: true })
    }
  }

  const confirmarExclusao = async () => {
    if (!produtoExcluindo || excluindo) return
    setExcluindo(true)
    try {
      await api.excluirProduto(produtoExcluindo.id)
      setProdutoExcluindo(null)
      await carregarProdutos(false)
      setToast({ msg: `"${produtoExcluindo.nome}" excluído de ${infoModo(produtoExcluindo.modo).rotulo}.` })
    } catch {
      setToast({ msg: 'Erro ao excluir o produto. Tente novamente.', erro: true })
    } finally {
      setExcluindo(false)
    }
  }

  // ---- editor: derivados ------------------------------------------------------
  const precoPreview = form ? parsePreco(form.preco) : NaN
  const urlImagemPreview = form ? imagemProduto(form.imagem) : undefined
  const imagemDesconhecida = !!form?.imagem && !IMAGENS_DISPONIVEIS.includes(form.imagem)

  return (
    <div className="flex flex-col h-full w-full px-6 lg:px-10 pt-6 pb-6 overflow-hidden">
      <div className="w-full max-w-[1400px] mx-auto flex flex-col min-h-0 flex-1">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-5xl font-black tracking-tight">Produtos</h1>
            <p className="text-slate-400 text-lg font-semibold mt-2">
              Catálogo por restaurante — cada aba é um cardápio independente.
            </p>
          </div>
          <button onClick={onVoltar} className="btn-totem-secondary h-14 px-6 rounded-2xl text-lg font-bold shrink-0">
            Voltar
          </button>
        </div>

        {/* Abas por restaurante */}
        <div role="tablist" aria-label="Restaurantes" className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7">
          {MODOS.map((modo) => {
            const Icone = ICONE_MODO[modo.id]
            const ativa = aba === modo.id
            const contagem = contagemPorModo.get(modo.id) ?? { total: 0, ativos: 0 }
            return (
              <button
                key={modo.id}
                type="button"
                role="tab"
                id={`aba-produtos-${modo.id}`}
                aria-selected={ativa}
                aria-controls="painel-produtos-aba"
                onClick={() => trocarAba(modo.id)}
                className={`flex items-center gap-4 px-5 py-4 rounded-3xl border text-left min-h-[76px] transition-[background-color,border-color,transform] duration-200 active:scale-[0.99] ${
                  ativa ? 'text-white' : 'bg-white/[0.04] border-white/12 text-slate-300'
                }`}
                style={
                  ativa
                    ? { backgroundColor: `${modo.cor}2e`, borderColor: modo.cor }
                    : undefined
                }
              >
                <span
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: modo.cor }}
                >
                  <Icone size={30} strokeWidth={1.8} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl font-black leading-tight">{modo.rotulo}</span>
                  <span className={`block text-base font-semibold ${ativa ? 'text-slate-200' : 'text-slate-400'}`}>
                    {contagem.ativos} ativos · {contagem.total} itens
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {/* Resumo da aba + novo produto */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
          <p className="text-slate-400 text-base font-semibold" role="status">
            Cardápio <span className="text-white font-bold">{infoAba.rotulo}</span>
            {estatisticas.total === 0 ? (
              <> · nenhum item cadastrado</>
            ) : (
              <>
                {' '}· {estatisticas.ativos} de {estatisticas.total} ativos · {estatisticas.categorias}{' '}
                {estatisticas.categorias === 1 ? 'categoria' : 'categorias'}
                {estatisticas.minimo !== null && estatisticas.maximo !== null && (
                  <> · de <span className="tabular-nums text-slate-200">{formatarMoeda(estatisticas.minimo)}</span> a{' '}
                  <span className="tabular-nums text-slate-200">{formatarMoeda(estatisticas.maximo)}</span></>
                )}
                {estatisticas.medio !== null && (
                  <> · ticket médio <span className="tabular-nums text-slate-200">{formatarMoeda(estatisticas.medio)}</span></>
                )}
              </>
            )}
          </p>
          <button
            type="button"
            onClick={abrirNovo}
            className="btn-totem-primary h-14 px-6 rounded-2xl text-lg font-bold inline-flex items-center gap-2"
          >
            <Plus size={24} strokeWidth={2.6} aria-hidden /> Novo em {infoAba.rotulo}
          </button>
        </div>

        {/* Barra de filtros (só enxerga o cardápio da aba) */}
        <div className="flex flex-col xl:flex-row gap-3 mt-4">
          <div className="relative flex-1 min-w-[260px]">
            <Search size={24} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden />
            <label htmlFor="busca-produtos" className="sr-only">Buscar no cardápio de {infoAba.rotulo}</label>
            <input
              id="busca-produtos"
              name="busca"
              type="search"
              autoComplete="off"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder={`Buscar em ${infoAba.rotulo}: nome, descrição, categoria ou selo…`}
              className="input-totem h-14 !pl-14 !text-xl !rounded-2xl"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/12 self-start" role="group" aria-label="Filtrar por disponibilidade">
            {([
              ['todos', 'Todos'],
              ['ativos', 'Ativos'],
              ['inativos', 'Inativos'],
            ] as const).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={filtroStatus === valor}
                onClick={() => setFiltroStatus(valor)}
                className={`h-12 px-6 rounded-full text-lg font-bold transition-colors duration-200 ${
                  filtroStatus === valor ? 'bg-white text-slate-950' : 'text-slate-300'
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        {/* Categorias da aba */}
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 mt-4" role="group" aria-label={`Categorias de ${infoAba.rotulo}`}>
          {categoriasDaAba.map((categoria) => (
            <button
              key={categoria}
              type="button"
              aria-pressed={filtroCategoria === categoria}
              onClick={() => setFiltroCategoria(categoria)}
              className={`chip-cat ${filtroCategoria === categoria ? 'chip-cat-active' : ''}`}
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

        {/* Lista agrupada por categoria */}
        <div
          id="painel-produtos-aba"
          role="tabpanel"
          aria-labelledby={`aba-produtos-${aba}`}
          className="flex-1 min-h-0 overflow-y-auto mt-5 pb-4 pr-1"
        >
          {carregando ? (
            <div className="space-y-3" aria-label="Carregando produtos">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-3xl border border-white/10 bg-white/[0.04] animate-pulse">
                  <div className="w-20 h-20 rounded-2xl bg-white/10 shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-6 bg-white/10 rounded-full w-1/3" />
                    <div className="h-5 bg-white/10 rounded-full w-2/3" />
                  </div>
                  <div className="h-8 bg-white/10 rounded-full w-24" />
                </div>
              ))}
            </div>
          ) : estatisticas.total === 0 ? (
            <div className="panel-totem flex flex-col items-center justify-center text-center py-16 px-8">
              <span className="w-24 h-24 rounded-full bg-white/[0.06] border border-white/12 flex items-center justify-center mb-5">
                <ShoppingBag size={44} className="text-slate-400" aria-hidden />
              </span>
              <div className="text-3xl font-black">Nada em {infoAba.rotulo} ainda</div>
              <p className="text-slate-400 text-lg font-semibold mt-2 max-w-[520px]">
                Este cardápio está vazio. Adicione o primeiro item — nome, preço, foto e tudo o mais no painel ao lado.
              </p>
              <button
                type="button"
                onClick={abrirNovo}
                className="btn-totem-primary h-16 px-8 rounded-3xl text-xl font-bold inline-flex items-center gap-2 mt-7"
              >
                <Plus size={26} strokeWidth={2.6} aria-hidden /> Novo produto em {infoAba.rotulo}
              </button>
            </div>
          ) : totalFiltrado === 0 ? (
            <div className="panel-totem text-center py-14 px-8" role="status">
              <div className="text-3xl font-black">Nada encontrado neste filtro</div>
              <p className="text-slate-400 text-lg font-semibold mt-2">
                {busca.trim()
                  ? <>Nenhum item de {infoAba.rotulo} combina com “{busca.trim()}”.</>
                  : <>Nenhum item de {infoAba.rotulo} neste filtro.</>}
              </p>
              <button
                type="button"
                onClick={limparFiltros}
                className="btn-totem-secondary h-14 px-7 rounded-2xl text-lg font-bold mt-6"
              >
                Limpar busca e filtros
              </button>
            </div>
          ) : (
            <div className="space-y-9">
              {gruposFiltrados.map(([categoria, itens]) => (
                <section key={categoria} aria-label={categoria}>
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-black text-slate-100">{categoria}</h2>
                    <span className="glass-chip !py-1 !px-3 text-slate-300 tabular-nums">{itens.length}</span>
                    <span className="flex-1 h-px bg-white/10" aria-hidden="true" />
                  </div>
                  <div className="space-y-3 mt-3">
                    {itens.map((p) => {
                      const urlImagem = imagemProduto(p.imagem)
                      const ativo = p.ativo === 1
                      return (
                        <div
                          key={p.id}
                          onClick={() => abrirEdicao(p)}
                          title={`Editar ${p.nome}`}
                          className="flex items-center gap-4 p-4 rounded-3xl border border-white/10 bg-white/[0.04] cursor-pointer active:scale-[0.995] transition-transform duration-150"
                        >
                          <div className={`w-20 h-20 rounded-2xl overflow-hidden shrink-0 ${ativo ? '' : 'opacity-50 saturate-50'}`}>
                            {urlImagem ? (
                              <img src={urlImagem} alt="" width={160} height={160} loading="lazy" draggable={false} className="w-full h-full object-cover" />
                            ) : (
                              <ProductArt nome={p.nome} categoria={p.categoria} cor={p.cor} className="h-full" iconSize={40} />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[1.35rem] font-black leading-tight ${ativo ? 'text-white' : 'text-slate-400'}`}>
                                {p.nome}
                              </span>
                              {p.tag && (
                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-base font-bold">
                                  <Sparkles size={15} aria-hidden /> {p.tag}
                                </span>
                              )}
                              {!ativo && (
                                <span className="px-3 py-1 rounded-full bg-slate-700/40 border border-slate-600/50 text-slate-400 text-base font-bold">
                                  Inativo
                                </span>
                              )}
                            </div>
                            {p.descricao ? (
                              <p className="text-slate-400 text-base font-medium leading-snug line-clamp-2 mt-0.5">{p.descricao}</p>
                            ) : (
                              <p className="text-slate-500 text-base font-medium italic mt-0.5">Sem descrição</p>
                            )}
                            <p className="text-slate-500 text-sm font-semibold mt-1">
                              Ordem {p.ordem} · {p.imagem ? <span className="break-all">{p.imagem}</span> : 'Arte na cor (sem imagem)'}
                            </p>
                          </div>

                          <div className="text-2xl font-black tabular-nums whitespace-nowrap w-[120px] text-right shrink-0">
                            {formatarMoeda(p.preco)}
                          </div>

                          <Switch
                            checked={ativo}
                            label={ativo ? `Desativar ${p.nome} de ${infoAba.rotulo}` : `Ativar ${p.nome} de ${infoAba.rotulo}`}
                            onChange={() => void alternarAtivo(p)}
                          />

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Editar ${p.nome}`}
                              title="Editar"
                              onClick={(e) => { e.stopPropagation(); abrirEdicao(p) }}
                              className="w-12 h-12 rounded-2xl bg-slate-700/70 text-white border border-slate-600/60 active:scale-[0.96] flex items-center justify-center"
                            >
                              <Pencil size={22} aria-hidden />
                            </button>
                            <button
                              type="button"
                              aria-label={`Duplicar ${p.nome}`}
                              title="Duplicar (cria cópia inativa)"
                              onClick={(e) => { e.stopPropagation(); void duplicarProduto(p) }}
                              className="w-12 h-12 rounded-2xl bg-slate-700/70 text-white border border-slate-600/60 active:scale-[0.96] flex items-center justify-center"
                            >
                              <Copy size={22} aria-hidden />
                            </button>
                            <button
                              type="button"
                              aria-label={`Excluir ${p.nome}`}
                              title="Excluir"
                              onClick={(e) => { e.stopPropagation(); setProdutoExcluindo(p) }}
                              className="w-12 h-12 rounded-2xl bg-red-900/30 text-red-400 border border-red-500/30 active:scale-[0.96] flex items-center justify-center"
                            >
                              <Trash2 size={22} aria-hidden />
                            </button>
                          </div>
                          {alternandoId === p.id && <span className="sr-only">Atualizando disponibilidade…</span>}
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Editor em painel lateral (drawer) — prévia + todos os campos       */}
      {/* ------------------------------------------------------------------ */}
      {editorAberto && form && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => tentarFecharEditor()}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-editor-produto"
            className="animate-drawer-in absolute right-0 top-0 h-full w-full max-w-[700px] bg-[#0b101d] border-l border-white/15 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7)] flex flex-col"
          >
            <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-white/10 shrink-0">
              <div className="min-w-0">
                <h2 id="titulo-editor-produto" className="text-3xl font-black leading-tight">
                  {editandoId ? 'Editar produto' : 'Novo produto'}
                </h2>
                <p className="flex items-center gap-2 text-base font-semibold text-slate-400 mt-1">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: infoAba.cor }} aria-hidden="true" />
                  Cardápio {infoAba.rotulo}
                  <span className="text-slate-600">·</span>
                  <span>não troca de restaurante aqui</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar editor"
                onClick={() => tentarFecharEditor()}
                className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/15 text-white active:scale-[0.96] flex items-center justify-center shrink-0"
              >
                <X size={26} aria-hidden />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-9">
              {/* Prévia fiel ao cardápio do cliente */}
              <section aria-label="Pré-visualização no cardápio">
                <TituloSecao>Como o cliente vê</TituloSecao>
                <div className="product-card max-w-[420px] !cursor-default" aria-hidden="true">
                  <div className="relative">
                    {urlImagemPreview ? (
                      <img src={urlImagemPreview} alt="" width={800} height={600} draggable={false} className="h-40 w-full object-cover" />
                    ) : (
                      <ProductArt nome={form.nome || 'Produto'} categoria={form.categoria} cor={form.cor} className="h-40" iconSize={72} />
                    )}
                    <span className="absolute top-4 left-4 glass-chip !py-1.5 text-white shadow-lg">
                      {form.categoria.trim() || 'Categoria'}
                    </span>
                    {form.tag.trim() && (
                      <span className="absolute top-4 right-4 glass-chip !py-1.5 bg-amber-400 text-slate-950 border-transparent shadow-lg">
                        <Sparkles size={16} aria-hidden /> {form.tag.trim()}
                      </span>
                    )}
                    <span className="absolute bottom-4 right-4 bg-white text-slate-950 font-black text-xl px-4 py-2 rounded-full shadow-[0_16px_30px_-10px_rgba(0,0,0,0.5)] tabular-nums">
                      {Number.isFinite(precoPreview) && precoPreview > 0 ? formatarMoeda(precoPreview) : 'R$ 0,00'}
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="text-2xl font-black leading-tight line-clamp-2">{form.nome.trim() || 'Nome do produto'}</div>
                    {form.descricao.trim() ? (
                      <div className="text-slate-300 font-semibold leading-snug mt-1 line-clamp-2">{form.descricao.trim()}</div>
                    ) : (
                      <div className="text-slate-400 font-semibold mt-1">Toque para selecionar</div>
                    )}
                  </div>
                </div>
                {!form.ativo && (
                  <p className="text-amber-300 text-base font-semibold mt-3" role="status">
                    Inativo: não aparece no cardápio do cliente.
                  </p>
                )}
              </section>

              {/* Identificação */}
              <section aria-label="Identificação">
                <TituloSecao>Identificação</TituloSecao>
                <div className="space-y-6">
                  <Campo id="produto-nome" label="Nome do produto *" erro={erros.nome} dica="É o título grande no cardápio e no comprovante.">
                    <input
                      id="produto-nome"
                      name="nome"
                      autoFocus
                      autoComplete="off"
                      type="text"
                      maxLength={80}
                      value={form.nome}
                      onChange={(e) => atualizarCampo('nome', e.target.value)}
                      placeholder="Ex.: Pizza Margherita…"
                      className="input-totem"
                    />
                  </Campo>
                  <Campo id="produto-descricao" label="Descrição" dica="Aparece embaixo do nome. Ingredientes e tamanho ajudam a decidir.">
                    <textarea
                      id="produto-descricao"
                      name="descricao"
                      autoComplete="off"
                      rows={3}
                      maxLength={160}
                      value={form.descricao}
                      onChange={(e) => atualizarCampo('descricao', e.target.value)}
                      placeholder="Ex.: Molho de tomate, muçarela fresca e manjericão…"
                      className="input-totem w-full resize-none"
                    />
                    <div className="text-right text-slate-500 text-sm font-semibold tabular-nums mt-1">{form.descricao.length}/160</div>
                  </Campo>
                  <Campo id="produto-tag" label="Selo (tag)" dica="Destaque dourado no cardápio, ex.: “Mais pedido”. Vazio = sem selo.">
                    <input
                      id="produto-tag"
                      name="tag"
                      autoComplete="off"
                      type="text"
                      maxLength={24}
                      list="sugestoes-tag"
                      value={form.tag}
                      onChange={(e) => atualizarCampo('tag', e.target.value)}
                      placeholder="Ex.: Mais pedido…"
                      className="input-totem"
                    />
                    <datalist id="sugestoes-tag">
                      {TAGS_SUGERIDAS.map((sugestao) => (
                        <option key={sugestao} value={sugestao} />
                      ))}
                    </datalist>
                  </Campo>
                </div>
              </section>

              {/* Cardápio */}
              <section aria-label="Cardápio, preço e ordem">
                <TituloSecao>Cardápio, preço e ordem</TituloSecao>
                <div className="space-y-6">
                  <div>
                    <span className="block text-[1.25rem] font-bold text-slate-300 mb-2">Restaurante</span>
                    <div className="flex items-center gap-3 px-5 h-16 rounded-2xl border border-white/12 bg-white/[0.04]" aria-label={`Produto de ${infoAba.rotulo} (definido pela aba)`}>
                      <span className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: infoAba.cor }}>
                        {(() => { const Icone = ICONE_MODO[aba]; return <Icone size={22} aria-hidden /> })()}
                      </span>
                      <span className="text-2xl font-bold">{infoAba.rotulo}</span>
                      <span className="text-slate-500 text-base font-semibold ml-auto">definido pela aba</span>
                    </div>
                  </div>
                  <Campo id="produto-categoria" label="Categoria *" erro={erros.categoria} dica="Escolha uma existente ou crie outra — ela vira aba no cardápio do cliente.">
                    <input
                      id="produto-categoria"
                      name="categoria"
                      autoComplete="off"
                      type="text"
                      maxLength={40}
                      list={`categorias-${aba}`}
                      value={form.categoria}
                      onChange={(e) => atualizarCampo('categoria', e.target.value)}
                      placeholder="Ex.: Pizzas Salgadas…"
                      className="input-totem"
                    />
                    <datalist id={`categorias-${aba}`}>
                      {sugestoesCategoria.map((categoria) => (
                        <option key={categoria} value={categoria} />
                      ))}
                    </datalist>
                  </Campo>
                  <div className="grid grid-cols-2 gap-5">
                    <Campo id="produto-preco" label="Preço (R$) *" erro={erros.preco}>
                      <input
                        id="produto-preco"
                        name="preco"
                        autoComplete="off"
                        inputMode="decimal"
                        type="text"
                        value={form.preco}
                        onChange={(e) => atualizarCampo('preco', e.target.value)}
                        placeholder="0,00"
                        className="input-totem tabular-nums"
                      />
                    </Campo>
                    <Campo id="produto-ordem" label="Ordem *" erro={erros.ordem} dica="Menor aparece primeiro.">
                      <input
                        id="produto-ordem"
                        name="ordem"
                        autoComplete="off"
                        inputMode="numeric"
                        type="text"
                        value={form.ordem}
                        onChange={(e) => atualizarCampo('ordem', e.target.value.replace(/[^\d]/g, ''))}
                        placeholder="0"
                        className="input-totem tabular-nums"
                      />
                    </Campo>
                  </div>
                </div>
              </section>

              {/* Aparência */}
              <section aria-label="Aparência">
                <TituloSecao>Aparência</TituloSecao>
                <div className="space-y-6">
                  <Campo
                    id="produto-imagem"
                    label="Imagem"
                    dica={imagemDesconhecida ? undefined : 'Ilustração do pacote do totem. Sem imagem, o cardápio usa a arte na cor abaixo.'}
                    erro={imagemDesconhecida ? 'Este arquivo não está no pacote do totem — no cardápio vale a arte na cor.' : undefined}
                  >
                    <select
                      id="produto-imagem"
                      name="imagem"
                      value={form.imagem}
                      onChange={(e) => atualizarCampo('imagem', e.target.value)}
                      className="input-totem"
                    >
                      <option value="">Sem imagem — arte na cor do produto</option>
                      {imagemDesconhecida && (
                        <option value={form.imagem}>{form.imagem} (não encontrado no pacote)</option>
                      )}
                      {MODOS.map((modo) => (
                        <optgroup key={modo.id} label={modo.rotulo}>
                          {IMAGENS_DISPONIVEIS.filter((nome) => nome.startsWith(`${modo.id}-`)).map((nome) => (
                            <option key={nome} value={nome}>{nome}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </Campo>
                  <div>
                    <span className="block text-[1.25rem] font-bold text-slate-300 mb-2">Cor da arte</span>
                    <div className="flex items-start gap-4">
                      <div className="grid grid-cols-4 gap-3 flex-1">
                        {CORES_PREDEFINIDAS.map((cor) => (
                          <button
                            key={cor}
                            type="button"
                            aria-label={`Cor ${cor}`}
                            aria-pressed={form.cor === cor}
                            onClick={() => atualizarCampo('cor', cor)}
                            className={`h-14 rounded-2xl border-2 transition-[transform,box-shadow] duration-150 ${
                              form.cor === cor ? 'ring-4 ring-white scale-105' : 'border-transparent'
                            }`}
                            style={{ backgroundColor: cor }}
                          />
                        ))}
                      </div>
                      <div className="flex flex-col items-center gap-2 shrink-0">
                        <label htmlFor="produto-cor-personalizada" className="sr-only">Cor personalizada</label>
                        <input
                          id="produto-cor-personalizada"
                          type="color"
                          value={form.cor}
                          onChange={(e) => atualizarCampo('cor', e.target.value)}
                          className="w-16 h-14 rounded-2xl bg-white/[0.06] border border-white/15 p-1 cursor-pointer"
                        />
                        <span className="text-slate-400 text-sm font-bold tabular-nums uppercase">{form.cor}</span>
                      </div>
                    </div>
                    <p className="text-slate-500 text-[1.05rem] font-medium mt-2">
                      Vale quando não há imagem. O último botão abre qualquer cor.
                    </p>
                  </div>
                </div>
              </section>

              {/* Disponibilidade */}
              <section aria-label="Disponibilidade">
                <TituloSecao>Disponibilidade</TituloSecao>
                <div className="flex items-center justify-between gap-4 p-5 rounded-3xl border border-white/12 bg-white/[0.04]">
                  <div>
                    <div className="text-2xl font-bold">Produto ativo</div>
                    <p className="text-slate-400 text-base font-medium mt-1">
                      Ativos aparecem no cardápio de {infoAba.rotulo}. Desative para pausar sem excluir.
                    </p>
                  </div>
                  <Switch
                    checked={form.ativo}
                    label={form.ativo ? 'Desativar produto' : 'Ativar produto'}
                    onChange={() => atualizarCampo('ativo', !form.ativo)}
                  />
                </div>
                {editandoId && (
                  <p className="text-slate-600 text-sm font-semibold mt-4 break-all">
                    ID interno (não editável): {editandoId}
                  </p>
                )}
              </section>
            </div>

            <div className="shrink-0 border-t border-white/10 px-6 py-4 bg-[#0b101d]/95">
              {confirmarDescarte ? (
                <div role="alert" className="flex flex-col gap-3">
                  <p className="text-amber-300 text-lg font-bold text-center">Descartar as alterações não salvas?</p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      autoFocus
                      onClick={() => setConfirmarDescarte(false)}
                      className="btn-totem-secondary flex-1 h-16 rounded-3xl !text-xl font-bold"
                    >
                      Continuar editando
                    </button>
                    <button
                      type="button"
                      onClick={fecharEditor}
                      className="btn-totem-danger flex-1 h-16 rounded-3xl !text-xl font-bold"
                    >
                      Descartar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => tentarFecharEditor()}
                    disabled={salvando}
                    className="btn-totem-secondary flex-1 h-16 rounded-3xl !text-xl font-bold disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void salvarProduto()}
                    disabled={salvando}
                    className="btn-totem-primary flex-1 h-16 rounded-3xl !text-xl font-bold disabled:opacity-50"
                  >
                    {salvando ? 'Salvando…' : editandoId ? 'Salvar alterações' : 'Adicionar produto'}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Confirmação de exclusão */}
      {produtoExcluindo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-6" style={{ overscrollBehavior: 'contain' }}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-excluir-produto"
            aria-describedby="descricao-excluir-produto"
            className="panel-totem w-full max-w-[560px] text-center animate-pop"
          >
            <h2 id="titulo-excluir-produto" className="text-[2.5rem] font-black text-white">Excluir produto?</h2>
            <p id="descricao-excluir-produto" className="text-slate-300 text-[1.5rem] font-semibold mt-4">
              “{produtoExcluindo.nome}” ({infoModo(produtoExcluindo.modo).rotulo} · {produtoExcluindo.categoria} ·{' '}
              <span className="tabular-nums">{formatarMoeda(produtoExcluindo.preco)}</span>) sai do cardápio na hora.
              Essa ação não tem desfazer.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-8">
              <button
                type="button"
                autoFocus
                disabled={excluindo}
                onClick={() => setProdutoExcluindo(null)}
                className="btn-totem-secondary h-20 rounded-3xl text-2xl font-bold disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={excluindo}
                onClick={() => void confirmarExclusao()}
                className="btn-totem-danger h-20 rounded-3xl text-2xl font-bold disabled:opacity-50"
              >
                {excluindo ? 'Excluindo…' : 'Excluir produto'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast de feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw] px-6 py-4 rounded-3xl border text-lg font-bold text-center shadow-2xl animate-pop ${
            toast.erro
              ? 'bg-red-950/95 border-red-500/50 text-red-200'
              : 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}
