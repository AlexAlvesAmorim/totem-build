import { useState, useEffect } from 'react'
import type { MouseEventHandler } from 'react'
import { Pencil, ShoppingBag, Trash2 } from 'lucide-react'
import { api } from '@/services/api'
import type { ModoTotem, Produto } from '@shared/types'
import { MODOS, infoModo } from '@shared/catalogo'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onVoltar: () => void
}

export default function Produtos({ onVoltar }: Props) {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [carregando, setCarregando] = useState(true)
  const [editando, setEditando] = useState<Produto | null>(null)
  const [novoNome, setNovoNome] = useState('')
  const [novaDescricao, setNovaDescricao] = useState('')
  const [novoPreco, setNovoPreco] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [novoModo, setNovoModo] = useState<ModoTotem>('pizzaria')
  const [novaImagem, setNovaImagem] = useState('')
  const [novaCor, setNovaCor] = useState('#2563eb')
  const [ativo, setAtivo] = useState(true)
  const [erroForm, setErroForm] = useState('')
  const [produtoExcluindo, setProdutoExcluindo] = useState<Produto | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  useEffect(() => {
    carregarProdutos()
  }, [])

  const carregarProdutos = async () => {
    setCarregando(true)
    try {
      const lista = await api.listarProdutosTodos()
      setProdutos(lista as Produto[])
    } catch {
      setProdutos([])
    } finally {
      setCarregando(false)
    }
  }

  const salvarProduto: MouseEventHandler<HTMLButtonElement> = async () => {
    setErroForm('')
    if (!novoNome.trim() || !novoPreco.trim() || !novaCategoria.trim()) {
      setErroForm('Preencha nome, preço e categoria.')
      return
    }

    // Aceita "12,50" / "1.234,56" (pt-BR) e "12.50"
    const precoTexto = novoPreco.trim()
    const preco = precoTexto.includes(',')
      ? parseFloat(precoTexto.replace(/\./g, '').replace(',', '.'))
      : parseFloat(precoTexto)
    if (!Number.isFinite(preco) || preco <= 0) {
      setErroForm('Informe um preço válido maior que zero.')
      return
    }

    const produto = {
      id: editando ? editando.id : `prod_${Date.now()}`,
      nome: novoNome,
      descricao: novaDescricao.trim(),
      preco,
      categoria: novaCategoria,
      cor: novaCor,
      modo: novoModo,
      imagem: novaImagem.trim(),
      ativo,
      ordem: editando ? editando.ordem : produtos.length + 1,
    }

    try {
      await api.salvarProduto(produto)
      setEditando(null)
      setNovoNome('')
      setNovaDescricao('')
      setNovoPreco('')
      setNovaCategoria('')
      setNovoModo('pizzaria')
      setNovaImagem('')
      setNovaCor('#2563eb')
      setAtivo(true)
      await carregarProdutos()
    } catch {
      setErroForm('Erro ao salvar produto.')
    }
  }

  const editarProduto = (p: Produto) => {
    setEditando(p)
    setNovoNome(p.nome)
    setNovaDescricao(p.descricao || '')
    setNovoPreco(p.preco.toString())
    setNovaCategoria(p.categoria)
    setNovoModo(p.modo ?? 'pizzaria')
    setNovaImagem(p.imagem ?? '')
    setNovaCor(p.cor)
    setAtivo(p.ativo === 1)
  }

  const confirmarExclusao = async () => {
    if (!produtoExcluindo) return
    setExcluindo(true)
    setErroForm('')
    try {
      await api.excluirProduto(produtoExcluindo.id)
      setProdutoExcluindo(null)
      await carregarProdutos()
    } catch {
      setErroForm('Erro ao excluir o produto. Tente novamente.')
    } finally {
      setExcluindo(false)
    }
  }

  const cancelarEdicao = () => {
    setErroForm('')
    setEditando(null)
    setNovoNome('')
    setNovaDescricao('')
    setNovoPreco('')
    setNovaCategoria('')
    setNovoModo('pizzaria')
    setNovaImagem('')
    setNovaCor('#2563eb')
    setAtivo(true)
  }

  const coresPredefinidas = [
    '#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed',
    '#4338ca', '#db2777', '#0891b2', '#475569', '#ea580c',
    '#334155', '#6d28d9',
  ]

  return (
    <div className="flex flex-col h-full w-full p-[3rem] overflow-y-auto">
      <div className="flex items-center justify-between mb-[3rem]">
        <h1 className="text-6xl font-black tracking-tight">Produtos</h1>
        <button
          onClick={onVoltar}
          className="btn-totem-secondary h-20 w-20 min-w-[200px]"
        >
          Voltar
        </button>
      </div>

      {/* Formulário de produto */}
      <div className="panel-totem w-full max-w-[700px] mb-[4rem]">
        <div className="flex items-center justify-between mb-[3rem]">
          <h2 className="text-[3rem] font-bold text-white">
            {editando ? 'Editar produto' : 'Novo produto'}
          </h2>
          {editando && (
            <button
              onClick={cancelarEdicao}
              className="btn-totem-secondary h-[3rem] px-[1.5rem] text-[2rem]"
            >
              Cancelar
            </button>
          )}
        </div>

        {erroForm && (
          <div role="alert" className="mb-[2rem] p-[1.5rem] bg-red-900/30 border border-red-500/30 rounded-3xl text-red-300 text-[1.5rem] text-center">
            {erroForm}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[2rem]">
          <div>
            <label htmlFor="produto-nome" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Nome</label>
            <input
              id="produto-nome"
              name="nome"
              autoComplete="off"
              type="text"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Ex.: Pizza Margherita…"
              className="input-totem"
            />
          </div>
          <div>
            <label htmlFor="produto-preco" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Preço (R$)</label>
            <input
              id="produto-preco"
              name="preco"
              autoComplete="off"
              inputMode="decimal"
              type="number"
              step="0.01"
              value={novoPreco}
              onChange={(e) => setNovoPreco(e.target.value)}
              placeholder="0,00…"
              className="input-totem"
            />
          </div>
          <div>
            <label htmlFor="produto-categoria" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Categoria</label>
            <input
              id="produto-categoria"
              name="categoria"
              autoComplete="off"
              type="text"
              value={novaCategoria}
              onChange={(e) => setNovaCategoria(e.target.value)}
              placeholder="Ex.: Pizzas Salgadas…"
              className="input-totem"
            />
          </div>
          <div className="md:col-span-3">
            <label htmlFor="produto-descricao" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Descrição</label>
            <textarea
              id="produto-descricao"
              name="descricao"
              autoComplete="off"
              rows={2}
              maxLength={120}
              value={novaDescricao}
              onChange={(e) => setNovaDescricao(e.target.value)}
              placeholder="Ex.: Molho de tomate, muçarela fresca e manjericão…"
              className="input-totem w-full resize-none"
            />
            <div className="text-[1rem] text-slate-500 mt-[0.5rem]">Aparece no cardápio, embaixo do nome. Pode deixar vazio.</div>
          </div>
          <div>
            <label htmlFor="produto-modo" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Modo</label>
            <select
              id="produto-modo"
              name="modo"
              value={novoModo}
              onChange={(e) => setNovoModo(e.target.value as ModoTotem)}
              className="input-totem"
            >
              {MODOS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.rotulo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="produto-imagem" className="block text-[1.5rem] text-slate-400 mb-[1rem]">Imagem (.svg)</label>
            <input
              id="produto-imagem"
              name="imagem"
              autoComplete="off"
              type="text"
              value={novaImagem}
              onChange={(e) => setNovaImagem(e.target.value)}
              placeholder="Ex.: burgueria-bacon-burger.svg…"
              className="input-totem"
            />
          </div>
          <div>
            <div className="text-[1.5rem] text-slate-400 mb-[1rem]">Cor</div>
            <div className="grid grid-cols-4 gap-[1rem]">
              {coresPredefinidas.map((cor) => (
                <button
                  key={cor}
                  type="button"
                  aria-label={`Cor ${cor}`}
                  aria-pressed={novaCor === cor}
                  onClick={() => setNovaCor(cor)}
                  className={`h-16 rounded-xl border-2 transition-[transform,box-shadow] duration-150 ${
                    novaCor === cor
                      ? 'ring-4 ring-white scale-105'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: cor }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-end">
            <label htmlFor="ativo-produto" className="flex items-center gap-[1rem] mb-[2rem] cursor-pointer">
              <input
                id="ativo-produto"
                type="checkbox"
                checked={ativo}
                onChange={() => setAtivo(!ativo)}
                className="w-[3rem] h-[3rem] rounded-full accent-emerald-500 shrink-0"
              />
              <span className="text-[1.5rem] text-slate-300">Produto ativo</span>
            </label>
          </div>
        </div>

        <div className="mt-[3rem]">
          <button
            onClick={salvarProduto}
            className="w-full btn-totem-primary"
          >
            {editando ? 'Salvar alterações' : 'Adicionar produto'}
          </button>
        </div>
      </div>

      {/* Lista de produtos */}
      <div className="panel-totem w-full max-w-[900px] mx-auto">
        <h2 className="text-[3rem] font-bold text-white mb-[3rem]">Catálogo de produtos</h2>

        {carregando ? (
          <div className="flex flex-col items-center justify-center h-[300px]">
            <div className="text-[3rem] font-bold text-white animate-pulse mb-[1rem]">
              Carregando…
            </div>
          </div>
        ) : produtos.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-[4rem] text-center">
            <ShoppingBag size={64} className="text-slate-700 mb-[1rem]" aria-hidden />
            <div className="text-[2rem] font-bold text-slate-400">
              Nenhum produto cadastrado
            </div>
          </div>
        ) : (
          <div className="space-y-[1.5rem]">
            {produtos.map((p) => (
              <div
                key={p.id}
                className="flex justify-between items-center p-[2rem] bg-slate-800/50 rounded-3xl border border-slate-700"
              >
                <div className="flex items-center gap-[2rem]">
                  <div
                    className="w-[3rem] h-[3rem] rounded-2xl"
                    style={{ backgroundColor: p.cor }}
                  />
                  <div>
                    <div className="text-[1.75rem] font-bold text-white">
                      {p.nome}
                    </div>
                    <div className="text-[1.25rem] text-slate-400">
                      {infoModo(p.modo).rotulo} • {p.categoria} • <span className="tabular-nums">{formatarMoeda(p.preco)}</span>
                    </div>
                    {p.descricao && (
                      <div className="text-[1.25rem] text-slate-400 line-clamp-2 max-w-[640px]">{p.descricao}</div>
                    )}
                    {p.imagem && (
                      <div className="text-[1rem] text-slate-500">{p.imagem}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-[1rem]">
                  <span className={`px-[1rem] py-[0.5rem] rounded-full text-[1.25rem] ${
                    p.ativo === 1
                      ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-700/30 text-slate-500 border border-slate-700/30'
                  }`}>
                    {p.ativo === 1 ? 'Ativo' : 'Inativo'}
                  </span>
                  <button
                    type="button"
                    aria-label="Editar produto"
                    title="Editar produto"
                    onClick={(e) => {
                      e.stopPropagation()
                      editarProduto(p)
                    }}
                    className="w-14 h-14 rounded-2xl bg-slate-700 text-white border-2 border-slate-600 active:scale-[0.97] flex items-center justify-center"
                  >
                    <Pencil size={26} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label="Excluir produto"
                    title="Excluir produto"
                    onClick={(e) => {
                      e.stopPropagation()
                      setProdutoExcluindo(p)
                    }}
                    className="w-14 h-14 rounded-2xl bg-red-900/30 text-red-400 border-2 border-red-500/30 active:scale-[0.97] flex items-center justify-center"
                  >
                    <Trash2 size={26} aria-hidden />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Confirmação de exclusão — modal próprio (nada de confirm() do sistema) */}
      {produtoExcluindo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
          style={{ overscrollBehavior: 'contain' }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-excluir-produto"
            aria-describedby="descricao-excluir-produto"
            className="panel-totem w-full max-w-[560px] text-center animate-pop"
          >
            <h2 id="titulo-excluir-produto" className="text-[2.5rem] font-black text-white">
              Excluir produto?
            </h2>
            <p id="descricao-excluir-produto" className="text-slate-300 text-[1.5rem] font-semibold mt-4">
              “{produtoExcluindo.nome}” sai do catálogo na hora. Essa ação não tem desfazer.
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
    </div>
  )
}
