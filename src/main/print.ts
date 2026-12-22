import { BrowserWindow, ipcMain } from 'electron'

interface ComprovanteDados {
  produto: string
  valor: number
  data: string
}

export interface ImpressaoResultado {
  sucesso: boolean
  erro?: string
}

function escaparHtml(texto: string): string {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function montarHtmlComprovante(dados: ComprovanteDados): string {
  const valorFormatado = Number.isFinite(dados.valor) ? dados.valor.toFixed(2) : '0.00'
  const dataFormatada = new Date(dados.data).toLocaleString('pt-BR')
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>Comprovante</title>
<style>
  body { font-family: monospace; width: 72mm; margin: 0 auto; padding: 6mm; color: #000; }
  h1 { font-size: 16px; text-align: center; margin: 0 0 4mm; }
  .linha { display: flex; justify-content: space-between; font-size: 13px; margin: 2mm 0; }
  .total { font-size: 16px; font-weight: bold; border-top: 1px dashed #000; padding-top: 3mm; }
  .rodape { text-align: center; font-size: 11px; margin-top: 6mm; }
</style></head><body>
  <h1>TOTEM BUILD</h1>
  <div class="linha"><span>Produto:</span><span>${escaparHtml(String(dados.produto ?? ''))}</span></div>
  <div class="linha"><span>Data:</span><span>${escaparHtml(dataFormatada)}</span></div>
  <div class="linha total"><span>VALOR:</span><span>R$ ${valorFormatado}</span></div>
  <p class="rodape">Obrigado pela compra!</p>
</body></html>`
}

// Impressão via spooler do sistema (webContents.print) na impressora padrão.
// Para impressora térmica ESC/POS direta é preciso o modelo do equipamento (decisão pendente).
export function registerPrintHandler(ipcMainInstance: typeof ipcMain): void {
  ipcMainInstance.handle('imprimir:comprovante', async (_event, dados: ComprovanteDados) => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true },
    })
    try {
      await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(montarHtmlComprovante(dados))}`)
      const resultado: ImpressaoResultado = await new Promise((resolve) => {
        win.webContents.print({ silent: true, printBackground: false }, (success, reason) => {
          resolve(success ? { sucesso: true } : { sucesso: false, erro: reason || 'Falha ao imprimir' })
        })
      })
      return resultado
    } catch (erro) {
      return {
        sucesso: false,
        erro: erro instanceof Error ? erro.message : 'Falha ao imprimir',
      } satisfies ImpressaoResultado
    } finally {
      if (!win.isDestroyed()) win.close()
    }
  })
}
