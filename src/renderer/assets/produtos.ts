// Imagens locais dos produtos (SVG gerados por scripts/gerar-imagens.mjs).
// Ficam no bundle do app: funcionam offline e não dependem de rede/CDN.
const arquivos = import.meta.glob('./produtos/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

/** Resolve o nome do arquivo (ex.: 'pizza-pepperoni.svg') para a URL do bundle. */
export function imagemProduto(imagem?: string | null): string | undefined {
  if (!imagem) return undefined
  const nome = imagem.split('/').pop()
  if (!nome) return undefined
  return arquivos[`./produtos/${nome}`]
}
