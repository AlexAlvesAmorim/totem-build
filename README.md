# Totem Build — autoatendimento fast-food (pizzaria · burgueria · pastelaria)

![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06b6d4?style=flat&logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-31-47848f?style=flat&logo=electron&logoColor=white)
![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-green?style=flat)

Totem de autoatendimento para fast-food em modo quiosque: o cliente escolhe o **modo**
(**pizzaria**, **burgueria** ou **pastelaria**), monta o pedido no cardápio daquele modo,
paga com PIX e retira no balcão. Cada modo tem **15 itens com imagem própria** — e todos
incluem a aba **Doces & Açaí**, com açaí em **300ml, 500ml e 700ml**.

> 🚧 Projeto em desenvolvimento — cardápio completo por modo pronto; pagamento real
> (PIX via PSP) e impressão térmica direta (ESC/POS) estão no roadmap abaixo.

---

## 📖 Sobre

App desktop Electron em tela cheia, sem bordas e sem deixar o usuário sair do fluxo:
atalhos do sistema bloqueados, retorno à tela inicial após 30s de inatividade e
inicialização junto com o Windows. **Offline-first:** pedidos em SQLite local,
sincronizados quando um backend está disponível.

- 🍕 **3 modos de cardápio:** Pizzaria, Burgueria e Pastelaria — seleção em tela própria, antes do menu
- 🖼️ **15 imagens diferentes por modo:** ilustrações SVG locais (offline, sem CDN), uma para cada produto
- 🍨 **Doces & Açaí em todos os modos:** açaí 300ml, 500ml e 700ml (+ pastéis doces na pastelaria)
- 💾 **Offline-first:** pedidos e configurações em SQLite (`better-sqlite3`)
- 🔄 **Fila de sincronização:** sem backend, os pedidos permanecem na fila local
- 🖨️ **Impressão do pedido:** via spooler do sistema, com status real de sucesso/erro

---

## 🔄 Fluxo de telas

```
Welcome → Modo → Cardápio → Pagamento → Sucesso → Welcome
```

| Tela | Descrição |
|---|---|
| **Welcome** | Tela attract de fast-food com vitrine de produtos |
| **Modo** | Escolha entre **Pizzaria**, **Burgueria** e **Pastelaria** (15 itens cada, destaque para Doces & Açaí) |
| **Cardápio** | Itens do modo com abas por categoria, foto/ilustração, nome e preço |
| **Pagamento** | Resumo do pedido estilo recibo + métodos (PIX / Cartão / Dinheiro) |
| **Sucesso** | Confirmação, recibo com código de barras e impressão do pedido |

## 🍔 Modos e cardápios

| Modo | Categorias | Doces & Açaí |
|---|---|---|
| **Pizzaria** | Pizzas Salgadas (7) · Acompanhamentos · Bebidas | Açaí 300ml · 500ml · 700ml |
| **Burgueria** | Burgers (7) · Acompanhamentos · Bebidas | Açaí 300ml · 500ml · 700ml |
| **Pastelaria** | Pastéis Salgados (6) · Acompanhamentos · Bebidas | Pastel de Chocolate · Goiabada c/ Queijo · Açaí 300ml · 500ml · 700ml |

---

## ✨ Recursos principais

| Recurso | Detalhe |
|---|---|
| 👆 **Touch first** | Botões grandes, sem depender de hover — telas projetadas para toque puro |
| ⏱️ **Timeout de inatividade** | 30s sem toque/tecla volta para a tela inicial (timer global no `App.tsx`) |
| 🔐 **Ponte segura IPC** | Renderer nunca acessa o Node: toda comunicação passa pelo `contextBridge` do preload |
| 🧾 **Pedido único** | O pedido é gravado uma única vez (no Pagamento); o Sucesso só confirma e imprime |
| 📶 **Sync honesto** | Só sai da fila o que o backend confirmar (`POST /vendas/sync` → `sincronizadosIds`) |
| 🖼️ **Imagens locais** | 45 SVGs gerados por script (`scripts/gerar-imagens.mjs`), dentro do bundle — funciona sem internet |
| 🛠️ **Admin por modo** | Cadastro de produtos com seleção de modo (pizzaria/burgueria/pastelaria) e imagem, protegido por PIN |

---

## 🛠️ Stack

| Camada | Tecnologia |
|---|---|
| Desktop / Janela | Electron 31 — janela quiosque, atalhos globais, auto-inicialização |
| Interface | React 19 + TypeScript 5.6 |
| Build | Vite 5 (`base: './'` para carregar via `file://` em produção) |
| Estilo | Tailwind CSS 3.4 + `lucide-react` |
| Banco local | SQLite via `better-sqlite3` (arquivo em `userData` do app) |
| Imagens | SVG locais gerados (`scripts/gerar-imagens.mjs`) |
| Atualização | `electron-updater` 6 |
| Instalador | `electron-builder` 25 — Windows NSIS x64 |

### Estrutura

```
totem-build/
├── resources/                  # ícone do app (icon.ico)
├── scripts/
│   ├── dev-electron.mjs        # sobe Vite + Electron em dev com HMR
│   └── gerar-imagens.mjs       # gera os 45 SVG de produtos (determinístico)
├── src/
│   ├── main/                   # processo principal: janela, IPC, banco, impressão
│   ├── preload/                # contextBridge — ponte segura main ↔ renderer
│   ├── renderer/
│   │   ├── pages/              # Welcome, Modo, Menu, Pagamento, Sucesso, Admin, Vendas, Produtos
│   │   ├── assets/produtos/    # 45 imagens SVG do catálogo (15 por modo)
│   │   ├── components/         # primitivos visuais (ProductArt, Stepper, PseudoQRCode, Barcode)
│   │   └── services/           # chamadas IPC e regras de pagamento
│   └── shared/                 # tipos, contrato ElectronAPI, temas e catálogo (MODOS + produtos)
├── electron-builder.json
├── vite.config.ts
└── tailwind.config.js
```

---

## 🚀 Rodando local

**Requisitos:** Node.js 20+ e npm.

```bash
npm install              # instalar dependências
cp .env.example .env     # (opcional) ajustar variáveis de ambiente
node scripts/gerar-imagens.mjs   # (re)gerar as imagens dos produtos, se alterar o catálogo

npm run electron:dev     # dev completo: compila main/preload, sobe Vite e abre o Electron (HMR)
npm run dev              # dev só do renderer (vite na porta 5173)
npm run typecheck        # checagem de tipos TypeScript (tsc -b)
npm run build            # produção: typecheck + build Vite + instalador (release/)
npm run electron:build   # só o instalador Windows (.exe NSIS x64)
```

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `VITE_DEV_SERVER_URL` | URL do Vite em desenvolvimento (`http://localhost:5173`) |
| `VITE_API_URL` | Backend intermediário do PIX/sincronização. Sem ele, PIX em produção e sync ficam indisponíveis e os pedidos permanecem na fila local |
| `TOTEM_TIMEOUT_INATIVIDADE` | Tempo de inatividade antes de voltar à tela inicial (ms) |
| `TOTEM_MODO_TESTE` | Modo de teste de pagamento (QR decorativo, sem PSP real) |

---

## 🗺️ Roadmap

- [ ] Escolher o PSP de PIX e subir o backend intermediário (`VITE_API_URL`) para sair do modo teste
- [ ] Definir o modelo da impressora térmica e implementar impressão direta ESC/POS
- [ ] Testar `electron:dev` e a impressão em hardware real (totem + térmica USB)
- [ ] Trocar as ilustrações SVG por fotos reais dos produtos (campo `imagem`)
- [ ] Leitor de código de barras / cartão via HID/USB
- [ ] Testes automatizados (Vitest) nas telas críticas
- [ ] CI com GitHub Actions (typecheck + build a cada push)
- [ ] Code signing do executável e auto-update real

---

## 📚 Documentação interna

- [GUIA_PASSO_A_PASSO.md](GUIA_PASSO_A_PASSO.md) — passo a passo didático do projeto (contexto de criação)
- [MEMORY_TOTEM.md](MEMORY_TOTEM.md) — contexto persistente, decisões e histórico (inclui a virada para fast-food em 2026-12-23)

## 📄 Licença

MIT — veja [LICENSE](LICENSE).

---

Feito com ♥ e café por **Alex Alves Amorim** — [GitHub](https://github.com/AlexAlvesAmorim) · [LinkedIn](https://linkedin.com/in/alex-a-amorim)
