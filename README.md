# Pegue e Monte · Sistema de controle de reservas (Projetão)

Projeto com banco de dados **MySQL 8** e aplicação web **100% sem frameworks**: front-end em **HTML, CSS e JavaScript puro** (mobile-first e responsivo no desktop) e back-end em **Node.js puro** (`node:http`) + driver `mysql2/promise`.

## Pastas

```text
sql/
  01_ddl.sql               criação do banco, das tabelas, ALTERs e view vw_peca_indisponivel
  02_dml.sql               INSERT, UPDATE e DELETE com os dados de exemplo
  03_dql.sql               consultas básicas (A1–A3) e avançadas (B1–B6)
  04_testes_restricoes.sql comandos que DEVEM falhar (mostram as restrições funcionando)
app/
  server.js                back-end em Node.js puro (node:http + mysql2/promise, transações ACID)
  package.json             única dependência: mysql2
  .env.example             modelo de configuração local do MySQL
  public/                  front-end puro: index.html, style.css, app.js e demo.js
documentos/                modelagem de negócio, requisitos, projeto de banco, modelo físico e roteiro (PDF e DOCX); histórias de usuário (XLSX)
diagramas/                 BPMN, casos de uso, diagrama de classes (.png, .mdj do StarUML e especificação em .md), DER, modelo lógico e modelo físico
```

## 1. Banco de dados (MySQL 8 / Workbench)

1. Abra `sql/01_ddl.sql` e execute tudo (raio ⚡). Cria o banco `pegue_e_monte`.
2. Abra `sql/02_dml.sql` e execute tudo. Carrega os dados de exemplo (o script desliga o *Safe Updates* do Workbench só enquanto roda e depois restaura).
3. Abra `sql/03_dql.sql` e execute **uma consulta por vez**, com o cursor dentro dela:
   no Workbench 8.0 é **Ctrl+Enter**; no Workbench novo (26.x) é **Ctrl+Shift+Enter** (lá, Ctrl+Enter roda o arquivo inteiro).
   Antes das consultas B, execute as linhas `SET @inicio`, `SET @fim` e `SET @hoje`.
4. (Opcional) `sql/04_testes_restricoes.sql`: execute um comando por vez; os 9 devem dar erro.

Para recomeçar do zero antes da apresentação, rode novamente o `01_ddl.sql` e o `02_dml.sql`.

## 2. Aplicação (Node.js puro + MySQL)

Pré-requisito: Node.js 18 ou mais novo.

```bash
cd app
npm install
```

Configure as credenciais do MySQL copiando `app/.env.example` para `app/.env` (arquivo ignorado pelo Git) ou passando por variável de ambiente. Troque `SUA_SENHA` pela senha do seu usuário root do MySQL; cada integrante usa a sua, e o `.env` nunca deve ir para o GitHub:

- **Windows (PowerShell)**:
  ```powershell
  $env:DB_USER="root"; $env:DB_PASSWORD="SUA_SENHA"; npm start
  ```
- **Linux/macOS**:
  ```bash
  DB_USER=root DB_PASSWORD=SUA_SENHA npm start
  ```

Abra http://localhost:3000 (ou http://localhost:3000/api/health para verificar a conexão com o MySQL).

> **Windows:** se o PowerShell disser que *a execução de scripts foi desabilitada*, rode uma vez
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` ou use `npm.cmd` no lugar de `npm`.

### Modo demonstração (GitHub Pages / sem back-end)

O front-end também roda sozinho, sem Node e sem MySQL: basta publicar `app/public/` no **GitHub Pages**, abrir `app/public/index.html` direto no navegador ou acessar `http://localhost:3000/?demo`.
O arquivo `demo.js` simula toda a API com os mesmos dados do `02_dml.sql` e as mesmas regras RN01–RN07, salvando as alterações no `localStorage` do navegador (com botão rápido **Restaurar exemplo** no topo e em *Cadastros*).

### Telas e UX responsiva (celular e desktop)

- **Celular (< 900 px)**: navegação por abas inferiores (*Bottom Tabs*) com `+ Reservar` destacado, badge de ocorrências abertas e *bottom sheets* para formulários rápidos.
- **Desktop (≥ 900 px)**: barra lateral fixa com atalho de nova reserva, grades em 2 colunas para listas, detalhe da reserva em 2 colunas e modais centralizados sem esticar formulários.
- **Agenda**: resumo por status, alerta de pendências em atraso, filtros rápidos (tudo/retiradas/devoluções) e atalho direto de WhatsApp em cada evento.
- **Reservas**: busca por cliente ou número, chips com contagem por status e filtro por período da festa com atalhos rápidos (RF07).
- **Nova reserva (4 passos)**: Período → Kits e peças com disponibilidade calculada em tempo real (RF04, RN01) → Cliente (busca ou cadastro inline) → Revisão e confirmação com snapshot por peça (RF05, RN02, RN07).
- **Detalhe da reserva**: linha do tempo de status (RN03), contato via WhatsApp/telefone, lista de reserva pronta para copiar ou enviar no WhatsApp (RF08), contrato, ocorrências e observações por momento (RF06).
- **Conferir saída**: checklist peça a peça com barra de progresso e contrato obrigatório (RF09, RF10, RN04).
- **Conferir devolução**: conferência inteira/problema com limite automático de quantidades e valores (RF11, RF12, RN05).
- **Ocorrências**: filtro em aberto/resolvidas/todas e encerramento respeitando RN06 (`QUEBRADA` → consertada ou reposta; `FALTANDO` → apenas reposta). A forma fica gravada em `forma_resolucao` e aparece no histórico (RF13–RF15).
- **Cadastros**: disponibilidade com atalho *Reservar neste período*, clientes com histórico, peças/estoque e kits (RF01–RF03).

## 3. Roteiro sugerido para demonstração

1. **Agenda**: confira os indicadores de *A retirar*, *Em festa* e *Ocorrências* e as próximas movimentações por dia.
2. **Disponibilidade**: consulte `12/12 15:00` a `14/12 18:00`. O *Kit Princesa* aparece indisponível (falta o *Castelo de MDF*).
3. **Nova reserva**: inicie para a festa de `13/12`, veja o *Kit Princesa* bloqueado com o motivo, selecione o *Kit Jardim* + uma peça avulsa, escolha a cliente *Fernanda* e confirme.
4. **Detalhe e Retirada**: envie/copie a lista da nova reserva e registre a retirada assinando o contrato (RN04).
5. **Devolução**: abra a reserva 7 (*Retirada*) e registre a devolução com 1 peça quebrada. O status muda para *Com ocorrência* e o badge da aba *Ocorrências* sobe na hora.
6. **Ocorrências**: encerre uma ocorrência com *Peça consertada* (RN06) e confirme na tela *Disponibilidade* que a unidade voltou a ficar livre.
