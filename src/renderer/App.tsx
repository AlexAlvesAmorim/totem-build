import { useState, useEffect, useCallback, useRef } from 'react'
import Welcome from './pages/Welcome'
import Modo from './pages/Modo'
import Menu from './pages/Menu'
import Pagamento from './pages/Pagamento'
import Sucesso from './pages/Sucesso'
import Admin from './pages/Admin'
import Vendas from './pages/Vendas'
import Produtos from './pages/Produtos'
import type { ModoTotem, PaginaTotem } from '@shared/types'
import { infoModo } from '@shared/catalogo'
import { api } from './services/api'
import { UtensilsCrossed, Wifi, WifiOff } from 'lucide-react'
import { Stepper } from './components/primitives'

const TEMPO_INATIVIDADE_PADRAO = 30_000
const PIN_ADMIN_PADRAO = '0000'

function RelogioTotem() {
  const [agora, setAgora] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setAgora(new Date()), 15000)
    return () => clearInterval(timer)
  }, [])
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const dataBruta = agora.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' })
  const data = dataBruta.charAt(0).toUpperCase() + dataBruta.slice(1)
  return (
    <div className="hidden md:flex flex-col items-end leading-tight">
      <span className="text-2xl font-black tracking-tight">{hora}</span>
      <span className="text-sm font-semibold text-slate-400">{data}</span>
    </div>
  )
}

export default function App() {
  const [pagina, setPagina] = useState<PaginaTotem>('welcome')
  const [adminBloqueado, setAdminBloqueado] = useState<boolean | null>(null)
  const [produtoSelecionado, setProdutoSelecionado] = useState<{
    nome: string
    valor: number
  } | null>(null)
  const [modoSelecionado, setModoSelecionado] = useState<ModoTotem>('pizzaria')
  const [tema, setTema] = useState<string>('aurora')
  const [timeoutInatividade, setTimeoutInatividade] = useState<number>(TEMPO_INATIVIDADE_PADRAO)
  const [modoTeste, setModoTeste] = useState<boolean>(false)
  const [online, setOnline] = useState<boolean>(api.estaOnline())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema)
  }, [tema])

  useEffect(() => {
    const carregar = async () => {
      try {
        const temaSalvo = await api.obterConfig('tema')
        if (temaSalvo) setTema(temaSalvo)
        const timeoutSalvo = await api.obterConfig('timeout_inatividade')
        if (timeoutSalvo) setTimeoutInatividade(parseInt(timeoutSalvo, 10) || TEMPO_INATIVIDADE_PADRAO)
        const testeSalvo = await api.obterConfig('modo_teste')
        if (testeSalvo !== null) setModoTeste(testeSalvo === 'true')
        const pinSalvo = await api.obterConfig('admin_pin')
        if (!pinSalvo) await api.salvarConfig({ admin_pin: PIN_ADMIN_PADRAO })
      } catch {
        // valores padrao mantidos
      } finally {
        setAdminBloqueado(false)
      }
    }
    carregar()
  }, [])

  // Detecta mudanças de conexão globalmente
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

  const resetarTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setPagina('welcome')
    }, timeoutInatividade)
  }, [timeoutInatividade])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // Inatividade de verdade: qualquer toque/tecla reinicia o timer
  useEffect(() => {
    const resetar = () => resetarTimer()
    const eventos: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart']
    for (const evento of eventos) window.addEventListener(evento, resetar, { passive: true })
    resetarTimer()
    return () => {
      for (const evento of eventos) window.removeEventListener(evento, resetar)
    }
  }, [resetarTimer])

  const irPara = useCallback(
    (proxima: PaginaTotem) => {
      setPagina(proxima)
      resetarTimer()
    },
    [resetarTimer]
  )

  const entrarAdmin = useCallback(() => {
    setPagina('admin')
    setAdminBloqueado(true)
    resetarTimer()
  }, [resetarTimer])

  const sairAdmin = useCallback(() => {
    setPagina('welcome')
    setAdminBloqueado(false)
  }, [])

  const irParaVendas = useCallback(() => {
    irPara('vendas')
  }, [irPara])

  const irParaProdutos = useCallback(() => {
    irPara('produtos')
  }, [irPara])

  const aplicarTema = useCallback(
    (id: string) => {
      setTema(id)
    },
    []
  )

  const aplicarTimeout = useCallback(
    (ms: number) => {
      setTimeoutInatividade(ms)
    },
    []
  )

  const aplicarModoTeste = useCallback(
    (ativo: boolean) => {
      setModoTeste(ativo)
    },
    []
  )

  const etapasFluxo = ['Modo', 'Cardápio', 'Pagamento'] as const
  const indiceEtapa: Record<string, number> = { modo: 0, menu: 1, pagamento: 2, sucesso: 3 }
  const mostrarHeaderCliente = pagina === 'modo' || pagina === 'menu' || pagina === 'pagamento' || pagina === 'sucesso'

  return (
    <div className="flex flex-col h-full w-full">
      {mostrarHeaderCliente && (
        <header className="shrink-0 flex items-center justify-between gap-4 px-6 lg:px-10 pt-5">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-[0_16px_32px_-10px_rgba(0,0,0,0.6)]"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, var(--totem-primary, #2563eb), var(--totem-accent, #3b82f6))',
              }}
            >
              <UtensilsCrossed size={26} strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <div className="text-xl font-black tracking-wide">TOTEM BUILD</div>
              <div className="text-xs font-bold tracking-[0.22em] text-slate-400">
                AUTOATENDIMENTO · {infoModo(modoSelecionado).rotulo.toUpperCase()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <RelogioTotem />
            <span
              className={`glass-chip ${online ? 'text-emerald-300' : 'text-amber-300'}`}
            >
              {online ? <Wifi size={18} /> : <WifiOff size={18} />}
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
        </header>
      )}

      {mostrarHeaderCliente && (
        <div className="shrink-0 pt-4 pb-1">
          <Stepper etapas={[...etapasFluxo]} atual={indiceEtapa[pagina] ?? 0} />
        </div>
      )}

      <main className="flex-1 min-h-0 flex flex-col">
      {pagina === 'admin' && adminBloqueado !== false && (
        <Admin
          onSair={sairAdmin}
          onTemaSelecionado={aplicarTema}
          temaAtual={tema}
          timeoutAtual={timeoutInatividade}
          onTimeoutAlterado={aplicarTimeout}
          modoTesteAtual={modoTeste}
          onModoTesteAlterado={aplicarModoTeste}
          onVerVendas={irParaVendas}
          onGerenciarProdutos={irParaProdutos}
        />
      )}
      {pagina === 'welcome' && (
        <Welcome onIniciar={() => irPara('modo')} onAdmin={entrarAdmin} />
      )}
      {pagina === 'modo' && (
        <Modo
          onSelecionar={(modo) => {
            setModoSelecionado(modo)
            irPara('menu')
          }}
          onVoltar={() => irPara('welcome')}
        />
      )}
      {pagina === 'menu' && (
        <Menu
          modo={modoSelecionado}
          onSelecionarProduto={(nome, valor) => {
            setProdutoSelecionado({ nome, valor })
            irPara('pagamento')
          }}
          onCancelar={() => irPara('modo')}
        />
      )}
      {pagina === 'pagamento' && produtoSelecionado && (
        <Pagamento
          produto={produtoSelecionado.nome}
          valor={produtoSelecionado.valor}
          onConcluir={() => irPara('sucesso')}
          onCancelar={() => irPara('menu')}
          modoTeste={modoTeste}
        />
      )}
      {pagina === 'sucesso' && produtoSelecionado && (
        <Sucesso
          produto={produtoSelecionado.nome}
          valor={produtoSelecionado.valor}
          onFinalizar={() => {
            setProdutoSelecionado(null)
            irPara('welcome')
          }}
          tempoRestante={timeoutInatividade / 1000}
        />
      )}
      {pagina === 'vendas' && (
        <Vendas onVoltar={() => irPara('admin')} />
      )}
      {pagina === 'produtos' && (
        <Produtos onVoltar={() => irPara('admin')} />
      )}
      </main>
    </div>
  )
}
