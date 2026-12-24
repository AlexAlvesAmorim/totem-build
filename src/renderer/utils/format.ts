// Formatação pt-BR (Intl): moeda sempre com vírgula decimal — "R$ 44,90".
const moedaBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatarMoeda(valor: number): string {
  return moedaBRL.format(valor)
}
