export type PaginaTotem =
  | 'welcome'
  | 'modo'
  | 'menu'
  | 'pagamento'
  | 'sucesso'
  | 'admin'
  | 'vendas'
  | 'produtos'

// Segmento de fast-food do totem (catálogo filtrado por modo)
export type ModoTotem = 'pizzaria' | 'burgueria' | 'pastelaria'

// Espelha a tabela `produtos` do SQLite (src/main/database.ts)
export interface Produto {
  id: string
  nome: string
  descricao: string
  tag: string // selo exibido no cardápio ('' = nenhum, ex.: "Mais pedido")
  preco: number
  categoria: string
  cor: string
  modo: ModoTotem
  imagem: string // arquivo .svg em src/renderer/assets/produtos ('' = arte gerada)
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
