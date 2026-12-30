import type { ModoTotem } from './types'

// Catálogo fast-food do totem: 15 itens por modo (pizzaria, burgueria e pastelaria),
// todos com a aba "Doces & Açaí" — incluindo os tamanhos de açaí 300ml, 500ml e 700ml.
// Cada `imagem` é um SVG local gerado por scripts/gerar-imagens.mjs a partir do id
// (manter os dois em sincronia: o script lê a lista ITENS com os mesmos ids).

export const CATEGORIA_DOCES = 'Doces & Açaí'

export interface ModoInfo {
  id: ModoTotem
  rotulo: string
  descricao: string
  cor: string
  imagem: string // imagem de destaque do modo (arquivo em assets/produtos)
}

export const MODOS: ModoInfo[] = [
  {
    id: 'pizzaria',
    rotulo: 'Pizzaria',
    descricao: 'Pizzas artesanais no forno, do clássico ao especial da casa.',
    cor: '#dc2626',
    imagem: 'pizzaria-pepperoni.svg',
  },
  {
    id: 'burgueria',
    rotulo: 'Burgueria',
    descricao: 'Smash, duplos e crocantes — montados na hora, do seu jeito.',
    cor: '#ea580c',
    imagem: 'burgueria-bacon-burger.svg',
  },
  {
    id: 'pastelaria',
    rotulo: 'Pastelaria',
    descricao: 'Pastéis crocantes fritos na hora, salgados e doces.',
    cor: '#d97706',
    imagem: 'pastelaria-queijo.svg',
  },
]

export function infoModo(modo: ModoTotem): ModoInfo {
  return MODOS.find((m) => m.id === modo) ?? MODOS[0]
}

export interface ProdutoCatalogo {
  id: string
  nome: string
  descricao: string
  tag?: string // selo no cardápio; catálogo padrão não usa ('' via ?? no INSERT)
  preco: number
  categoria: string
  cor: string
  modo: ModoTotem
  imagem: string
  ordem: number
}

// Bump de versão = catálogo substituído no SQLite (src/main/database.ts)
export const VERSAO_CATALOGO = 2

const acai = (modo: ModoTotem, ordemBase: number): ProdutoCatalogo[] => [
  { id: `${modo}-acai-300`, nome: 'Açaí 300ml', descricao: 'Açaí cremoso, tigela de 300ml', preco: 12, categoria: CATEGORIA_DOCES, cor: '#7c3aed', modo, imagem: `${modo}-acai-300.svg`, ordem: ordemBase },
  { id: `${modo}-acai-500`, nome: 'Açaí 500ml', descricao: 'Açaí cremoso, tigela de 500ml', preco: 16, categoria: CATEGORIA_DOCES, cor: '#6d28d9', modo, imagem: `${modo}-acai-500.svg`, ordem: ordemBase + 1 },
  { id: `${modo}-acai-700`, nome: 'Açaí 700ml', descricao: 'Açaí cremoso, tigela de 700ml', preco: 20, categoria: CATEGORIA_DOCES, cor: '#5b21b6', modo, imagem: `${modo}-acai-700.svg`, ordem: ordemBase + 2 },
]

export const CATALOGO_PRODUTOS: ProdutoCatalogo[] = [
  // ── Pizzaria (15) ──────────────────────────────────────────────────────────
  { id: 'pizzaria-margherita', nome: 'Pizza Margherita', descricao: 'Molho de tomate, muçarela fresca e manjericão', preco: 39.9, categoria: 'Pizzas Salgadas', cor: '#c2410c', modo: 'pizzaria', imagem: 'pizzaria-margherita.svg', ordem: 1 },
  { id: 'pizzaria-pepperoni', nome: 'Pizza Pepperoni', descricao: 'Muçarela, pepperoni e toque de orégano', preco: 44.9, categoria: 'Pizzas Salgadas', cor: '#b91c1c', modo: 'pizzaria', imagem: 'pizzaria-pepperoni.svg', ordem: 2 },
  { id: 'pizzaria-calabresa', nome: 'Pizza Calabresa', descricao: 'Calabresa fatiada, cebola e muçarela', preco: 42.9, categoria: 'Pizzas Salgadas', cor: '#9a3412', modo: 'pizzaria', imagem: 'pizzaria-calabresa.svg', ordem: 3 },
  { id: 'pizzaria-frango-catupiry', nome: 'Frango com Catupiry', descricao: 'Frango desfiado com Catupiry Original', preco: 43.9, categoria: 'Pizzas Salgadas', cor: '#d97706', modo: 'pizzaria', imagem: 'pizzaria-frango-catupiry.svg', ordem: 4 },
  { id: 'pizzaria-quatro-queijos', nome: 'Quatro Queijos', descricao: 'Muçarela, gorgonzola, parmesão e provolone', preco: 46.9, categoria: 'Pizzas Salgadas', cor: '#eab308', modo: 'pizzaria', imagem: 'pizzaria-quatro-queijos.svg', ordem: 5 },
  { id: 'pizzaria-portuguesa', nome: 'Pizza Portuguesa', descricao: 'Presunto, ovo, cebola, ervilha e muçarela', preco: 45.9, categoria: 'Pizzas Salgadas', cor: '#15803d', modo: 'pizzaria', imagem: 'pizzaria-portuguesa.svg', ordem: 6 },
  { id: 'pizzaria-bacon-cheddar', nome: 'Bacon com Cheddar', descricao: 'Bacon crocante, cheddar cremoso e muçarela', preco: 47.9, categoria: 'Pizzas Salgadas', cor: '#7c2d12', modo: 'pizzaria', imagem: 'pizzaria-bacon-cheddar.svg', ordem: 7 },
  { id: 'pizzaria-batata-frita', nome: 'Batata Frita', descricao: 'Batata palito dourada e crocante com sal', preco: 14, categoria: 'Acompanhamentos', cor: '#f59e0b', modo: 'pizzaria', imagem: 'pizzaria-batata-frita.svg', ordem: 8 },
  { id: 'pizzaria-pao-de-alho', nome: 'Pão de Alho (4un)', descricao: 'Pão de alho assado com manteiga temperada', preco: 12, categoria: 'Acompanhamentos', cor: '#a16207', modo: 'pizzaria', imagem: 'pizzaria-pao-de-alho.svg', ordem: 9 },
  { id: 'pizzaria-refrigerante-lata', nome: 'Refrigerante Lata', descricao: 'Refrigerante gelado, lata de 350ml', preco: 6, categoria: 'Bebidas', cor: '#dc2626', modo: 'pizzaria', imagem: 'pizzaria-refrigerante-lata.svg', ordem: 10 },
  { id: 'pizzaria-suco-natural', nome: 'Suco Natural', descricao: 'Suco natural de fruta da estação, 300ml', preco: 9, categoria: 'Bebidas', cor: '#ea580c', modo: 'pizzaria', imagem: 'pizzaria-suco-natural.svg', ordem: 11 },
  { id: 'pizzaria-milkshake', nome: 'Milkshake', descricao: 'Cremoso, 400ml — morango, chocolate ou baunilha', preco: 14, categoria: 'Bebidas', cor: '#db2777', modo: 'pizzaria', imagem: 'pizzaria-milkshake.svg', ordem: 12 },
  ...acai('pizzaria', 13),

  // ── Burgueria (15) ─────────────────────────────────────────────────────────
  { id: 'burgueria-smash', nome: 'Smash Clássico', descricao: 'Blend smash, queijo prato, alface, tomate e molho da casa', preco: 22.9, categoria: 'Burgers', cor: '#d97706', modo: 'burgueria', imagem: 'burgueria-smash.svg', ordem: 16 },
  { id: 'burgueria-cheeseburger', nome: 'Cheeseburger', descricao: 'Blend da casa, cheddar, alface e tomate', preco: 25.9, categoria: 'Burgers', cor: '#dc2626', modo: 'burgueria', imagem: 'burgueria-cheeseburger.svg', ordem: 17 },
  { id: 'burgueria-bacon-burger', nome: 'Bacon Burger', descricao: 'Blend da casa, cheddar, bacon crocante e maionese defumada', preco: 28.9, categoria: 'Burgers', cor: '#991b1b', modo: 'burgueria', imagem: 'burgueria-bacon-burger.svg', ordem: 18 },
  { id: 'burgueria-duplo', nome: 'Duplo Burger', descricao: 'Dois blends, queijo em dobro e picles', preco: 32.9, categoria: 'Burgers', cor: '#7c2d12', modo: 'burgueria', imagem: 'burgueria-duplo.svg', ordem: 19 },
  { id: 'burgueria-frango', nome: 'Frango Crocante', descricao: 'Frango empanado crocante e maionese temperada', preco: 26.9, categoria: 'Burgers', cor: '#f59e0b', modo: 'burgueria', imagem: 'burgueria-frango.svg', ordem: 20 },
  { id: 'burgueria-veggie', nome: 'Veggie Burger', descricao: 'Blend vegetal, alface, tomate e maionese vegana', preco: 24.9, categoria: 'Burgers', cor: '#16a34a', modo: 'burgueria', imagem: 'burgueria-veggie.svg', ordem: 21 },
  { id: 'burgueria-da-casa', nome: 'Burger da Casa', descricao: 'Receita do chef: blend, queijo, bacon e molho secreto', preco: 29.9, categoria: 'Burgers', cor: '#b45309', modo: 'burgueria', imagem: 'burgueria-da-casa.svg', ordem: 22 },
  { id: 'burgueria-batata-frita', nome: 'Batata Frita', descricao: 'Batata palito dourada e crocante com sal', preco: 14, categoria: 'Acompanhamentos', cor: '#f59e0b', modo: 'burgueria', imagem: 'burgueria-batata-frita.svg', ordem: 23 },
  { id: 'burgueria-onion-rings', nome: 'Onion Rings', descricao: 'Anéis de cebola empanados e crocantes', preco: 16, categoria: 'Acompanhamentos', cor: '#d97706', modo: 'burgueria', imagem: 'burgueria-onion-rings.svg', ordem: 24 },
  { id: 'burgueria-nuggets', nome: 'Nuggets (8un)', descricao: 'Nuggets de frango crocantes, 8 unidades', preco: 18, categoria: 'Acompanhamentos', cor: '#b45309', modo: 'burgueria', imagem: 'burgueria-nuggets.svg', ordem: 25 },
  { id: 'burgueria-refrigerante-lata', nome: 'Refrigerante Lata', descricao: 'Refrigerante gelado, lata de 350ml', preco: 6, categoria: 'Bebidas', cor: '#dc2626', modo: 'burgueria', imagem: 'burgueria-refrigerante-lata.svg', ordem: 26 },
  { id: 'burgueria-milkshake', nome: 'Milkshake', descricao: 'Cremoso, 400ml — morango, chocolate ou baunilha', preco: 14, categoria: 'Bebidas', cor: '#db2777', modo: 'burgueria', imagem: 'burgueria-milkshake.svg', ordem: 27 },
  ...acai('burgueria', 28),

  // ── Pastelaria (15) ────────────────────────────────────────────────────────
  { id: 'pastelaria-queijo', nome: 'Pastel de Queijo', descricao: 'Muçarela derretida em massa crocante, frito na hora', preco: 12, categoria: 'Pastéis Salgados', cor: '#d97706', modo: 'pastelaria', imagem: 'pastelaria-queijo.svg', ordem: 31 },
  { id: 'pastelaria-carne', nome: 'Pastel de Carne', descricao: 'Carne moída bem temperada, frito na hora', preco: 14, categoria: 'Pastéis Salgados', cor: '#b45309', modo: 'pastelaria', imagem: 'pastelaria-carne.svg', ordem: 32 },
  { id: 'pastelaria-frango-catupiry', nome: 'Pastel Frango c/ Catupiry', descricao: 'Frango desfiado com Catupiry Original', preco: 15, categoria: 'Pastéis Salgados', cor: '#f59e0b', modo: 'pastelaria', imagem: 'pastelaria-frango-catupiry.svg', ordem: 33 },
  { id: 'pastelaria-pizza', nome: 'Pastel Pizza', descricao: 'Muçarela, presunto, tomate e orégano', preco: 15, categoria: 'Pastéis Salgados', cor: '#dc2626', modo: 'pastelaria', imagem: 'pastelaria-pizza.svg', ordem: 34 },
  { id: 'pastelaria-palmito', nome: 'Pastel de Palmito', descricao: 'Palmito macio com muçarela e tempero da casa', preco: 14, categoria: 'Pastéis Salgados', cor: '#65a30d', modo: 'pastelaria', imagem: 'pastelaria-palmito.svg', ordem: 35 },
  { id: 'pastelaria-camarao', nome: 'Pastel de Camarão', descricao: 'Camarão temperado na massa crocante (contém camarão)', preco: 18, categoria: 'Pastéis Salgados', cor: '#ea580c', modo: 'pastelaria', imagem: 'pastelaria-camarao.svg', ordem: 36 },
  { id: 'pastelaria-mini-pasteis', nome: 'Mini Pastéis (6un)', descricao: 'Seis mini pastéis sortidos para compartilhar', preco: 16, categoria: 'Acompanhamentos', cor: '#92400e', modo: 'pastelaria', imagem: 'pastelaria-mini-pasteis.svg', ordem: 37 },
  { id: 'pastelaria-refrigerante-lata', nome: 'Refrigerante Lata', descricao: 'Refrigerante gelado, lata de 350ml', preco: 6, categoria: 'Bebidas', cor: '#dc2626', modo: 'pastelaria', imagem: 'pastelaria-refrigerante-lata.svg', ordem: 38 },
  { id: 'pastelaria-suco-laranja', nome: 'Suco de Laranja', descricao: 'Suco natural de laranja, feito na hora', preco: 9, categoria: 'Bebidas', cor: '#f97316', modo: 'pastelaria', imagem: 'pastelaria-suco-laranja.svg', ordem: 39 },
  { id: 'pastelaria-caldo-de-cana', nome: 'Caldo de Cana', descricao: 'Caldo de cana fresco e gelado, 300ml', preco: 10, categoria: 'Bebidas', cor: '#84cc16', modo: 'pastelaria', imagem: 'pastelaria-caldo-de-cana.svg', ordem: 40 },
  { id: 'pastelaria-chocolate', nome: 'Pastel de Chocolate', descricao: 'Chocolate cremoso derretido na massa crocante', preco: 11, categoria: CATEGORIA_DOCES, cor: '#78350f', modo: 'pastelaria', imagem: 'pastelaria-chocolate.svg', ordem: 41 },
  { id: 'pastelaria-goiabada-queijo', nome: 'Goiabada c/ Queijo', descricao: 'Goiabada com muçarela — o clássico Romeu e Julieta', preco: 12, categoria: CATEGORIA_DOCES, cor: '#db2777', modo: 'pastelaria', imagem: 'pastelaria-goiabada-queijo.svg', ordem: 42 },
  ...acai('pastelaria', 43),
]
