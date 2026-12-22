# Guia Passo a Passo — Totem Build (Kiosk18)

> **Para usar:** Abra este arquivo no Antigravity IDE e siga cada passo em ordem.  
> **Projeto:** `/run/media/meupc/Secundario/projetos/totem-build/`  
> **Stack:** Electron + React + TypeScript + Vite + Tailwind + SQLite  
> **Nível:** Didático (Sênior ensinando Júnior)

---

## Antes de começar

| Item | O que fazer |
|------|-------------|
| Terminal | Abra um terminal dentro da pasta do projeto |
| Node.js | Já está instalado (v20.20.2) |
| npm | Já está instalado (v10.8.2) |
| IDE | Abra a pasta `totem-build` no Antigravity IDE |

---

## Passo 1: Abrir o projeto no Antigravity IDE

1. Abra o Antigravity IDE.
2. Vá em **File → Open Folder** (ou Arquivo → Abrir Pasta).
3. Selecione: `/run/media/meupc/Secundario/projetos/totem-build/`
4. Aguarde o IDE indexar os arquivos.
5. No painel esquerdo (explorador de arquivos), você deve ver essa estrutura:

```
totem-build/
├── src/
│   ├── main/
│   ├── preload/
│   ├── renderer/
│   └── shared/
├── package.json
├── vite.config.ts
├── tsconfig.json
└── MEMORY_TOTEM.md
```

> **O que é cada pasta?**
> - `src/main/` → Código que roda no processo principal do Electron (janela, banco, impressora).
> - `src/preload/` → Ponte segura entre o Electron e o React.
> - `src/renderer/` → Sua interface React (o que o usuário vê e toca).
> - `src/shared/` → Tipos TypeScript compartilhados entre main e renderer.

---

## Passo 2: Verificar se as dependências estão instaladas

No terminal do Antigravity IDE (ou terminal externo), dentro da pasta do projeto:

```bash
ls node_modules > /dev/null && echo "OK: dependências instaladas" || echo "ERRO: rode npm install"
```

- Se aparecer `OK`, continue.
- Se aparecer `ERRO`, rode: `npm install` (pode demorar se a internet estiver lenta).

---

## Passo 3: Rodar o TypeScript typecheck

Antes de qualquer coisa, verifique se não há erros de digitação nos arquivos:

```bash
npm run typecheck
```

- Se não aparecer nenhuma mensagem de erro, está tudo certo.
- Se aparecer erros, leia a linha e o arquivo indicados e corrija antes de seguir.

> **Por que fazer isso?** O TypeScript avisa se você passou um parâmetro errado, esqueceu uma propriedade ou digitou algo que não existe. É melhor corrigir agora do que o totem travar na tela do cliente.

---

## Passo 4: Rodar o projeto em modo desenvolvimento

```bash
npm run electron:dev
```

O que deve acontecer:
1. O Vite sobe um servidor de desenvolvimento em `http://localhost:5173`.
2. O Electron abre uma janela em tela cheia (kiosk mode).
3. Você vê a tela **Welcome** com o botão "INICIAR ATENDIMENTO".

**Como testar:**
- Clique (ou toque) em "INICIAR ATENDIMENTO".
- Deve ir para a tela "18+".
- Clique em "SIM, TENHO 18 ANOS OU MAIS".
- Deve ir para o MENU com 4 produtos.
- Escolha um produto → vai para PAGAMENTO.
- Escolha PIX, Cartão ou Dinheiro → clique "CONFIRMAR PAGAMENTO".
- Deve ir para a tela SUCESSO com "✓ Pagamento confirmado!".
- Depois de 30 segundos sem tocar, volta sozinho para a Welcome.

**Para fechar:** Pressione `Ctrl + C` no terminal.

---

## Passo 5: Entender cada arquivo (o que tocar e o que não tocar)

### A. `src/main/index.ts` — O cérebro do totem

**O que faz:** Cria a janela do Electron, bloqueia teclas de sair (Alt+F4, Ctrl+W, F12), define tela cheia e inicia junto com o Windows.

**Quando mexer:**
- Se quiser mudar o tamanho da janela.
- Se quiser adicionar mais teclas bloqueadas.
- Se quiser mudar o tempo de auto-inicialização.

**Não apague:** As linhas de `globalShortcut.register(...)` — senão o usuário sai do totem apertando Alt+F4.

### B. `src/main/database.ts` — Banco de dados local

**O que faz:** Cria o arquivo `totem.db` (SQLite) e salva as vendas. Também expõe funções via IPC para o React usar.

**Quando mexer:**
- Se quiser adicionar mais tabelas (ex: `clientes`, `produtos`, `caixa`).
- Se quiser salvar histórico de impressões.

### C. `src/preload/index.ts` — A ponte segura

**O que faz:** Expõe apenas o necessário para o React acessar (`window.electronAPI`). O React **não** pode acessar o Node.js diretamente por segurança.

**Quando mexer:**
- Se criar uma nova função no `main` e quiser chamá-la do React, adicione aqui.

### D. `src/renderer/App.tsx` — O controlador de telas

**O que faz:** Decide qual página mostrar (Welcome, Idade, Menu, Pagamento, Sucesso) e controla o timer de inatividade (30 segundos).

**Quando mexer:**
- Se quiser adicionar uma nova tela (ex: "Cadastro", "Relatório").
- Se quiser mudar o tempo de inatividade.

### E. `src/renderer/pages/` — As telas que o usuário vê

| Arquivo | O que exibe |
|---------|-------------|
| `Welcome.tsx` | Tela inicial com botão INICIAR |
| `Idade.tsx` | Verificação 18+ |
| `Menu.tsx` | Catálogo de produtos com preços |
| `Pagamento.tsx` | Escolha PIX / Cartão / Dinheiro |
| `Sucesso.tsx` | Confirmação + impressão automática |

**Quando mexer:** Para mudar textos, cores, preços, adicionar produtos ou mudar o fluxo.

### F. `src/renderer/index.css` — Estilos dos botões e cards

**O que faz:** Define o visual dos botões grandes (touch) e cards.

**Quando mexer:** Para mudar cor de fundo, tamanho da fonte, arredondamento.

---

## Passo 6: Customizar o totem (sua primeira alteração)

Vamos fazer uma alteração simples para você ver como funciona.

### Mudar o preço de um produto

Abra: `src/renderer/pages/Menu.tsx`

Procure pelo array `PRODUTOS`. Exemplo:

```tsx
{
  id: 'ingresso-inteira',
  nome: 'Ingresso Inteira',
  preco: 40,        // <-- mude este número
  categoria: 'Cinema',
  cor: 'bg-emerald-500',
},
```

Mude `preco: 40` para `preco: 50`. Salve o arquivo.

### Ver o resultado

No terminal, rode novamente:

```bash
npm run electron:dev
```

Clique no produto "Ingresso Inteira" no Menu. O preço agora deve mostrar R$ 50,00.

> **Dica:** Se estiver com o `electron:dev` rodando e salvar o arquivo, o Vite recarrega sozinho (Hot Reload). Basta salvar e olhar a janela do Electron.

---

## Passo 7: Adicionar um novo produto

No mesmo arquivo `Menu.tsx`, adicione um item ao array `PRODUTOS`:

```tsx
{
  id: 'refrigerante-lata',
  nome: 'Refrigerante Lata',
  preco: 6,
  categoria: 'Lanchonete',
  cor: 'bg-red-500',
},
```

Salve e teste. O novo botão deve aparecer no Menu automaticamente.

---

## Passo 8: Mudar as cores do totem

Abra: `src/renderer/index.css`

Você verá classes como:

```css
.btn-totem-primary {
  @apply btn-totem bg-emerald-500 text-white active:bg-emerald-600 border-emerald-600 border-4;
}
```

Mude `bg-emerald-500` para `bg-blue-500` e `border-emerald-600` para `border-blue-600`. Salve e recarregue o Electron.

> As cores do Tailwind que você pode usar: `blue`, `emerald`, `amber`, `red`, `purple`, `indigo`, `rose`, `cyan`, `green`, etc.

---

## Passo 9: Testar a impressão de comprovante

Na tela Sucesso, quando o pagamento é confirmado, o sistema tenta imprimir automaticamente via:

```typescript
electronAPI.imprimirComprovante({ produto, valor, data })
```

Isso envia um evento para o `src/main/database.ts`.

**Para testar sem impressora física:**
- Abra o console do Electron (tecla F12, se não tiver bloqueado).
- Procure por mensagens de erro relacionadas à impressão.
- Se não houver impressora, o erro será algo como "impressora não encontrada" — isso é normal no desenvolvimento.

**Para usar impressora térmica real:**
1. Conecte a impressora USB no PC do totem.
2. No Windows, instale o driver da impressora.
3. Teste imprimir uma página de teste pelo próprio Windows.
4. No código, implemente a impressão real no `src/main/database.ts` usando `node-thermal-printer` ou `electron-print`.

---

## Passo 10: Build de produção (gerar o .exe)

Quando o totem estiver pronto e testado:

```bash
npm run build
```

O que acontece:
1. O TypeScript compila o código do Electron (`dist/electron/`).
2. O Vite constrói o React (`dist/renderer/`).
3. O `electron-builder` gera o instalador Windows em `release/`.

Para gerar o instalador `.exe`:

```bash
npm run electron:build
```

O instalador ficará em:
```
/run/media/meupc/Secundario/projetos/totem-build/release/
```

---

## Passo 11: Instalar o totem no PC definitivo

1. Copie o arquivo `.exe` gerado na pasta `release/` para o PC do totem.
2. Execute o instalador.
3. Marque a opção "Iniciar com o Windows" (já configurado no `electron-builder.json` via `app.setLoginItemSettings`).
4. Reinicie o PC. O totem deve abrir sozinho em tela cheia.

---

## Checklist de qualidade (antes de entregar o totem)

- [ ] TypeScript sem erros (`npm run typecheck` → saída limpa)
- [ ] Build Vite funciona (`npm run build` → gera `dist/`)
- [ ] Telas funcionam: Welcome → Idade → Menu → Pagamento → Sucesso
- [ ] Botões são grandes o suficiente para dedo adulto (mínimo 48px)
- [ ] Teclas de saída bloqueadas (tente Alt+F4, Ctrl+W, F12 — nada deve acontecer)
- [ ] Timeout de inatividade volta para Welcome após 30 segundos
- [ ] SQLite salva vendas localmente (mesmo sem internet)
- [ ] Aplicativo inicia junto com o Windows
- [ ] Ícone customizado em `resources/icon.ico` (opcional, mas recomendado)

---

## Estrutura de comandos resumida (cole no terminal)

```bash
# Entrar na pasta
cd /run/media/meupc/Secundario/projetos/totem-build

# Verificar tipos
npm run typecheck

# Rodar em desenvolvimento
npm run electron:dev

# Build de produção
npm run build

# Gerar instalador .exe
npm run electron:build
```

---

## Se algo der errado

| Problema | Solução |
|----------|---------|
| `npm install` falha por internet | Rode `npm install --prefer-offline` (usa cache local) |
| `npm run typecheck` acusa erro | Leia a linha do erro, corrija o arquivo indicado e rode novamente |
| Janela não abre em tela cheia | Verifique se `fullscreen: true` e `kiosk: true` estão em `src/main/index.ts` |
| Botão não responde ao clique | Verifique se o `onClick` está correto no componente |
| Impressão não funciona | É esperado em desenvolvimento sem impressora física conectada |

---

## Arquivo de contexto

Sempre que iniciar uma nova conversa com a IA sobre este projeto, cole o conteúdo de:

```
MEMORY_TOTEM.md
```

Isso evita que a IA esqueça a stack, estrutura e comandos do totem.

---

> **Guia criado por:** Engenheiro Sênior → para Júnior  
> **Última atualização:** 2026-12-19  
> **Projeto:** Totem Build — Kiosk18
