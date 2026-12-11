# Dicionário de Dados e Modelo Físico Atualizado · Pegue e Monte

Documentação técnica oficial do modelo físico implementado em **MySQL 8** ([sql/01_ddl.sql](../sql/01_ddl.sql), [sql/02_dml.sql](../sql/02_dml.sql), [sql/03_dql.sql](../sql/03_dql.sql) e [sql/04_testes_restricoes.sql](../sql/04_testes_restricoes.sql)), mantendo compatibilidade integral com as regras de negócio **RN01–RN07** e requisitos **RF01–RF15**.

---

## 1. Resumo da Arquitetura Física

| Item | Definição |
|---|---|
| SGBD | MySQL 8 (motor InnoDB, transações ACID, `ONLY_FULL_GROUP_BY` compatível) |
| Banco (`schema`) | `pegue_e_monte` |
| Charset / Collation | `utf8mb4` / `utf8mb4_unicode_ci` |
| Tabelas | **11 tabelas** (9 originais + 2 subclasses de especialização: `cliente_pf` e `cliente_pj`) |
| Views | **2 views**: `vw_peca_indisponivel` (mantida) e `vw_cliente_completo` (apoio à especialização) |
| Chaves estrangeiras | **12 FKs** (`CASCADE`, `RESTRICT`, `SET NULL`) |
| Restrições `CHECK` | **15 CHECKs** |
| Índices explícitos (`ALTER TABLE`) | `idx_cliente_tipo`, `idx_reserva_periodo`, `idx_reserva_status`, `idx_ocorrencia_aberta` |
| Carga de dados (`02_dml.sql`) | **>= 30 registros em todas as tabelas de entidades** (incluindo superclasse e subclasses) |
| Consultas (`03_dql.sql`) | **26 consultas SQL** (Partes A, B, C, D e E) |
| Testes de restrição (`04_testes_restricoes.sql`) | **13 comandos negativos** comprovando integridade referencial, unicidade, domínios e regras RN06 |

---

## 2. Dicionário de Dados (11 Tabelas)

### 2.1 `cliente` (Superclasse — RF01)
Armazena os dados comuns a todo cliente (Pessoa Física ou Pessoa Jurídica) atendido pelo Pegue e Monte.

| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_cliente` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `tipo_cliente` | `ENUM('PF','PJ')` | Não | `'PF'` | Discriminador da especialização; `INDEX idx_cliente_tipo` |
| `nome` | `VARCHAR(100)` | Não | — | `CHECK (CHAR_LENGTH(TRIM(nome)) > 0)` |
| `telefone` | `VARCHAR(20)` | Não | — | `UNIQUE uq_cliente_telefone` (WhatsApp) |
| `instagram` | `VARCHAR(60)` | Sim | `NULL` | Adicionada via `ALTER TABLE` |

### 2.2 `cliente_pf` (Subclasse Pessoa Física — Especialização de `cliente`)
Estende `cliente` em relacionamento `1:0..1` com chave primária compartilhada.

| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_cliente` | `INT` | Não | — | `PK`, `FK -> cliente(id_cliente)` `ON DELETE CASCADE ON UPDATE CASCADE` |
| `cpf` | `CHAR(14)` | Não | — | `UNIQUE uq_cliente_pf_cpf`, `CHECK` regex `000.000.000-00` |
| `data_nascimento` | `DATE` | Sim | `NULL` | `CHECK (data_nascimento IS NULL OR data_nascimento >= '1900-01-01')` |

### 2.3 `cliente_pj` (Subclasse Pessoa Jurídica — Especialização de `cliente`)
Estende `cliente` em relacionamento `1:0..1` com chave primária compartilhada para buffets, escolas, igrejas, cerimonialistas e empresas.

| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_cliente` | `INT` | Não | — | `PK`, `FK -> cliente(id_cliente)` `ON DELETE CASCADE ON UPDATE CASCADE` |
| `cnpj` | `CHAR(18)` | Não | — | `UNIQUE uq_cliente_pj_cnpj`, `CHECK` regex `00.000.000/0000-00` |
| `razao_social` | `VARCHAR(120)` | Não | — | `CHECK (CHAR_LENGTH(TRIM(razao_social)) > 0)` |
| `nome_responsavel` | `VARCHAR(100)` | Não | — | `CHECK (CHAR_LENGTH(TRIM(nome_responsavel)) > 0)` |

### 2.4 `peca` (RF02)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_peca` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `descricao` | `VARCHAR(150)` | Não | — | `UNIQUE uq_peca_descricao` (ampliada via `ALTER TABLE`) |
| `quantidade_estoque` | `INT` | Não | `0` | `CHECK (quantidade_estoque >= 0)` |

### 2.5 `kit` (RF03)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_kit` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `nome` | `VARCHAR(80)` | Não | — | `UNIQUE uq_kit_nome` |

### 2.6 `item_kit` (Associativa N:M entre `kit` e `peca` — RF03)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_kit` | `INT` | Não | — | `PK`, `FK -> kit(id_kit)` `ON DELETE CASCADE` |
| `id_peca` | `INT` | Não | — | `PK`, `FK -> peca(id_peca)` `ON DELETE RESTRICT` |
| `quantidade` | `INT` | Não | — | `CHECK (quantidade > 0)` |

### 2.7 `reserva` (RF05, RN03, RN07)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_reserva` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `id_cliente` | `INT` | Não | — | `FK -> cliente(id_cliente)` `ON DELETE RESTRICT` |
| `data_pedido` | `DATE` | Não | — | `CHECK (data_pedido <= data_festa)` |
| `data_festa` | `DATE` | Não | — | — |
| `data_hora_retirada` | `DATETIME` | Não | — | `INDEX idx_reserva_periodo (data_hora_retirada, data_hora_devolucao)` |
| `data_hora_devolucao` | `DATETIME` | Não | — | `CHECK (data_hora_devolucao > data_hora_retirada)` |
| `status` | `ENUM('RESERVADA','RETIRADA','DEVOLVIDA','DEVOLVIDA_COM_OCORRENCIA')` | Não | `'RESERVADA'` | `INDEX idx_reserva_status` |

### 2.8 `item_reserva` (Snapshot peça a peça — RF05, RF08, RN02)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_item_reserva` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `id_reserva` | `INT` | Não | — | `FK -> reserva(id_reserva)` `ON DELETE CASCADE` |
| `id_peca` | `INT` | Não | — | `FK -> peca(id_peca)` `ON DELETE RESTRICT` |
| `id_kit` | `INT` | Sim | `NULL` | `FK -> kit(id_kit)` `ON DELETE SET NULL` (`NULL` = peça avulsa) |
| `quantidade` | `INT` | Não | — | `CHECK (quantidade > 0)` |

### 2.9 `contrato` (1:1 com `reserva` — RF09, RN04)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_contrato` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `id_reserva` | `INT` | Não | — | `UNIQUE uq_contrato_reserva`, `FK -> reserva(id_reserva)` `ON DELETE CASCADE` |
| `data_hora_assinatura` | `DATETIME` | Não | — | — |
| `condicoes` | `TEXT` | Não | — | Condições para peças quebradas ou faltando |

### 2.10 `observacao` (RF06)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_observacao` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `id_reserva` | `INT` | Não | — | `FK -> reserva(id_reserva)` `ON DELETE CASCADE` |
| `data_hora` | `DATETIME` | Não | `CURRENT_TIMESTAMP` | — |
| `momento` | `ENUM('ATENDIMENTO','RETIRADA','DEVOLUCAO')` | Não | — | — |
| `texto` | `VARCHAR(500)` | Não | — | — |

### 2.11 `ocorrencia` (RF12–RF15, RN05, RN06)
| Coluna | Tipo | Nulo | Padrão | Restrições / Extra |
|---|---|---|---|---|
| `id_ocorrencia` | `INT` | Não | — | `PK`, `AUTO_INCREMENT` |
| `id_reserva` | `INT` | Não | — | `FK -> reserva(id_reserva)` `ON DELETE CASCADE` |
| `id_peca` | `INT` | Não | — | `FK -> peca(id_peca)` `ON DELETE RESTRICT` |
| `quantidade` | `INT` | Não | — | `CHECK (quantidade > 0)` |
| `tipo` | `ENUM('QUEBRADA','FALTANDO')` | Não | — | — |
| `valor_informado` | `DECIMAL(10,2)` | Não | — | `CHECK (valor_informado >= 0)` |
| `data_registro` | `DATE` | Não | — | — |
| `resolvida` | `BOOLEAN` | Não | `FALSE` | `INDEX idx_ocorrencia_aberta (resolvida, id_peca)` |
| `data_resolucao` | `DATE` | Sim | `NULL` | `CHECK ck_ocorrencia_resolucao` (RN06) |
| `forma_resolucao` | `ENUM('CONSERTADA','REPOSTA')` | Sim | `NULL` | `CHECK ck_ocorrencia_resolucao` e `ck_ocorrencia_forma` (RN06) |

---

## 3. Justificativa Técnica das Views

### 3.1 `vw_peca_indisponivel` (Mantida)
```sql
CREATE VIEW vw_peca_indisponivel AS
SELECT id_peca, SUM(quantidade) AS qtd_em_ocorrencia
FROM ocorrencia
WHERE resolvida = FALSE
GROUP BY id_peca;
```
- **Encapsulamento da regra RN01/RN06:** toda peça devolvida quebrada ou faltando permanece indisponível enquanto `resolvida = FALSE`. Centralizar o somatório em uma `VIEW` impede que a regra seja reescrita de maneiras divergentes nas telas de disponibilidade, estoque, conflitos futuros e relatórios SQL.
- **Escalabilidade e desempenho:** ao crescer o volume histórico de reservas, peças e ocorrências encerradas, o índice composto `idx_ocorrencia_aberta (resolvida, id_peca)` permite ao otimizador do MySQL filtrar rapidamente apenas o subconjunto ativo (`resolvida = FALSE`), mantendo consultas analíticas (como B2, B3, D1 e D3) legíveis e previsíveis.

### 3.2 `vw_cliente_completo` (Nova)
```sql
CREATE VIEW vw_cliente_completo AS
SELECT c.id_cliente, c.tipo_cliente, c.nome, c.telefone, c.instagram,
       COALESCE(pf.cpf, pj.cnpj) AS documento,
       pf.cpf, pf.data_nascimento,
       pj.cnpj, pj.razao_social, pj.nome_responsavel
FROM cliente c
LEFT JOIN cliente_pf pf ON pf.id_cliente = c.id_cliente
LEFT JOIN cliente_pj pj ON pj.id_cliente = c.id_cliente;
```
- **Abstração limpa da especialização:** fornece uma interface tabular única para o back-end (`app/server.js`) e para consultas gerenciais (`03_dql.sql` B4, C4, C5), preservando o modelo físico normalizado na 3FN sem `NULL`s estruturais na tabela `cliente`.

---

## 4. Volumetria Populada (`sql/02_dml.sql`)

| Tabela | Tipo | Registros | Requisito (>= 30 entidades) |
|---|---|---:|---|
| `cliente` | Entidade (Superclasse) | **60** | Atendido (30 PF + 30 PJ) |
| `cliente_pf` | Entidade (Subclasse PF) | **30** | Atendido |
| `cliente_pj` | Entidade (Subclasse PJ) | **30** | Atendido |
| `peca` | Entidade | **32** | Atendido |
| `kit` | Entidade | **30** | Atendido |
| `item_kit` | Associativa N:M | **152** | Volume realista para todos os 30 kits |
| `reserva` | Entidade | **45** | Atendido (10 RESERVADA, 5 RETIRADA, 14 DEVOLVIDA, 16 DEVOLVIDA_COM_OCORRENCIA) |
| `item_reserva` | Entidade Associativa | **237** | Snapshot completo + avulsas |
| `contrato` | Entidade (1:1) | **35** | Atendido (1 para cada reserva retirada/devolvida) |
| `observacao` | Entidade | **36** | Atendido (37 inseridas − 1 duplicada removida via `DELETE`) |
| `ocorrencia` | Entidade | **32** | Atendido (26 resolvidas + 6 em aberto) |

---

## 5. Índice das 26 Consultas (`sql/03_dql.sql`)

- **Parte A (01–05):** Consultas básicas e operacionais — status de reservas, filtro por cliente, lista de separação, catálogo unificado PF/PJ e empresas por segmento.
- **Parte B (06–11):** Consultas avançadas de negócio (B1–B6 preservadas e enriquecidas) — ranking com `RANK() OVER`, disponibilidade por período (`vw_peca_indisponivel`), kits disponíveis (`WITH` + `NOT EXISTS`), ocorrências por cliente PF/PJ (`vw_cliente_completo`), agenda de 15 dias e taxa de ocorrência por kit.
- **Parte C (12–16):** Especialização `cliente_pf` / `cliente_pj` — comparativo PF vs PJ, aniversariantes/cadastro incompleto PF, empresas PJ com reservas ativas ou ocorrências (`EXISTS` + `IN`), clientes sem reserva (`NOT EXISTS`) e clientes acima da média de peças (`AVG` escalar).
- **Parte D (17–21):** Estoque e kits — `RIGHT JOIN peca` (peças exclusivas avulsas), `RIGHT JOIN kit` (kits sem locação), estoque crítico (`vw_peca_indisponivel`, `<=`, `NOT`), peças sem ocorrência (`NOT IN`, `<>`) e peças compartilhadas em múltiplos kits (`MIN`, `MAX`, `AVG`, `HAVING`).
- **Parte E (22–26):** Indicadores gerenciais — estatísticas financeiras de ocorrências (`MIN`, `MAX`, `AVG`, `SUM`, `COUNT`), SLA de resolução em dias (`DATEDIFF`), ocorrências acima da média (`AVG` escalar + `IF`), auditoria contratual RN04 (`NOT`, `<>`, `IS NULL`) e evolução mensal de reservas e observações por momento.
