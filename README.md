# Totem Build — autoatendimento em quiosque com verificação 18+

![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06b6d4?style=flat&logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-31-47848f?style=flat&logo=electron&logoColor=white)
![Licença](https://img.shields.io/badge/Licen%C3%A7a-MIT-green?style=flat)

Totem de autoatendimento em modo quiosque (kiosk), no estilo Kiosk18: tela de boas-vindas,
**verificação de maioridade (18+)**, catálogo de produtos, pagamento e impressão de
comprovante — tudo com interface pensada para toque, em tela cheia e **offline-first**
(vendas gravadas em SQLite local e sincronizadas quando há backend disponível).

> 🚧 Projeto em idealização e desenvolvimento — base funcional pronta, pagamento real
> (PIX via PSP) e impressão térmica direta (ESC/POS) no roadmap abaixo.

---

## 📖 Sobre

O **Totem Build** roda como aplicativo desktop Electron em tela cheia, sem bordas e sem
deixar o usuário sair do fluxo de atendimento: atalhos do sistema são bloqueados, a tela
reinicia após 30s de inatividade e o app inicia junto com o Windows no totem.

- 🖥️ **Modo quiosque real:** `fullscreen`, sem frame, atalhos como `Alt+F4` bloqueados via `globalShortcut`
- 🔞 **Verificação 18+:** tela de declaração de maioridade antes do catálogo
- 💾 **Offline-first:** vendas e configurações persistidas em SQLite (`better-sqlite3`) no disco local
- 🔄 **Fila de sincronização:** sem backend configurado, as vendas permanecem na fila local
- 🖨️ **Impressão de comprovante:** via spooler do sistema, com status real de sucesso/erro na tela
- 🎨 **Temas visuais:** o acento de cor troca a identidade de todas as telas

---

## 🔄 Fluxo de telas

```
Welcome → Idade (18+) → Menu → Pagamento → Sucesso → Welcome
```

| Tela | Descrição |
|---|---|
| **Welcome** | Tela attract com CTA "INICIAR ATENDIMENTO" e vitrine de produtos |
| **Idade** | Verificação de maioridade — SIM / NÃO (declaração do usuário) |
| **Menu** | Catálogo com busca por categoria, preço e arte do produto |
| **Pagamento** | Resumo do pedido estilo recibo + métodos (PIX / Cartão / Dinheiro) |
| **Sucesso** | Confirmação, recibo com código de barras e impressão do comprovante |

---

## ✨ Recursos principais

| Recurso | Detalhe |
|---|---|
| 👆 **Touch first** | Botões grandes, sem depender de hover — telas projetadas para toque puro |
| ⏱️ **Timeout de inatividade** | 30s sem toque/tecla volta para a tela inicial (timer global no `App.tsx`) |
| 🔐 **Ponte segura IPC** | Renderer nunca acessa o Node: toda comunicação passa pelo `contextBridge` do preload |
| 🧾 **Venda única** | A venda é gravada uma única vez (na tela de Pagamento); a tela de Sucesso só confirma e imprime |
| 📶 **Sync honesto** | Só sai da fila o que o backend confirmar (`POST /vendas/sync` → `sincronizadosIds`) |
| 🛠️ **Área administrativa** | Telas de Admin, Vendas e Produtos protegidas por PIN |
| 🖨️ **Impressão via spooler** | Hoje usa a impressora padrão do sistema; ESC/POS direto depende do modelo da térmica |

---

## 🛠️ Stack

| Camada | Tecnologia |
|---|---|
| Desktop / Janela | Electron 31 — janela quiosque, atalhos globais, auto-inicialização |
| Interface | React 19 + TypeScript 5.6 |
| Build | Vite 5 (`base: './'` para carregar via `file://` em produção) |
| Estilo | Tailwind CSS 3.4 + `lucide-react` |
| Banco local | SQLite via `better-sqlite3` (arquivo em `userData` do app) |
| Atualização | `electron-updater` 6 |
| Instalador | `electron-builder` 25 — Windows NSIS x64 |

### Estrutura

```
totem-build/
├── resources/                  # ícone do app (icon.ico)
├── scripts/
│   └── dev-electron.mjs        # sobe Vite + Electron em dev com HMR
├── src/
│   ├── main/                   # processo principal: janela, IPC, banco, impressão
│   ├── preload/                # contextBridge — ponte segura main ↔ renderer
│   ├── renderer/
│   │   ├── pages/              # Welcome, Idade, Menu, Pagamento, Sucesso, Admin, Vendas, Produtos
│   │   ├── components/         # primitivos visuais (ProductArt, Stepper, PseudoQRCode, Barcode)
│   │   └── services/           # chamadas IPC e regras de pagamento
│   └── shared/                 # tipos compartilhados (Produto, Venda, ElectronAPI, temas)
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

npm run electron:dev     # dev completo: compila main/preload, sobe Vite e abre o Electron (HMR)
npm run dev              # dev só do renderer (vite na porta 5173)
npm run typecheck        # checagem de tipos TypeScript
npm run build            # produção: typecheck + build Vite + instalador (release/)
npm run electron:build   # só o instalador Windows (.exe NSIS x64)
```

### Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `VITE_DEV_SERVER_URL` | URL do Vite em desenvolvimento (`http://localhost:5173`) |
| `VITE_API_URL` | Backend intermediário do PIX/sincronização. Sem ele, PIX em produção e sync ficam indisponíveis e as vendas permanecem na fila local |
| `TOTEM_TIMEOUT_INATIVIDADE` | Tempo de inatividade antes de voltar à tela inicial (ms) |
| `TOTEM_MODO_TESTE` | Modo de teste de pagamento (QR decorativo, sem PSP real) |

---

## 🗺️ Roadmap

- [ ] Escolher o PSP de PIX e subir o backend intermediário (`VITE_API_URL`) para sair do modo teste
- [ ] Definir o modelo da impressora térmica e implementar impressão direta ESC/POS
- [ ] Testar `electron:dev` e a impressão em hardware real (totem + térmica USB)
- [ ] Leitor de código de barras / cartão via HID/USB
- [ ] Testes automatizados (Vitest) nas telas críticas
- [ ] CI com GitHub Actions (typecheck + build a cada push)
- [ ] Code signing do executável e auto-update real

---

## 📚 Documentação interna

- [GUIA_PASSO_A_PASSO.md](GUIA_PASSO_A_PASSO.md) — passo a passo didático do projeto
- [MEMORY_TOTEM.md](MEMORY_TOTEM.md) — contexto persistente, decisões e histórico de correções

## 📄 Licença

MIT — veja [LICENSE](LICENSE).

---

Feito com ♥ e café por **Alex Alves Amorim** — [GitHub](https://github.com/AlexAlvesAmorim) · [LinkedIn](https://linkedin.com/in/alex-a-amorim)
