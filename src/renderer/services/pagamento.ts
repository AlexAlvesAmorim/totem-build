import { api } from './api'

interface QrCodePix {
  qrCode: string
  qrCodeUrl: string
  pixCopiaECola: string
  valor: number
  expiraEm: string
  idTransacao: string
}

interface PagamentoPixResult {
  sucesso: boolean
  qrCode?: QrCodePix
  erro?: string
}

interface ConfirmacaoPix {
  aprovado: boolean
  transacaoId: string
  valor: number
}

function apiUrl(): string {
  return import.meta.env.VITE_API_URL || 'http://localhost:3001'
}

async function estaEmModoTeste(): Promise<boolean> {
  const modoTeste = await api.obterConfig('modo_teste')
  return modoTeste === 'true'
}

/**
 * Serviço de pagamento Pix.
 *
 * Em modo de produção, esta camada chama um backend intermediário que se
 * comunica com o PSP (Mercado Pago, QRLinx, Pixmaq, etc.). A chave de API
 * nunca fica exposta no totem.
 *
 * No modo teste/local, gera um QR Code Pix simulado para demonstração e
 * confirmação automática após o timer.
 */
export const pagamento = {
  /**
   * Gera uma cobrança Pix para o valor informado.
   */
  async gerarCobrancaPix(produto: string, valor: number): Promise<PagamentoPixResult> {
    try {
      if (!(window as Partial<Window>).electronAPI) {
        throw new Error('Electron API não disponível')
      }

      if (await estaEmModoTeste()) {
        // Modo teste: gera QR Code simulado localmente
        const idTransacao = `TESTE_${Date.now()}`
        const expiraEm = new Date(Date.now() + 15 * 60 * 1000).toISOString() // 15 min
        const copiaECola = `00020126580014BR.GOV.BCB.PIX0136${idTransacao}520400005303986540${valor.toFixed(
          2
        )}5802BR5925TESTE TOTEM6009SAO PAULO62270515${idTransacao}6304`

        const qrCode: QrCodePix = {
          qrCode: copiaECola,
          qrCodeUrl: `https://api.totem.build/pix/qr/${idTransacao}`,
          pixCopiaECola: copiaECola,
          valor,
          expiraEm,
          idTransacao,
        }

        return { sucesso: true, qrCode }
      }

      // Produção: chama backend intermediário (integração com PSP pendente de definição)
      const resposta = await fetch(`${apiUrl()}/pix/cobranca`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ produto, valor }),
      })

      if (!resposta.ok) {
        throw new Error(`Erro ao gerar cobrança: ${resposta.status}`)
      }

      const dados = (await resposta.json()) as QrCodePix
      return { sucesso: true, qrCode: dados }
    } catch (erro) {
      return {
        sucesso: false,
        erro: erro instanceof Error ? erro.message : 'Erro desconhecido',
      }
    }
  },

  /**
   * Confirma se um pagamento Pix foi aprovado.
   * No modo teste, simula aprovação após 10 segundos.
   */
  async confirmarPagamentoPix(transacaoId: string): Promise<ConfirmacaoPix> {
    if (await estaEmModoTeste()) {
      // Simula confirmação automática no modo teste
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            aprovado: true,
            transacaoId,
            valor: 0,
          })
        }, 10000)
      })
    }

    // Produção: consulta o backend intermediário
    const resposta = await fetch(`${apiUrl()}/pix/status/${transacaoId}`)

    if (!resposta.ok) {
      throw new Error(`Erro ao consultar pagamento: ${resposta.status}`)
    }

    return (await resposta.json()) as ConfirmacaoPix
  },

  /**
   * Cancela uma cobrança Pix pendente.
   */
  async cancelarCobrancaPix(): Promise<boolean> {
    try {
      if (await estaEmModoTeste()) {
        return true
      }

      const resposta = await fetch(`${apiUrl()}/pix/cancelar/pendente`, {
        method: 'POST',
      })
      return resposta.ok
    } catch {
      return false
    }
  },

  /**
   * Registra uma venda concluída no banco local.
   * Única fonte de gravação da venda — a tela Sucesso não salva novamente.
   */
  async registrarVendaLocal(produto: string, valor: number): Promise<boolean> {
    try {
      await api.salvarVenda({
        produto,
        valor,
        data: new Date().toISOString(),
      })
      return true
    } catch {
      return false
    }
  },
}

export type { QrCodePix, PagamentoPixResult, ConfirmacaoPix }
