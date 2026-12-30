import Database from 'better-sqlite3'
import type { Database as BetterSqlite3Database } from 'better-sqlite3'
import path from 'node:path'
import { app, BrowserWindow } from 'electron'
import { CATALOGO_PRODUTOS, MODOS, VERSAO_CATALOGO } from '../shared/catalogo'
import type { ModoTotem } from '../shared/types'

let db: BetterSqlite3Database | null = null

export function getDb(): BetterSqlite3Database {
  if (!db) throw new Error('Banco de dados não inicializado. initDatabase() deve ser chamado em app.whenReady().')
  return db
}

// Inicialização adiada para dentro de app.whenReady(): app.getPath('userData')
// só é confiável após o app estar pronto.
export function initDatabase(): BetterSqlite3Database {
  if (db) return db

  const dbPath = path.join(app.getPath('userData'), 'totem.db')
  db = new Database(dbPath)

  // Tabela de vendas
  db.exec(`
    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto TEXT NOT NULL,
      valor REAL NOT NULL,
      data TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      impresso INTEGER NOT NULL DEFAULT 0,
      sincronizado INTEGER NOT NULL DEFAULT 0
    )
  `)

  // Tabela de vendas pendentes de sincronização (offline-first)
  db.exec(`
    CREATE TABLE IF NOT EXISTS vendas_pendentes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venda_id INTEGER,
      produto TEXT NOT NULL,
      valor REAL NOT NULL,
      data TEXT NOT NULL,
      tentativa INTEGER NOT NULL DEFAULT 0,
      criada_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Migrações: bancos criados por versões anteriores podem não ter colunas novas
  const garantirColuna = (tabela: string, coluna: string, definicao: string) => {
    const colunas = db!.prepare(`PRAGMA table_info(${tabela})`).all() as Array<{ name: string }>
    if (!colunas.some((c) => c.name === coluna)) {
      db!.exec(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${definicao}`)
    }
  }
  garantirColuna('vendas', 'impresso', 'INTEGER NOT NULL DEFAULT 0')
  garantirColuna('vendas', 'sincronizado', 'INTEGER NOT NULL DEFAULT 0')
  garantirColuna('vendas_pendentes', 'venda_id', 'INTEGER')
  garantirColuna('vendas_pendentes', 'tentativa', 'INTEGER NOT NULL DEFAULT 0')
  garantirColuna('vendas_pendentes', 'criada_em', "TEXT NOT NULL DEFAULT ''")
  // (migrações de `produtos` rodam depois do CREATE TABLE, mais abaixo)

  // Tabela de configurações do totem
  db.exec(`
    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    )
  `)

  // Tabela de produtos (catálogo dinâmico)
  db.exec(`
    CREATE TABLE IF NOT EXISTS produtos (
      id TEXT PRIMARY KEY,
      nome TEXT NOT NULL,
      descricao TEXT NOT NULL DEFAULT '',
      tag TEXT NOT NULL DEFAULT '',
      preco REAL NOT NULL,
      categoria TEXT NOT NULL,
      cor TEXT NOT NULL,
      modo TEXT NOT NULL DEFAULT 'pizzaria',
      imagem TEXT NOT NULL DEFAULT '',
      ativo INTEGER NOT NULL DEFAULT 1,
      ordem INTEGER NOT NULL DEFAULT 0
    )
  `)

  // Migrações da tabela de produtos (bancos antigos: ingresso/cinema)
  garantirColuna('produtos', 'preco', 'REAL NOT NULL DEFAULT 0')
  garantirColuna('produtos', 'categoria', "TEXT NOT NULL DEFAULT ''")
  garantirColuna('produtos', 'cor', "TEXT NOT NULL DEFAULT '#2563eb'")
  garantirColuna('produtos', 'modo', "TEXT NOT NULL DEFAULT 'pizzaria'")
  garantirColuna('produtos', 'imagem', "TEXT NOT NULL DEFAULT ''")
  garantirColuna('produtos', 'ativo', 'INTEGER NOT NULL DEFAULT 1')
  garantirColuna('produtos', 'ordem', 'INTEGER NOT NULL DEFAULT 0')
  garantirColuna('produtos', 'descricao', "TEXT NOT NULL DEFAULT ''")
  garantirColuna('produtos', 'tag', "TEXT NOT NULL DEFAULT ''")

  // Catálogo fast-food versionado: a cada versão, substitui os produtos pelos
  // padrões (15 por modo) em transação — vendas históricas não são afetadas
  // (guardam o nome do produto em texto, sem chave estrangeira).
  const conn = db
  const versaoCatalogo = (
    conn.prepare('SELECT valor FROM configuracoes WHERE chave = ?').get('catalogo_versao') as
      | { valor: string }
      | undefined
  )?.valor
  if (versaoCatalogo !== String(VERSAO_CATALOGO)) {
    const substituirCatalogo = conn.transaction(() => {
      conn.prepare('DELETE FROM produtos').run()
      const inserirProduto = conn.prepare(
        'INSERT INTO produtos (id, nome, descricao, tag, preco, categoria, cor, modo, imagem, ativo, ordem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)'
      )
      for (const p of CATALOGO_PRODUTOS) {
        inserirProduto.run(p.id, p.nome, p.descricao, p.tag ?? '', p.preco, p.categoria, p.cor, p.modo, p.imagem, p.ordem)
      }
      conn
        .prepare('INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)')
        .run('catalogo_versao', String(VERSAO_CATALOGO))
    })
    substituirCatalogo()
  }

  // Backfill de descrições: preenche só produtos do catálogo ainda sem texto.
  // Não bumpa a versão do catálogo (isso apagaria produtos/preços editados no
  // painel Admin); descrições já preenchidas pelo operador são preservadas.
  const preencherDescricao = conn.prepare(
    "UPDATE produtos SET descricao = ? WHERE id = ? AND (descricao = '' OR descricao IS NULL)"
  )
  for (const p of CATALOGO_PRODUTOS) {
    preencherDescricao.run(p.descricao, p.id)
  }

  return db
}

// Handlers expostos via IPC para o renderer (React)
// getMainWindow é uma função para nunca capturar uma janela ainda não criada.
export function registerDatabaseHandlers(
  ipcMain: typeof import('electron').ipcMain,
  getMainWindow: () => BrowserWindow | null
) {
  // Salvar venda (funciona offline - grava localmente)
  ipcMain.handle('db:salvar-venda', (_event, dados) => {
    const { produto, valor, data } = dados as {
      produto: string
      valor: number
      data: string
    }
    if (!produto || !Number.isFinite(valor) || valor < 0 || !data) {
      throw new Error('Dados de venda inválidos')
    }

    const conn = getDb()
    const salvar = conn.transaction(() => {
      const result = conn
        .prepare('INSERT INTO vendas (produto, valor, data, sincronizado) VALUES (?, ?, ?, 0)')
        .run(produto, valor, data)

      // Enfileira para sincronização futura, vinculada à venda criada
      conn
        .prepare('INSERT INTO vendas_pendentes (venda_id, produto, valor, data) VALUES (?, ?, ?, ?)')
        .run(result.lastInsertRowid, produto, valor, data)

      return result.lastInsertRowid
    })
    const id = salvar()

    // Notifica o renderer (opcional, para atualizar lista em tempo real)
    try {
      getMainWindow()?.webContents.send('venda:registrada', { id: id as number, produto, valor })
    } catch {
      // janela ainda não pronta não deve invalidar a venda já gravada
    }

    return { sucesso: true, id }
  })

  // Listar vendas
  ipcMain.handle('db:listar-vendas', () => {
    return getDb().prepare('SELECT * FROM vendas ORDER BY data DESC').all()
  })

  // Obter configuração
  ipcMain.handle('config:obter', (_event, chave: unknown) => {
    if (typeof chave !== 'string' || !chave) return null
    const row = getDb()
      .prepare('SELECT valor FROM configuracoes WHERE chave = ?')
      .get(chave) as { valor: string } | undefined
    return row ? row.valor : null
  })

  // Salvar configuração
  ipcMain.handle('config:salvar', (_event, config) => {
    if (!config || typeof config !== 'object') throw new Error('Configuração inválida')
    const entries = Object.entries(config as Record<string, unknown>)
    const conn = getDb()
    const transaction = conn.transaction(() => {
      for (const [chave, valor] of entries) {
        conn
          .prepare('INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)')
          .run(chave, String(valor))
      }
    })
    transaction()
    return { sucesso: true }
  })

  // Marcar venda como sincronizada
  ipcMain.handle('venda:marcar-sincronizada', (_event, id: number) => {
    getDb().prepare('UPDATE vendas SET sincronizado = 1 WHERE id = ?').run(id)
    return { sucesso: true }
  })

  // Listar vendas não sincronizadas
  ipcMain.handle('venda:listar-pendentes', () => {
    return getDb().prepare('SELECT * FROM vendas WHERE sincronizado = 0 ORDER BY data ASC').all()
  })

  // Inserir venda pendente (fila offline)
  ipcMain.handle('venda:inserir-pendente', (_event, dados) => {
    const { produto, valor, data } = dados as { produto: string; valor: number; data: string }
    const result = getDb()
      .prepare('INSERT INTO vendas_pendentes (produto, valor, data) VALUES (?, ?, ?)')
      .run(produto, valor, data)
    return { sucesso: true, id: result.lastInsertRowid }
  })

  // Listar pendentes da fila offline
  ipcMain.handle('venda:listar-fila-offline', () => {
    return getDb().prepare('SELECT * FROM vendas_pendentes ORDER BY criada_em ASC').all()
  })

  // Remover da fila após sincronizar
  ipcMain.handle('venda:remover-fila-offline', (_event, id: number) => {
    getDb().prepare('DELETE FROM vendas_pendentes WHERE id = ?').run(id)
    return { sucesso: true }
  })

  // Incrementar tentativa de sincronização
  ipcMain.handle('venda:incrementar-tentativa', (_event, id: number) => {
    getDb().prepare('UPDATE vendas_pendentes SET tentativa = tentativa + 1 WHERE id = ?').run(id)
    return { sucesso: true }
  })

  // Listar produtos ativos
  ipcMain.handle('produto:listar', () => {
    return getDb().prepare('SELECT * FROM produtos WHERE ativo = 1 ORDER BY ordem ASC, nome ASC').all()
  })

  // Listar todos os produtos (admin)
  ipcMain.handle('produto:listar-todos', () => {
    return getDb().prepare('SELECT * FROM produtos ORDER BY ordem ASC, nome ASC').all()
  })

  // Salvar/atualizar produto
  ipcMain.handle('produto:salvar', (_event, produto) => {
    const { id, nome, descricao, tag, preco, categoria, cor, modo, imagem, ativo, ordem } = produto as {
      id: string
      nome: string
      descricao?: string
      tag?: string
      preco: number
      categoria: string
      cor: string
      modo: ModoTotem
      imagem?: string
      ativo: boolean
      ordem: number
    }
    if (!id || !nome?.trim() || !Number.isFinite(preco) || preco < 0 || !categoria?.trim()) {
      throw new Error('Dados do produto inválidos')
    }
    if (!MODOS.some((m) => m.id === modo)) {
      throw new Error('Modo inválido (use pizzaria, burgueria ou pastelaria)')
    }
    const corFinal = cor?.trim() || '#2563eb'
    const imagemFinal = typeof imagem === 'string' ? imagem.trim() : ''
    const descricaoFinal = typeof descricao === 'string' ? descricao.trim() : ''
    const tagFinal = typeof tag === 'string' ? tag.trim().slice(0, 24) : ''
    const conn = getDb()
    const existente = conn.prepare('SELECT id FROM produtos WHERE id = ?').get(id)
    if (existente) {
      conn
        .prepare(
          'UPDATE produtos SET nome = ?, descricao = ?, tag = ?, preco = ?, categoria = ?, cor = ?, modo = ?, imagem = ?, ativo = ?, ordem = ? WHERE id = ?'
        )
        .run(nome, descricaoFinal, tagFinal, preco, categoria, corFinal, modo, imagemFinal, ativo ? 1 : 0, ordem, id)
    } else {
      conn
        .prepare(
          'INSERT INTO produtos (id, nome, descricao, tag, preco, categoria, cor, modo, imagem, ativo, ordem) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .run(id, nome, descricaoFinal, tagFinal, preco, categoria, corFinal, modo, imagemFinal, ativo ? 1 : 0, ordem)
    }
    return { sucesso: true }
  })

  // Excluir produto
  ipcMain.handle('produto:excluir', (_event, id: string) => {
    getDb().prepare('DELETE FROM produtos WHERE id = ?').run(id)
    return { sucesso: true }
  })
}
