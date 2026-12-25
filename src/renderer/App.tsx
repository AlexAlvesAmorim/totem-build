import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react'
import Welcome from './pages/Welcome'
import Modo from './pages/Modo'
import Menu from './pages/Menu'
import Pagamento from './pages/Pagamento'
import Sucesso from './pages/Sucesso'
import type { ModoTotem, PaginaTotem } from '@shared/types'
import { infoModo } from '@shared/catalogo'
import { getThemeById } from '@shared/themes'
import { api } from './services/api'
import { UtensilsCrossed, Wifi, WifiOff } from 'lucide-react'
import { Stepper } from './components/primitives'

// Páginas de administração só carregam quando abertas (bundle menor no fluxo do cliente)
const Admin = lazy(() => import('./pages/Admin'))
const Vendas = lazy(() => import('./pages/Vendas'))
const Produtos = lazy(() => import('./pages/Produtos'))

const TEMPO_INATIVIDADE_PADRAO = 30_000
const PIN_ADMIN_PADRAO = '0000'
const ETAPAS_FLUXO = ['Modo', 'Cardápio', 'Pagamento'] as const
const INDICE_ETAPA: Record<string, number> = { modo: 0, menu: 1, pagamento: 2, sucesso: 3 }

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
    imagem: string
  } | null>(null)
  const [modoSelecionado, setModoSelecionado] = useState<ModoTotem>('pizzaria')
  const [tema, setTema] = useState<string>('aurora')
  const [timeoutInatividade, setTimeoutInatividade] = useState<number>(TEMPO_INATIVIDADE_PADRAO)
  const [modoTeste, setModoTeste] = useState<boolean>(false)
  const [online, setOnline] = useState<boolean>(api.estaOnline())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const raiz = document.documentElement
    raiz.setAttribute('data-theme', tema)
    const { texture, textureSize } = getThemeById(tema)
    raiz.style.setProperty('--texture-image', texture)
    raiz.style.setProperty('--texture-size', textureSize)
  }, [tema])

  useEffect(() => {
    const carregar = async () => {
      try {
        // Configs independentes: busca em paralelo, sem waterfall
        const [temaSalvo, timeoutSalvo, testeSalvo, pinSalvo] = await Promise.all([
          api.obterConfig('tema'),
          api.obterConfig('timeout_inatividade'),
          api.obterConfig('modo_teste'),
          api.obterConfig('admin_pin'),
        ])
        if (temaSalvo) setTema(temaSalvo)
        if (timeoutSalvo) setTimeoutInatividade(parseInt(timeoutSalvo, 10) || TEMPO_INATIVIDADE_PADRAO)
        if (testeSalvo !== null) setModoTeste(testeSalvo === 'true')
        if (!pinSalvo) await api.salvarConfig({ admin_pin: PIN_ADMIN_PADRAO })
      } catch {
        // valores padrão mantidos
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

  const mostrarHeaderCliente = pagina === 'modo' || pagina === 'menu' || pagina === 'pagamento' || pagina === 'sucesso'

  return (
    <div className="flex flex-col h-full w-full">
      {mostrarHeaderCliente && (
        <header className="shrink-0 flex items-center justify-between gap-4 px-6 lg:px-10 pt-5">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-[0_16px_32px_-10px_rgba(0,0,0,0.6)]"
              style={{
                backgroundColor: 'var(--totem-primary, #2563eb)',
              }}
            >
              <UtensilsCrossed size={26} strokeWidth={2.2}  aria-hidden/>
            </div>
            <div className="leading-tight">
              <div className="text-xl font-black tracking-wide">TOTEM BUILD</div>
              <div className="text-sm font-semibold text-slate-400">
                Modo {infoModo(modoSelecionado).rotulo}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <RelogioTotem />
            <span
              className={`glass-chip ${online ? 'text-emerald-300' : 'text-amber-300'}`}
            >
              {online ? <Wifi size={18}  aria-hidden/> : <WifiOff size={18}  aria-hidden/>}
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
        </header>
      )}

      {mostrarHeaderCliente && (
        <div className="shrink-0 pt-4 pb-1">
          <Stepper etapas={ETAPAS_FLUXO} atual={INDICE_ETAPA[pagina] ?? 0} />
        </div>
      )}

      <main className="flex-1 min-h-0 flex flex-col">
      {pagina === 'admin' && adminBloqueado !== false && (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center text-2xl font-bold text-slate-400" role="status">Carregando…</div>}>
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
        </Suspense>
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
          onSelecionarProduto={(nome, valor, imagem) => {
            setProdutoSelecionado({ nome, valor, imagem })
            irPara('pagamento')
          }}
          onCancelar={() => irPara('modo')}
        />
      )}
      {pagina === 'pagamento' && produtoSelecionado && (
        <Pagamento
          produto={produtoSelecionado.nome}
          valor={produtoSelecionado.valor}
          imagem={produtoSelecionado.imagem}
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
        <Suspense fallback={<div className="flex-1 flex items-center justify-center text-2xl font-bold text-slate-400" role="status">Carregando…</div>}>
          <Vendas onVoltar={() => irPara('admin')} />
        </Suspense>
      )}
      {pagina === 'produtos' && (
        <Suspense fallback={<div className="flex-1 flex items-center justify-center text-2xl font-bold text-slate-400" role="status">Carregando…</div>}>
          <Produtos onVoltar={() => irPara('admin')} />
        </Suspense>
      )}
      </main>
    </div>
  )
}
