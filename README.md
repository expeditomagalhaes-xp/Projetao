# Pegue e Monte · Sistema de controle de reservas (Projetão)

Projeto com banco de dados **MySQL 8** e aplicação web **100% sem frameworks**, fisicamente separado em **`backend/`** (Node.js puro em arquitetura em camadas + driver `mysql2/promise`) e **`frontend/`** (HTML, CSS e JavaScript puro em **MVVM** + **Package by Feature** + **Security by Design**).

## Pastas

```text
sql/
  01_ddl.sql               criação do banco, das tabelas, ALTERs e view vw_peca_indisponivel
  02_dml.sql               INSERT, UPDATE e DELETE com os dados de exemplo
  03_dql.sql               consultas básicas (A1–A3) e avançadas (B1–B6)
  04_testes_restricoes.sql comandos que DEVEM falhar (mostram as restrições funcionando)
backend/
  Dockerfile               imagem Docker non-root (node:22-alpine) para Render/local
  package.json             única dependência: mysql2 (testes nativos com node --test)
  .env.example             modelo de configuração do MySQL, CORS e rate limit
  src/
    domain/                entidades/regras puras (RN01–RN07), enums e erros de domínio
    application/           casos de uso (services) e validadores de entrada
    infrastructure/        repositórios MySQL parametrizados e tradutor de erros SQL
    presentation/          servidor node:http, rotas, controllers e controles de segurança
    config/                carregamento seguro de ambiente e pool transacional ACID
  tests/                   testes unitários e de integração HTTP
frontend/
  Dockerfile               imagem Docker non-root (node:22-alpine) para Render/local
  server.js                servidor estático puro (node:http) com CSP, /health e /config.js
  package.json             zero dependências externas
  public/
    index.html             casca HTML5 responsiva (mobile-first e desktop)
    styles/main.css        CSS puro
    src/
      shared/              httpClient, demoAdapter (RN01–RN07), sanitização XSS, router e UI
      features/            módulos MVVM por feature (agenda, reservas, ocorrencias, clientes, pecas, kits, disponibilidade, cadastros)
  tests/                   testes unitários dos ViewModels e sanitizadores
docker-compose.yml         sobe MySQL 8 (inicializado com 01_ddl.sql e 02_dml.sql), backend e frontend
render.yaml                Blueprint pronta para deploy dos serviços Docker no Render
.github/workflows/         pipeline CI/CD (Gitleaks, Semgrep, Trivy, QA, Docker smoke test e deploy Render)
documentos/                modelagem de negócio, requisitos, projeto de banco, modelo físico e roteiro (PDF e DOCX); histórias de usuário (XLSX)
diagramas/                 BPMN, casos de uso, diagrama de classes (.png, .mdj do StarUML e especificação em .md), DER, modelo lógico e modelo físico
```

## 1. Banco de dados (MySQL 8 / Workbench)

1. Abra `sql/01_ddl.sql` e execute tudo (raio ⚡). Cria o banco `pegue_e_monte`.
2. Abra `sql/02_dml.sql` e execute tudo. Carrega os dados de exemplo.
3. Abra `sql/03_dql.sql` e execute **uma consulta por vez**, com o cursor dentro dela:
   no Workbench 8.0 é **Ctrl+Enter**; no Workbench novo (26.x) é **Ctrl+Shift+Enter**.
   Antes das consultas B, execute as linhas `SET @inicio`, `SET @fim` e `SET @hoje`.
4. (Opcional) `sql/04_testes_restricoes.sql`: execute um comando por vez; os 9 devem dar erro.

## 2. Execução local (Node.js puro ou Docker Compose)

### Opção A — Docker Compose (MySQL + Back-end + Front-end)

```bash
docker compose up --build
```

- Front-end: http://localhost:8080
- Back-end API: http://localhost:3000/health (e `/api/health` para checar o MySQL)

### Opção B — Node.js puro (sem Docker)

Pré-requisito: Node.js 20+.

1. **Back-end**:
   ```bash
   cd backend
   npm install
   # configure backend/.env a partir de backend/.env.example
   npm test
   npm start
   ```
2. **Front-end** (em outro terminal):
   ```bash
   cd frontend
   npm test
   npm start
   ```
   Para conectar ao back-end local diretamente ou usar proxy, defina `BACKEND_INTERNAL_URL=http://localhost:3000` (ou acesse `?demo` para o modo demonstração sem MySQL).

## 3. Deploy no Render + CI/CD

- O arquivo `render.yaml` define os dois serviços Docker (`pegue-e-monte-api` e `pegue-e-monte-web`) com `healthCheckPath: /health`.
- No GitHub Actions (`.github/workflows/ci-cd.yml`), configure os secrets opcionais para deploy automático na `main`:
  - `RENDER_BACKEND_DEPLOY_HOOK_URL` (ou `RENDER_DEPLOY_HOOK_URL`)
  - `RENDER_FRONTEND_DEPLOY_HOOK_URL`
  - `RENDER_API_URL` e `RENDER_WEB_URL` (para verificação pública pós-deploy)
