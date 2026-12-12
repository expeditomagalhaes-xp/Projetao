# Pegue e Monte · Sistema de controle de reservas (Projetão)

Projeto com banco de dados **MySQL 8** e aplicação web **100% sem frameworks**: front-end em **HTML, CSS e JavaScript puro** (mobile-first e responsivo no desktop) e back-end em **Node.js puro** (`node:http`) + driver `mysql2/promise`.

## Pastas

```text
sql/
  01_ddl.sql               criação do banco, 11 tabelas (incluindo especialização cliente_pf/cliente_pj), ALTERs e 2 views (vw_peca_indisponivel e vw_cliente_completo)
  02_dml.sql               INSERT, UPDATE e DELETE com carga >= 30 registros em todas as entidades (60 clientes: 30 PF + 30 PJ, 32 peças, 30 kits, 45 reservas, 35 contratos, 36 observações, 32 ocorrências)
  03_dql.sql               26 consultas SQL documentadas (Partes A, B, C, D e E cobrindo junções, especialização, views, agregações e subqueries)
  04_testes_restricoes.sql 13 comandos que DEVEM falhar (incluindo CPF/CNPJ, PK compartilhada e RN06)
app/
  server.js                back-end em Node.js puro (node:http + mysql2/promise, transações ACID, suporte completo a cliente PF/PJ)
  package.json             única dependência: mysql2
  .env.example             modelo de configuração local do MySQL
  public/                  front-end puro: index.html, style.css, app.js e demo.js
documentos/                modelagem de negócio, requisitos, projeto de banco, modelo físico, roteiro (PDF/DOCX), histórias de usuário (XLSX) e dicionário atualizado (Dicionario_Dados_e_Modelo_Fisico.md)
diagramas/                 BPMN, casos de uso, diagrama de classes (.png, .mdj, diagrama_classes_metodos.md), especificação textual EER/relacional (modelo_logico_fisico_especificacao.md), DER, modelo lógico e modelo físico
```

## 1. Banco de dados (MySQL 8 / Workbench)

1. Abra `sql/01_ddl.sql` e execute tudo (raio ⚡). Cria o banco `pegue_e_monte` com **11 tabelas** (incluindo a especialização disjunta/total `cliente` → `cliente_pf` / `cliente_pj` via PK compartilhada) e **2 views** (`vw_peca_indisponivel` e `vw_cliente_completo`).
2. Abra `sql/02_dml.sql` e execute tudo. Carrega **>= 30 registros por entidade** (60 clientes = 30 PF + 30 PJ, 32 peças, 30 kits, 152 itens de kit, 45 reservas, 237 itens de reserva, 35 contratos, 36 observações e 32 ocorrências; o script desliga o *Safe Updates* do Workbench só enquanto roda e depois restaura).
3. Abra `sql/03_dql.sql` e execute **uma consulta por vez** (26 consultas nas partes A–E), com o cursor dentro dela:
   no Workbench 8.0 é **Ctrl+Enter**; no Workbench novo (26.x) é **Ctrl+Shift+Enter** (lá, Ctrl+Enter roda o arquivo inteiro).
   Antes das consultas que usam parâmetros de data, execute as linhas `SET @inicio`, `SET @fim` e `SET @hoje`.
4. (Opcional) `sql/04_testes_restricoes.sql`: execute um comando por vez; os 13 devem dar erro.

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

A demonstração interativa pode ser acessada diretamente pelo **GitHub Pages**:
- **Demo online:** https://expeditomagalhaes-xp.github.io/Projetao/ (o `index.html` na raiz redireciona automaticamente para `app/public/index.html` com `MODO_DEMO` ativo).

O front-end também roda localmente sem Node e sem MySQL: basta abrir `index.html` (ou `app/public/index.html`) direto no navegador ou acessar `http://localhost:3000/?demo`.
O arquivo `demo.js` simula toda a API com os mesmos dados do `02_dml.sql` e as mesmas regras RN01–RN07, salvando as alterações no `localStorage` do navegador (com botão rápido **Restaurar exemplo** no topo e em *Cadastros*).

### Telas e UX responsiva (celular e desktop)

- **Celular (< 900 px)**: navegação por abas inferiores (*Bottom Tabs*) com `+ Reservar` destacado, atalho rápido de *Disponibilidade*, badge de ocorrências abertas e `<dialog>` nativo como *bottom sheet*.
- **Desktop (≥ 900 px)**: barra lateral fixa com atalho de nova reserva, grades amplas em 2 colunas, detalhe da reserva em 2 colunas, modais centralizados com *focus trap* nativo e folha de impressão limpa (`@media print`).
- **Agenda**: resumo por status, faixa semanal interativa de 7 dias, alertas clicáveis de atrasos e de conflitos em reservas futuras, filtros rápidos e ações diretas de detalhe, conferência e WhatsApp.
- **Reservas**: busca por cliente ou número (`7`, `#7`, `nº 7`), chips com contagem por status e filtro validado por período da festa com atalhos rápidos (RF07).
- **Disponibilidade (Modo Atendimento)**: consulta em tempo real (RF04, RN01), cópia rápida de kits livres para o WhatsApp, reserva direta do kit livre ou aproveitamento das peças livres quando um kit está indisponível.
- **Nova reserva (4 passos)**: Período → Kits e peças sincronizados em tempo real (RF04, RN01) → Cliente (busca por nome, razão social, telefone ou CPF/CNPJ, teclado acessível e cadastro inline PF/PJ com máscaras automáticas) → Revisão e confirmação com snapshot por peça (RF05, RN02, RN07).
- **Detalhe da reserva**: linha do tempo de status (RN03), badge PF/PJ e documento do cliente, contato via WhatsApp/telefone/Instagram, modo *Separar no terraço* com checklist persistente, lista pronta para copiar/imprimir/WhatsApp (RF08), visualização e impressão do contrato completo com CPF/CNPJ e responsável PJ (RF09), ocorrências e observações por momento (RF06).
- **Conferir saída**: checklist peça a peça integrado à separação, minuta completa para leitura/impressão e contrato obrigatório (RF09, RF10, RN04).
- **Conferir devolução**: conferência inteira/problema com bloqueio inteligente de campos, validação monetária exata e alerta imediato se a ocorrência afetar reservas futuras agendadas (RF11, RF12, RN05).
- **Ocorrências**: busca por reserva, cliente ou peça, destaque de prioridade para peças necessárias em reservas futuras e encerramento respeitando RN06 (`QUEBRADA` → consertada ou reposta; `FALTANDO` → apenas reposta) com registro em `forma_resolucao` (RF13–RF15).
- **Cadastros**: disponibilidade, clientes com especialização PF/PJ (filtros por tipo, busca por documento/razão social e histórico completo de reservas e ocorrências — US001), peças/estoque com *stepper* editável e kits com validação visual de estoque físico (RF01–RF03).

## 3. Roteiro sugerido para demonstração

1. **Agenda**: confira os indicadores de *A retirar*, *Em festa* e *Ocorrências* e as próximas movimentações por dia.
2. **Disponibilidade**: consulte `12/12 15:00` a `14/12 18:00`. O *Kit Princesa* aparece indisponível (falta o *Castelo de MDF*).
3. **Nova reserva**: inicie para a festa de `13/12`, veja o *Kit Princesa* bloqueado com o motivo, selecione o *Kit Jardim* + uma peça avulsa, escolha a cliente *Fernanda* e confirme.
4. **Detalhe e Retirada**: envie/copie a lista da nova reserva e registre a retirada assinando o contrato (RN04).
5. **Devolução**: abra a reserva 7 (*Retirada*) e registre a devolução com 1 peça quebrada. O status muda para *Com ocorrência* e o badge da aba *Ocorrências* sobe na hora.
6. **Ocorrências**: encerre uma ocorrência com *Peça consertada* (RN06) e confirme na tela *Disponibilidade* que a unidade voltou a ficar livre.
