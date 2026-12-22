import type { ElectronAPI } from '@shared/electron-api'

// Serviço de comunicação com o processo principal (Electron) via IPC.
// Todas as chamadas passam pelo preload (contextBridge) por segurança.

function electronAPI(): ElectronAPI {
  const api = (window as Partial<Window>).electronAPI
  if (!api) throw new Error('Electron API não disponível')
  return api
}

export const api = {
  // Banco de dados
  salvarVenda: (dados: { produto: string; valor: number; data: string }) =>
    electronAPI().salvarVenda(dados),

  listarVendas: () => electronAPI().listarVendas(),

  // Impressão — devolve sucesso/erro reais vindos do processo principal
  imprimirComprovante: (dados: { produto: string; valor: number; data: string }) =>
    electronAPI().imprimirComprovante(dados),

  // Configurações
  obterConfig: (chave: string) => electronAPI().obterConfig(chave),

  salvarConfig: (config: Record<string, unknown>) => electronAPI().salvarConfig(config),

  isDev: async (): Promise<boolean> => {
    const api = (window as Partial<Window>).electronAPI
    if (!api) return false
    return api.isDev()
  },

  // Sincronização offline
  marcarVendaSincronizada: (id: number) => electronAPI().marcarVendaSincronizada(id),
  listarVendasPendentes: () => electronAPI().listarVendasPendentes(),
  inserirVendaPendente: (dados: { produto: string; valor: number; data: string }) =>
    electronAPI().inserirVendaPendente(dados),
  listarFilaOffline: () => electronAPI().listarFilaOffline(),
  removerFilaOffline: (id: number) => electronAPI().removerFilaOffline(id),
  incrementarTentativa: (id: number) => electronAPI().incrementarTentativa(id),

  // Status de conexão (verificado no renderer via navigator.onLine)
  estaOnline: (): boolean => {
    return typeof navigator !== 'undefined' && navigator.onLine
  },

  // Produtos (catálogo dinâmico)
  listarProdutos: () => electronAPI().listarProdutos(),
  listarProdutosTodos: () => electronAPI().listarProdutosTodos(),
  salvarProduto: (produto: Parameters<ElectronAPI['salvarProduto']>[0]) =>
    electronAPI().salvarProduto(produto),
  excluirProduto: (id: string) => electronAPI().excluirProduto(id),
}
