# Pegue e Monte · Sistema de controle de reservas (Projetão)

Projeto com banco de dados MySQL e aplicação web em HTML, CSS e JavaScript, com back-end em Node.js (Express).

## Pastas

```
sql/
  01_ddl.sql               criação do banco, das tabelas, ALTERs e a view
  02_dml.sql               INSERT, UPDATE e DELETE com os dados de exemplo
  03_dql.sql               consultas básicas (A1–A3) e avançadas (B1–B6, uma por integrante)
  04_testes_restricoes.sql comandos que DEVEM falhar (mostram as restrições funcionando)
app/
  server.js                back-end Node.js + Express (API REST)
  public/                  front-end: index.html, style.css, app.js
```

## 1. Banco de dados (MySQL Workbench)

1. Abra `sql/01_ddl.sql` e execute tudo (raio ⚡). Cria o banco `pegue_e_monte`.
2. Abra `sql/02_dml.sql` e execute tudo. Carrega os dados de exemplo.
3. Abra `sql/03_dql.sql` e execute **uma consulta por vez** (cursor na consulta + Ctrl+Enter).
   Antes das consultas B, execute as linhas `SET @inicio`, `SET @fim` e `SET @hoje`.
4. (Opcional) `sql/04_testes_restricoes.sql`: execute um comando por vez; todos devem dar erro.

Para recomeçar do zero antes da apresentação, rode de novo o 01 e o 02.

## 2. Aplicação (Node.js)

Pré-requisito: Node.js 18 ou mais novo.

```bash
cd app
npm install
npm start
```

Abra http://localhost:3000.

Se o seu MySQL tiver senha no usuário root, informe antes de iniciar:

- Windows (PowerShell): `$env:DB_PASSWORD="sua_senha"; npm start`
- Linux/macOS: `DB_PASSWORD=sua_senha npm start`

Também dá para mudar `DB_USER`, `DB_HOST`, `DB_PORT` e `DB_NAME` do mesmo jeito, ou editar os valores padrão no início do `server.js`.

### Modo demonstração (sem banco)

O front também roda sozinho, sem Node e sem MySQL: abra `app/public/index.html` direto no navegador (ou acrescente `?demo` no endereço). O `demo.js` simula a API com os mesmos dados do `02_dml.sql` e guarda as alterações só naquele navegador. Esse modo liga sozinho quando o site está no GitHub Pages.

### Telas (pensadas para o celular)

- **Agenda**: retiradas e devoluções por dia, com atrasadas em destaque.
- **Reservas**: busca por cliente ou número, filtro por status e período da festa (RF07).
- **Reservar**: nova reserva em 4 etapas — período, kits e peças com a disponibilidade calculada na hora (RF04, RN01), cliente e revisão (RF05, RN02).
- **Detalhe da reserva**: status (RN03), contato por WhatsApp, lista de reserva para enviar (RF08), contrato, ocorrências e observações (RF06).
- **Conferir saída**: checklist peça a peça e contrato obrigatório (RF09, RF10, RN04).
- **Conferir devolução**: inteira ou com problema, quantidades e valores (RF11, RF12, RN05).
- **Ocorrências**: em aberto e resolvidas, peça consertada ou reposta (RF13, RF14, RF15, RN06).
- **Cadastros**: clientes, peças, kits (cadastrar e alterar, RF01–RF03) e disponibilidade.

## 3. Roteiro sugerido para a demonstração

1. **Início**: resumo por status, próximas retiradas e devoluções esperadas.
2. **Disponibilidade**: período de 12/12 15:00 a 14/12 18:00. O Kit Princesa aparece indisponível (falta o castelo).
3. **Nova reserva**: cliente Fernanda, mesmo período, marcar Kit Princesa e clicar em *Verificar*. O sistema recusa e sugere outros kits. Trocar para o Kit Jardim e registrar.
4. **Reservas**: abrir a reserva nova, emitir a lista e registrar a retirada (contrato).
5. Abrir a reserva 7 (retirada) e registrar a devolução com 1 peça quebrada. O status vira *Devolvida com ocorrência*.
6. **Ocorrências**: encerrar uma ocorrência com *Peça consertada*. A peça volta para a disponibilidade.
