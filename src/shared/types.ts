export type PaginaTotem =
  | 'welcome'
  | 'idade'
  | 'menu'
  | 'pagamento'
  | 'sucesso'
  | 'admin'
  | 'vendas'
  | 'produtos'

// Espelha a tabela `produtos` do SQLite (src/main/database.ts)
export interface Produto {
  id: string
  nome: string
  preco: number
  categoria: string
  cor: string
  ativo: number
  ordem: number
}

export interface Venda {
  id: number
  produto: string
  valor: number
  data: string
  impresso: number
  sincronizado: number
}

export interface ConfigTotem {
  timeoutInatividade: number // em milissegundos
  impressoraHabilitada: boolean
  modoTeste: boolean
}

export interface VendaComprovante {
  produto: string
  valor: number
  data: string
  id: number
}
