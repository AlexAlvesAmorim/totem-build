import { useState, useEffect } from 'react'
import type { MouseEventHandler } from 'react'
import { BarChart3, ShoppingBag } from 'lucide-react'
import { THEMES, getThemeById } from '@shared/themes'
import type { VendaPendente } from '@shared/electron-api'
import { api } from '@/services/api'
import { formatarMoeda } from '@/utils/format'

interface Props {
  onSair: () => void
  onTemaSelecionado: (id: string) => void
  temaAtual: string
  timeoutAtual: number
  onTimeoutAlterado: (ms: number) => void
  modoTesteAtual: boolean
  onModoTesteAlterado: (ativo: boolean) => void
  onVerVendas: () => void
  onGerenciarProdutos: () => void
}

export default function Admin({
  onSair,
  onTemaSelecionado,
  temaAtual,
  timeoutAtual,
  onTimeoutAlterado,
  modoTesteAtual,
  onModoTesteAlterado,
  onVerVendas,
  onGerenciarProdutos,
}: Props) {
  const [bloqueado, setBloqueado] = useState(true)
  const [pin, setPin] = useState('')
  const [erro, setErro] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [temaSelecionado, setTemaSelecionado] = useState(temaAtual)
  const [timeoutSelecionado, setTimeoutSelecionado] = useState(timeoutAtual)
  const [modoTesteSelecionado, setModoTesteSelecionado] = useState(modoTesteAtual)
  const [pendentes, setPendentes] = useState<VendaPendente[]>([])
  const [mensagemSync, setMensagemSync] = useState<string | null>(null)

  useEffect(() => {
    const carregar = async () => {
      setCarregando(true)
      try {
        // Configs independentes: busca em paralelo, sem waterfall
        const [tema, timeout, teste] = await Promise.all([
          api.obterConfig('tema'),
          api.obterConfig('timeout_inatividade'),
          api.obterConfig('modo_teste'),
        ])
        if (tema) setTemaSelecionado(tema)
        if (timeout) setTimeoutSelecionado(parseInt(timeout, 10) || 30000)
        if (teste !== null) setModoTesteSelecionado(teste === 'true')
      } catch {
        // valores padrão mantidos
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [])

  useEffect(() => {
    const carregarPendentes = async () => {
      try {
        const lista = await api.listarFilaOffline()
        setPendentes(lista as VendaPendente[])
      } catch {
        setPendentes([])
      }
    }
    carregarPendentes()
  }, [])

  // Só remove da fila o que o backend confirmar recebimento.
  // Sem backend configurado (VITE_API_URL), as vendas permanecem na fila.
  const sincronizarTudo = async () => {
    if (pendentes.length === 0) return

    const backendUrl = import.meta.env.VITE_API_URL
    if (!backendUrl) {
      await Promise.allSettled(pendentes.map((p) => api.incrementarTentativa(p.id)))
      setMensagemSync('Backend não configurado (defina VITE_API_URL). Vendas mantidas na fila.')
      return
    }

    try {
      const resposta = await fetch(`${backendUrl}/vendas/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendas: pendentes }),
      })
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`)

      const dados = (await resposta.json().catch(() => null)) as
        | { sincronizadosIds?: number[] }
        | null
      const idsConfirmados = dados?.sincronizadosIds ?? pendentes.map((p) => p.id)

      await Promise.allSettled(
        pendentes
          .filter((p) => idsConfirmados.includes(p.id))
          .map(async (p) => {
            if (p.venda_id !== null) await api.marcarVendaSincronizada(p.venda_id)
            await api.removerFilaOffline(p.id)
          })
      )
      setMensagemSync('Sincronização concluída.')
    } catch {
      await Promise.allSettled(pendentes.map((p) => api.incrementarTentativa(p.id)))
      setMensagemSync('Backend indisponível. Vendas mantidas na fila para nova tentativa.')
    }

    try {
      const lista = await api.listarFilaOffline()
      setPendentes(lista as VendaPendente[])
    } catch {
      setPendentes([])
    }
  }

  const validarPin = async (candidato: string) => {
    if (candidato.length !== 4) {
      setErro(true)
      return
    }
    try {
      const pinSalvo = await api.obterConfig('admin_pin')
      // Sem PIN configurado vale o bootstrap padrão; configurado, não há bypass.
      const esperado = pinSalvo ?? '0000'
      if (candidato === esperado) {
        setBloqueado(false)
      } else {
        setErro(true)
        setPin('')
      }
    } catch {
      setErro(true)
    }
  }

  const digitar = (novoPin: string) => {
    if (novoPin.length > 4) return
    setPin(novoPin)
    setErro(false)
    // Ao completar o 4º dígito, valida na hora — sem botão extra no totem
    if (novoPin.length === 4) void validarPin(novoPin)
  }

  const digito: MouseEventHandler<HTMLButtonElement> = (event) => {
    digitar(pin + (event.currentTarget.dataset.digit ?? ''))
  }

  const apagar: MouseEventHandler<HTMLButtonElement> = () => {
    digitar(pin.slice(0, -1))
  }

  // Teclado físico também digita o PIN (teste no desktop/dev)
  useEffect(() => {
    if (!bloqueado) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) digitar(pin + e.key)
      else if (e.key === 'Backspace') digitar(pin.slice(0, -1))
      else if (e.key === 'Enter') void validarPin(pin)
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
    // digitar/validarPin leem o estado atual via closure do render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloqueado, pin])

  const salvar = async () => {
    await api.salvarConfig({
      tema: temaSelecionado,
      timeout_inatividade: String(timeoutSelecionado),
      modo_teste: String(modoTesteSelecionado),
    })
    onTemaSelecionado(temaSelecionado)
    onTimeoutAlterado(timeoutSelecionado)
    onModoTesteAlterado(modoTesteSelecionado)
  }

  if (bloqueado) {
    return (
      <div className="flex flex-col items-center justify-center h-full w-full p-[3rem]">
        <h1 className="text-7xl font-black tracking-tight mb-[1.5rem]">Admin</h1>
        <p className="text-[4rem] font-bold text-white mb-[2rem] text-center">
          Digite o PIN de administração
        </p>

        {/* Pontos de progresso do PIN (o usuário enxerga quantos dígitos faltam) */}
        <div className="flex gap-4 mb-[3rem]" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`w-6 h-6 rounded-full border-2 transition-colors duration-150 ${
                i < pin.length ? 'bg-white border-white' : 'bg-transparent border-slate-500'
              }`}
            />
          ))}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {pin.length} de 4 dígitos digitados
        </span>

        <div className="flex gap-[1rem] w-full max-w-[600px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Dígito ${n}`}
              onClick={digito}
              data-digit={String(n)}
              className="w-24 h-24 rounded-3xl bg-slate-800 text-white text-4xl border-4 border-slate-700 active:scale-95"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            aria-label="Apagar dígito"
            onClick={apagar}
            className="w-24 h-24 rounded-3xl bg-slate-800 text-white text-4xl border-4 border-slate-700 active:scale-95"
          >
            <span aria-hidden="true">&larr;</span>
          </button>
          <button
            type="button"
            aria-label="Dígito 0"
            onClick={digito}
            data-digit="0"
            className="w-24 h-24 rounded-3xl bg-slate-800 text-white text-4xl border-4 border-slate-700 active:scale-95"
          >
            0
          </button>
        </div>

        <div className="mt-[2rem] w-full max-w-[600px]">
          <button
            type="button"
            onClick={() => void validarPin(pin)}
            disabled={pin.length !== 4}
            className="w-full btn-totem-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Desbloquear
          </button>
        </div>

        {erro && (
          <div role="alert" className="mt-[1.5rem] p-[1.5rem] bg-red-900/30 border border-red-500/30 rounded-3xl text-red-300 text-[1.5rem] text-center">
            PIN inválido. Digite novamente.
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full p-[3rem] overflow-y-auto">
      <div className="flex items-center justify-between mb-[3rem]">
        <h1 className="text-6xl font-black tracking-tight">Admin</h1>
        <button
          onClick={onSair}
          className="btn-totem-secondary h-20 w-20 min-w-[200px]"
        >
          Sair
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-[3rem] w-full max-w-[800px]">

        <div className="panel-totem">
          <h2 className="text-[3rem] font-bold text-white mb-[3rem]">Aparência</h2>
          <div className="text-[1.5rem] text-slate-400 mb-[2rem]">
            Escolha a cor do totem:
          </div>
          <div className="grid grid-cols-4 gap-[1rem]">
            {THEMES.map((tema) => (
              <button
                key={tema.id}
                type="button"
                aria-label={`Tema ${tema.name}`}
                aria-pressed={temaSelecionado === tema.id}
                title={tema.name}
                onClick={() => setTemaSelecionado(tema.id)}
                className="h-20 rounded-3xl border-4 transition-transform duration-150 active:scale-[0.97]"
                style={{
                  backgroundColor: tema.primary,
                  backgroundImage: tema.texture,
                  backgroundSize: tema.textureSize,
                  borderColor: tema.primaryBorder,
                  boxShadow:
                    temaSelecionado === tema.id ? `0 0 0 4px ${tema.primary}` : undefined,
                  transform: temaSelecionado === tema.id ? 'scale(1.05)' : undefined,
                }}
              />
            ))}
          </div>
          <div className="mt-[3rem] text-[1.5rem] text-slate-400">
            Tema selecionado: <span className="text-white font-bold">{getThemeById(temaSelecionado).name}</span>
          </div>
        </div>

        <div className="panel-totem flex flex-col justify-between">
          <div>
            <h2 className="text-[3rem] font-bold text-white mb-[3rem]">Configuração</h2>

            <div className="mb-[2rem]">
              <div className="flex justify-between items-center mb-[1rem]">
                <label htmlFor="timeout-inatividade" className="text-[1.5rem] text-slate-300">Timeout de inatividade</label>
                <span className="text-[1.5rem] text-white tabular-nums">{Math.round(timeoutSelecionado / 1000)}s</span>
              </div>
              <input
                id="timeout-inatividade"
                name="timeout"
                type="range"
                min="10"
                max="300"
                step="10"
                value={timeoutSelecionado / 1000}
                onChange={(event) => setTimeoutSelecionado(parseInt(event.target.value, 10) * 1000)}
                className="w-full accent-emerald-500"
              />
            </div>

            <label htmlFor="modo-teste" className="flex items-center gap-[1.5rem] mb-[2rem] cursor-pointer">
              <input
                id="modo-teste"
                type="checkbox"
                checked={modoTesteSelecionado}
                onChange={() => setModoTesteSelecionado(!modoTesteSelecionado)}
                className="w-[3rem] h-[3rem] rounded-full accent-emerald-500 shrink-0"
              />
              <span className="text-[1.5rem] text-slate-300">
                Modo teste (sem pagamento real)
              </span>
            </label>
          </div>

          <div className="mt-auto">
            <button
              onClick={salvar}
              disabled={carregando}
              className="w-full btn-totem-primary opacity-100"
            >
              Salvar
            </button>
          </div>
        </div>

      </div>

      {/* Ações rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[2rem] w-full max-w-[800px] mt-[3rem]">
        <div className="panel-totem p-[3rem] text-center">
          <BarChart3 size={64} className="text-slate-600 mb-[1.5rem] mx-auto" aria-hidden />
          <h2 className="text-[3rem] font-bold text-white mb-[1rem]">Ver Vendas</h2>
          <div className="text-[1.5rem] text-slate-400 mb-[3rem]">
            Acompanhe o histórico completo de vendas e relatórios
          </div>
          <button
            onClick={onVerVendas}
            className="w-full btn-totem-primary"
          >
            Abrir relatório
          </button>
        </div>

        <div className="panel-totem p-[3rem] text-center">
          <ShoppingBag size={64} className="text-slate-600 mb-[1.5rem] mx-auto" aria-hidden />
          <h2 className="text-[3rem] font-bold text-white mb-[1rem]">Gerenciar Produtos</h2>
          <div className="text-[1.5rem] text-slate-400 mb-[3rem]">
            Adicione, edite e organize o catálogo do totem
          </div>
          <button
            onClick={onGerenciarProdutos}
            className="w-full btn-totem-primary"
          >
            Gerenciar catálogo
          </button>
        </div>
      </div>

      {/* Sincronização offline */}
      <div className="panel-totem mt-[3rem] w-full max-w-[800px]">
        <h2 className="text-[3rem] font-bold text-white mb-[3rem]">Sincronização (offline)</h2>
        <div className="text-[1.5rem] text-slate-300 mb-[2rem]">
          Vendas salvas localmente aguardando sincronização:
        </div>

        {pendentes.length === 0 ? (
          <div className="p-[1.5rem] bg-emerald-900/30 border border-emerald-500/30 rounded-3xl text-emerald-300 text-[1.5rem] text-center">
            Nenhuma venda pendente
          </div>
        ) : (
          <div className="space-y-[1rem]">
            {pendentes.map((p) => (
              <div
                key={p.id}
                className="flex justify-between items-center p-[1.5rem] bg-slate-800/50 rounded-3xl border border-slate-700"
              >
                <div>
                  <div className="text-[1.5rem] font-bold text-white">
                    {p.produto}
                  </div>
                  <div className="text-[1.25rem] text-slate-400">
                    <span className="tabular-nums">{formatarMoeda(p.valor)}</span> • tentativa {p.tentativa}
                  </div>
                </div>
                <div className="text-[1.25rem] text-slate-500">
                  {new Date(p.criada_em).toLocaleString('pt-BR')}
                </div>
              </div>
            ))}
          </div>
        )}

        {mensagemSync && (
          <div className="mt-[2rem] p-[1.5rem] bg-slate-800/50 border border-slate-700 rounded-3xl text-slate-200 text-[1.5rem] text-center">
            {mensagemSync}
          </div>
        )}

        <div className="mt-[3rem]">
          <button
            onClick={sincronizarTudo}
            disabled={pendentes.length === 0}
            className={`w-full btn-totem-primary ${
              pendentes.length === 0 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            Sincronizar todas as vendas
          </button>
        </div>
      </div>
    </div>
  )
}
