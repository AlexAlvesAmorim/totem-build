# Memória do Projeto — Totem Build (Kiosk18)

> **ARQUIVO DE CONTEXTO PERSISTENTE.** Sempre cole este conteúdo no início de cada nova conversa com a IA para retomar o projeto sem perder o rastro.

---

## 1. Visão Geral

**Projeto:** Totem Build  
**Tipo:** Aplicativo desktop quiosque (kiosk mode)  
**Objetivo:** Autoatendimento com verificação de maioridade (18+), seleção de produtos, pagamento e impressão de comprovante.  
**Local:** `/run/media/meupc/Secundario/projetos/totem-build/`  
**Usuário:** Alex Alves Amorim  
**Status:** Estrutura criada, TypeScript OK, Build Vite OK, dependências instaladas  
**Stack dominante:** Electron + React + TypeScript + Vite + Tailwind CSS + SQLite (`better-sqlite3`)

---

## 2. Stack e Tecnologias

| Camada | Tecnologia | Versão | Uso |
|--------|------------|--------|-----|
| Desktop / Janela | Electron | ^31 | Controle de janela quiosque, teclas bloqueadas, impressora, auto-inicialização |
| Interface | React | ^19 | Telas touch (Welcome, Idade, Menu, Pagamento, Sucesso) |
| Build Ferramenta | Vite | ^5 | Bundler, HMR em dev |
| Linguagem | TypeScript | ~5.6 | Tipagem estrita em todo o projeto |
| CSS | Tailwind CSS | ^3.4 | Utilitários, componentes touch grandes |
| Banco Local | better-sqlite3 | ^11 | Persistência de vendas e configurações no disco |
| Atualização | electron-updater | ^6.3 | Auto-update do totem |
| Empacotamento | electron-builder | ^25 | Instalador Windows (NSIS + Inno Setup) |
| Ícones | lucide-react | ^0.453 | Ícones da interface |

---

## 3. Estrutura de Pastas

```
totem-build/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
├── tailwind.config.js
├── postcss.config.js
├── electron-builder.json
├── MEMORY_TOTEM.md          <-- este arquivo
├── node_modules/            (instalado)
├── dist/                    (gerado após build)
├── resources/               # Ícones, assets (icon.ico etc.)
└── src/
    ├── main/
    │   ├── index.ts         # Janela quiosque, globalShortcut, app.setLoginItemSettings
    │   └── database.ts      # SQLite (better-sqlite3), handlers IPC
    ├── preload/
    │   └── index.ts         # contextBridge - ponte segura main ↔ renderer
    ├── renderer/
    │   ├── main.tsx         # Entry point React
    │   ├── index.css        # Tailwind directives + componentes base
    │   ├── App.tsx          # Navegação entre telas + timer inatividade + estado produto/valor
    │   ├── pages/
    │   │   ├── Welcome.tsx  # Tela inicial "INICIAR ATENDIMENTO"
    │   │   ├── Idade.tsx    # Verificação 18+ (SIM / NÃO)
    │   │   ├── Menu.tsx     # Catálogo de produtos com preços
    │   │   ├── Pagamento.tsx # PIX / Cartão / Dinheiro
    │   │   └── Sucesso.tsx  # Confirmação + impressão comprovante
    │   ├── services/
    │   │   └── api.ts       # Chamadas IPC para Electron
    │   └── components/      # (vazio - componentes genéricos futuros)
    └── shared/
        └── types.ts         # Types: PaginaTotem, Produto, Venda, ConfigTotem
```

---

## 4. Comandos para Começar

No terminal, dentro da pasta `/run/media/meupc/Secundario/projetos/totem-build/`:

```bash
# 1. Verificar se as dependências estão instaladas
ls node_modules > /dev/null && echo "OK: node_modules existe"

# 2. Typecheck (verificar se não há erros de TS)
npm run typecheck

# 3. Build de produção (Vite + Electron)
npm run build

# 4. Gerar instalador Windows (.exe via Inno Setup)
npm run electron:build

# 5. Lint
npm run lint

# 6. Desenvolvimento (Vite dev server)
npm run dev

# 7. Desenvolvimento com Electron
npm run electron:dev
```

**Nota:** O `npm install` já foi executado com sucesso usando `--prefer-offline`. O `node_modules` está presente com 125MB+ de pacotes.

---

## 5. Como o Funcionamento do Quiosque (Regras de Ouro)

| Regra | Implementação |
|-------|---------------|
| Tela cheia, sem borda | `BrowserWindow({ fullscreen: true, frame: false, kiosk: true })` em `src/main/index.ts` |
| Usuário não sai do app | `globalShortcut.register('Alt+F4', () => {})` etc. em `src/main/index.ts` |
| Inicia com o Windows | `app.setLoginItemSettings({ openAtLogin: true })` |
| Toque primeiro | Botões grandes via classes `.btn-totem` em `src/renderer/index.css` |
| Sem depender de hover | Telas projetadas para toque puro, sem `:hover` crítico |
| Offline-first | SQLite local (`totem.db` em `app.getPath('userData')`) |
| Timeout inatividade | 30s → volta para tela `welcome` (em `App.tsx`) |
| Impressão térmica | IPC `imprimir:comprovante` → `src/main/database.ts` |
| Ponte segura | `contextBridge` em `src/preload/index.ts`, renderer nunca acessa Node diretamente |

---

## 6. Fluxo de Telas

```
Welcome → Idade (18+) → Menu (seleção produto) → Pagamento (PIX/Cartão/Dinheiro) → Sucesso (imprime comprovante) → Welcome (após timeout ou clique)
```

- **App.tsx** gerencia o estado de navegação, o produto selecionado e o timer de inatividade.
- Cada página recebe callbacks via props para navegar entre telas.
- A tela `Sucesso` dispara a impressão automaticamente via `electronAPI.imprimirComprovante()`.

---

## 7. Como Retomar em Nova Conversa

Ao iniciar uma nova sessão com a IA, cole este `MEMORY_TOTEM.md` inteiro e diga algo como:

> "Retomando o projeto Totem Build. Aqui está o contexto: [cole o MD]"

Isso permite que a IA conheça:
- A stack exata (Electron + React + TS + Vite + Tailwind + SQLite)
- A estrutura de pastas
- Os arquivos já criados
- Os comandos para rodar
- Os próximos passos pendentes

---

## 8. Próximos Passos Sugeridos

- [ ] Testar `npm run electron:dev` na sua máquina (abre o totem em modo desenvolvimento)
- [ ] Configurar impressora térmica (USB) e testar `imprimir:comprovante`
- [ ] Adicionar ícone customizado em `resources/icon.ico`
- [ ] Implementar leitor de código de barras/cartão via HID/USB
- [ ] Adicionar testes Vitest para páginas críticas
- [ ] Configurar GitHub Actions CI para build automático
- [ ] Assinar o executável (code signing) para distribuição comercial
- [ ] Ajustar `electron-builder.json` para code signing e auto-update real

---

> Última atualização: 2026-12-19 — Estrutura criada, dependências instaladas, TypeScript OK, Build Vite OK.

---

## 9. Atualização 2026-12-21 — Correções P0 aplicadas

- `config:obter` agora repassa a chave no preload (tema/timeout/modo_teste/PIN voltaram a funcionar).
- Handlers do banco registrados após a criação da janela (getter), banco inicializado em `app.whenReady()`, com migrações de colunas para bancos antigos (ex.: `vendas.sincronizado`, `vendas_pendentes.venda_id`) e transação ao salvar venda+fila.
- Produção carrega de fato: caminho `../../renderer/index.html` e Vite com `base: './'` (sem isso o React nem montava via `file://`).
- Venda gravada uma única vez (na tela Pagamento); Sucesso não salva de novo e mostra status real da impressão.
- Impressão via spooler do sistema (`webContents.print`, impressora padrão) com retorno de sucesso/erro — ESC/POS direto depende do modelo da impressora.
- Sincronização não é mais fictícia: sem `VITE_API_URL` as vendas permanecem na fila; com backend, só sai da fila o que ele confirmar (`POST /vendas/sync` → `sincronizadosIds`).
- `npm run electron:dev` refechado (`scripts/dev-electron.mjs`): compila main/preload, sobe Vite e abre o Electron com HMR.
- Empacotamento: `resources/icon.ico` gerado, `electron-builder.json` com `files`/`main` relativos à pasta `dist`.
- Tipos unificados em `src/shared/` (`Produto`/`Venda` espelham o SQLite; contrato `ElectronAPI` único tipando preload+renderer).
- Timer de inatividade reinicia em toque/tecla em qualquer tela; countdown da tela Sucesso é real.
- PIN admin sem bypass `0000` quando há PIN configurado (hash no main continua pendente — ver P2).
- Verificado ponta a ponta via Electron+CDP: Welcome → 18+ → Menu → PIX (modo teste) → Sucesso, exatamente 1 venda gravada.

### Decisões registradas em 2026-12-21 (próxima fase)

- **CSS:** manter Tailwind CSS (sem migração para MUI); corrigir o tema com fonte única numa etapa seguinte.
- **Impressora:** térmica USB ESC/POS — falta o modelo/referência do equipamento para implementar a impressão direta (hoje é via spooler).
- **Pagamentos:** apenas PIX por enquanto (cartão/terminal adiados) — falta escolher o PSP e subir o backend intermediário (`VITE_API_URL`) para sair do modo teste.
- **18+:** manter a declaração SIM/NÃO atual por enquanto.

---

## 10. Atualização 2026-12-21 — Redesign premium (Tailwind mantido)

Visual refeito a partir das referências de kiosques premium, sem mudar lógica/IPC:

- **Shell:** header com marca, relógio/data ao vivo, pill de conexão e stepper de progresso (18+ → Produtos → Pagamento) nas telas do cliente.
- **Welcome:** tela attract com gradiente/grade, tipografia grande, CTA em gradiente e vitrine flutuante de produtos.
- **Idade:** escudo 18+ em orb de vidro e cards grandes de decisão.
- **Menu:** chips de categoria (filtro derivados dos produtos), cards com arte em gradiente na cor do produto, preço em badge e seta de ação; skeleton no carregamento.
- **Pagamento:** resumo do pedido estilo recibo (subtotal/total, modo teste) ao lado de métodos em cards grandes com ícone; QR Pix desenhado em card elevado (só visual no modo teste — QR real vem do PSP).
- **Sucesso:** check animado, recibo branco com código de barras, status real de impressão/conexão e barra de contagem regressiva.
- **Admin/Vendas/Produtos:** mesmos tokens (vidro, gradiente, painéis arredondados) via `index.css`; temas continuam trocando o acento de tudo.
- Componentes novos em `src/renderer/components/primitives.tsx` (`ProductArt`, `Stepper`, `PseudoQRCode`, `Barcode`) usando `lucide-react`.
- Verificado com screenshots via CDP em Electron real (Welcome/Idade/Menu/Pagamento/PIX/Sucesso) e fluxo ponta a ponta gravando exatamente 1 venda.

---

## 11. Atualização 2026-12-23 — Pivot para fast-food (modos por segmento)

O totem **não é mais de venda de ingressos**: virou autoatendimento de fast-food para pizzaria, burgueria, pastelaria e similares.

- **Fluxo novo:** `Welcome → Modo → Cardápio → Pagamento → Sucesso`. A tela de verificação 18+ (`Idade.tsx`) foi removida do fluxo e do código; o stepper virou `Modo · Cardápio · Pagamento` e o header mostra o modo atual.
- **Tela de modo** (`src/renderer/pages/Modo.tsx`): três cards grandes (Pizzaria, Burgueria, Pastelaria) com imagem de destaque, contagem de itens, "a partir de" e chip Doces & Açaí.
- **Catálogo v2** (`VERSAO_CATALOGO = 2` em `src/shared/catalogo.ts`, fonte única main+renderer): **15 itens por modo**, cada um com imagem própria. Novas colunas `produtos.modo`/`produtos.imagem`; no boot, se a versão do catálogo mudou, os produtos são **substituídos em transação** (vendas históricas preservadas — guardam o nome em texto). Admin de Produtos ganhou seletor de Modo e campo Imagem; o handler `produto:salvar` valida o modo.
- **Aba Doces & Açaí em todos os modos** (`CATEGORIA_DOCES`): Açaí **300ml / 500ml / 700ml** em pizzaria, burgueria e pastelaria; na pastelaria a aba soma Pastel de Chocolate e Goiabada c/ Queijo. A aba tem destaque visual (borda rosa) no cardápio.
- **Imagens:** 45 ilustrações SVG locais geradas por `scripts/gerar-imagens.mjs` (determinístico por id — cada pizza/burger/pastel/açaí/bebida é diferente, com variação de cobertura, recheio, montagem e tamanho do açaí) em `src/renderer/assets/produtos/`, resolvidas por `src/renderer/assets/produtos.ts` (`import.meta.glob`). Rodam offline dentro do bundle; produto sem imagem cai no `ProductArt` com ícones fast-food (Pizza/Sandwich/Croissant/CupSoda em `primitives.tsx`).
- **Correção estrutural:** migrações de `produtos` agora rodam **depois** do `CREATE TABLE` (antes, banco novo falharia no `ALTER TABLE`); `npm run typecheck` virou `tsc -b` (o projeto node emite `shared/catalogo.d.ts`).
- **Verificado:** `tsc -b` OK, `vite build` OK (45 SVGs no bundle, ~209KB no total), contagem 15/modo e presença das 3 imagens de cada arquivo conferidas por script; fluxo em Electron real pendente de teste em máquina/hardware.
- Repo publicado em https://github.com/AlexAlvesAmorim/totem-build (commit inicial "Começando um projeto Tottem. Idealizando").

---

## 12. Atualização 2026-12-25 — Painel Admin de Produtos profissional (abas por restaurante)

Reescrita de `src/renderer/pages/Produtos.tsx` (modo Operate do impeccable; detector `impeccable detect` limpo):

- **Uma aba por restaurante** (Pizzaria · Burgueria · Pastelaria, `role=tablist` com cor/ícone/contagem de ativos do modo): lista, busca, filtros e categorias mostram **só o cardápio da aba** — trocar de aba zera os filtros. Resumo por aba: ativos/total, nº de categorias, faixa de preço e ticket médio (sobre os ativos).
- **Editor em painel lateral** (drawer, Esc/backdrop com confirmação ao descartar alterações): **prévia ao vivo fiel ao cardápio** (`ProductArt`/imagem + chips de categoria/selo/preço) e todos os campos — nome*, descrição (160 c/ contador), **selo/tag** (novo), categoria* (datalist do modo + livre), preço* (pt-BR), **ordem*** (editável; antes fixa), imagem (seletor dos SVG do pacote agrupado por modo + opção "arte na cor"; arquivo fora do pacote é avisado), cor (presets + `input[type=color]`), ativo (switch). Restaurante **não é seletor**: é fixo pela aba ("definido pela aba") — impossível mover item de cardápio por engano. ID interno somente leitura; validação por campo + salvar com estado de carga.
- **Lista agrupada por categoria**, com miniatura (imagem ou arte), selo, ordem, estado inativo, **switch de ativo rápido**, editar (clique na linha também abre), **duplicar** (cópia nasce inativa e abre no editor) e excluir (modal com resumo). Busca tolerante a acento sobre nome/descrição/categoria/selo, filtro Todos/Ativos/Inativos, chips de categoria da aba (Doces & Açaí em destaque, como no Menu). Toasts de feedback; skeletons; estados vazios que ensinam.
- **Campo `tag` ponta a ponta**: `Produto.tag` (`src/shared/types.ts`), `tag?` opcional no catálogo (`src/shared/catalogo.ts`, padrão `''` via `??` no INSERT), coluna+migração `garantirColuna` e INSERT/UPDATE no `produto:salvar` (`src/main/database.ts`, máx. 24 chars no main). No cardápio do cliente (`Menu.tsx`), selo dourado com `Sparkles` sobre a imagem. `listarImagensProdutos()` novo em `src/renderer/assets/produtos.ts` alimenta o seletor. Animação `animate-drawer-in` em `index.css`.
- **Verificado:** `tsc -b` OK, `vite build` OK, `impeccable detect` = `[]`; screenshots via Chromium headless + CDP com `electronAPI` mockado (abas/lista/editor/preço ao vivo) e fluxo ponta a ponta no mock (criar produto → aparece na lista com contagens atualizadas; busca "veggie" na Burgueria não vaza Smash). Electron real com SQLite **não** foi dirigido nesta sessão (há uma instância do totem em execução desde 22:39 na máquina — reload nela pegaria o `dist` novo; a migração `tag` roda no próximo `initDatabase()`).
- Commit/push **não** feitos desta vez (aguardando pedido, como da vez anterior).
