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
  const [novoPreco, setNovoPreco] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [novoModo, setNovoModo] = useState<ModoTotem>('pizzaria')
  const [novaImagem, setNovaImagem] = useState('')
  const [novaCor, setNovaCor] = useState('#2563eb')
  const [ativo, setAtivo] = useState(true)
  const [erroForm, setErroForm] = useState('')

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
      setErroForm('Preencha nome, preco e categoria.')
      return
    }

    // Aceita "12,50" / "1.234,56" (pt-BR) e "12.50"
    const precoTexto = novoPreco.trim()
    const preco = precoTexto.includes(',')
      ? parseFloat(precoTexto.replace(/\./g, '').replace(',', '.'))
      : parseFloat(precoTexto)
    if (!Number.isFinite(preco) || preco <= 0) {
      setErroForm('Informe um preco valido maior que zero.')
      return
    }

    const produto = {
      id: editando ? editando.id : `prod_${Date.now()}`,
      nome: novoNome,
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
    setNovoPreco(p.preco.toString())
    setNovaCategoria(p.categoria)
    setNovoModo(p.modo ?? 'pizzaria')
    setNovaImagem(p.imagem ?? '')
    setNovaCor(p.cor)
    setAtivo(p.ativo === 1)
  }

  const excluirProduto = async (id: string) => {
    if (!confirm('Excluir este produto?')) return
    try {
      await api.excluirProduto(id)
      await carregarProdutos()
    } catch {
      // erro silencioso
    }
  }

  const cancelarEdicao = () => {
    setErroForm('')
    setEditando(null)
    setNovoNome('')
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
        <div className="text-6xl font-black tracking-tight">
          Produtos
        </div>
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
          <div className="text-[3rem] font-bold text-white">
            {editando ? 'Editar Produto' : 'Novo Produto'}
          </div>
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
          <div className="mb-[2rem] p-[1.5rem] bg-red-900/30 border border-red-500/30 rounded-3xl text-red-300 text-[1.5rem] text-center">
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
              placeholder="Ex: Pizza Margherita"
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
              placeholder="0,00"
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
              placeholder="Ex: Pizzas Salgadas"
              className="input-totem"
            />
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
              placeholder="Ex: burgueria-bacon-burger.svg"
              className="input-totem"
            />
          </div>
          <div>
            <div className="text-[1.5rem] text-slate-400 mb-[1rem]">Cor</div>
            <div className="grid grid-cols-4 gap-[1rem]">
              {coresPredefinidas.map((cor) => (
                <button
                  key={cor}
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
            <div className="flex items-center gap-[1rem] mb-[2rem]">
              <input
                id="ativo-produto"
                type="checkbox"
                checked={ativo}
                onChange={() => setAtivo(!ativo)}
                className="w-[3rem] h-[3rem] rounded-full accent-emerald-500"
              />
              <label htmlFor="ativo-produto" className="text-[1.5rem] text-slate-300 cursor-pointer">
                Produto ativo
              </label>
            </div>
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
        <div className="text-[3rem] font-bold text-white mb-[3rem]">
          Catálogo de Produtos
        </div>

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
                      excluirProduto(p.id)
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
    </div>
  )
}
