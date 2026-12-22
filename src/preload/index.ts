import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronAPI } from '../shared/electron-api'

// Ponte segura entre o processo principal (Electron) e o renderer (React)
// O renderer só acessa o que é exposto aqui - nunca acessa Node diretamente
const electronAPI: ElectronAPI = {
  // Banco de dados (SQLite)
  salvarVenda: (dados) => ipcRenderer.invoke('db:salvar-venda', dados),
  listarVendas: () => ipcRenderer.invoke('db:listar-vendas'),

  // Impressão (comprovante / ingresso) — invoke para devolver sucesso/erro real
  imprimirComprovante: (dados) => ipcRenderer.invoke('imprimir:comprovante', dados),

  // Configurações — a chave é repassada ao main
  obterConfig: (chave) => ipcRenderer.invoke('config:obter', chave),
  salvarConfig: (config) => ipcRenderer.invoke('config:salvar', config),

  // Sincronização offline
  marcarVendaSincronizada: (id) => ipcRenderer.invoke('venda:marcar-sincronizada', id),
  listarVendasPendentes: () => ipcRenderer.invoke('venda:listar-pendentes'),
  inserirVendaPendente: (dados) => ipcRenderer.invoke('venda:inserir-pendente', dados),
  listarFilaOffline: () => ipcRenderer.invoke('venda:listar-fila-offline'),
  removerFilaOffline: (id) => ipcRenderer.invoke('venda:remover-fila-offline', id),
  incrementarTentativa: (id) => ipcRenderer.invoke('venda:incrementar-tentativa', id),

  // Produtos (catálogo dinâmico)
  listarProdutos: () => ipcRenderer.invoke('produto:listar'),
  listarProdutosTodos: () => ipcRenderer.invoke('produto:listar-todos'),
  salvarProduto: (produto) => ipcRenderer.invoke('produto:salvar', produto),
  excluirProduto: (id) => ipcRenderer.invoke('produto:excluir', id),

  // Utilitário para saber se está em desenvolvimento
  isDev: () => process.env.NODE_ENV === 'development',
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
