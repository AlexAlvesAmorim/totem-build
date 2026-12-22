import type { Produto, Venda } from './types'

export interface VendaPendente {
  id: number
  venda_id: number | null
  produto: string
  valor: number
  data: string
  tentativa: number
  criada_em: string
}

export interface ImpressaoResultado {
  sucesso: boolean
  erro?: string
}

export interface SalvarVendaResultado {
  sucesso: boolean
  id: number
}

// Contrato único da ponte main↔renderer, usado pelo preload e pelo renderer.
export interface ElectronAPI {
  salvarVenda: (dados: { produto: string; valor: number; data: string }) => Promise<SalvarVendaResultado>
  listarVendas: () => Promise<Venda[]>
  imprimirComprovante: (dados: {
    produto: string
    valor: number
    data: string
  }) => Promise<ImpressaoResultado>
  obterConfig: (chave: string) => Promise<string | null>
  salvarConfig: (config: Record<string, unknown>) => Promise<{ sucesso: boolean }>
  isDev: () => boolean
  marcarVendaSincronizada: (id: number) => Promise<{ sucesso: boolean }>
  listarVendasPendentes: () => Promise<Venda[]>
  inserirVendaPendente: (dados: {
    produto: string
    valor: number
    data: string
  }) => Promise<SalvarVendaResultado>
  listarFilaOffline: () => Promise<VendaPendente[]>
  removerFilaOffline: (id: number) => Promise<{ sucesso: boolean }>
  incrementarTentativa: (id: number) => Promise<{ sucesso: boolean }>
  listarProdutos: () => Promise<Produto[]>
  listarProdutosTodos: () => Promise<Produto[]>
  salvarProduto: (produto: Omit<Produto, 'ativo'> & { ativo: boolean }) => Promise<{ sucesso: boolean }>
  excluirProduto: (id: string) => Promise<{ sucesso: boolean }>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
