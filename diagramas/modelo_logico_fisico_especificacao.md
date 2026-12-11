# Especificação Textual — Modelo Conceitual (EER), Lógico e Físico (Pegue e Monte)

Documento alinhado **100%** ao script físico [sql/01_ddl.sql](../sql/01_ddl.sql) (MySQL 8 · `pegue_e_monte`), servindo de referência direta para conferência da **Engenharia Reversa no MySQL Workbench**.

---

## 1. Visão Geral do Banco Físico

| Propriedade | Valor |
|---|---|
| SGBD | MySQL 8 (InnoDB, transações ACID) |
| Schema | `pegue_e_monte` |
| Charset / Collation | `utf8mb4` / `utf8mb4_unicode_ci` |
| Tabelas | **11 tabelas** (`cliente`, `cliente_pf`, `cliente_pj`, `peca`, `kit`, `item_kit`, `reserva`, `item_reserva`, `contrato`, `observacao`, `ocorrencia`) |
| Especialização | **Generalização / Especialização Disjunta e Total** de `cliente` em `cliente_pf` e `cliente_pj` (PK compartilhada via FK — padrão *Table-per-Subclass*) |
| Views | **2 views** (`vw_peca_indisponivel` mantida + `vw_cliente_completo` de apoio à especialização) |
| Chaves Estrangeiras | **12 FKs** com ações `CASCADE`, `RESTRICT` e `SET NULL` explícitas |
| Restrições `CHECK` | **15 CHECKs** (incluindo formatos CPF/CNPJ, datas, estoque, valores e RN06) |

---

## 2. Diagrama Entidade-Relacionamento / Relacional (Mermaid)

```mermaid
erDiagram
    CLIENTE ||--o| CLIENTE_PF : "especializa (PF)"
    CLIENTE ||--o| CLIENTE_PJ : "especializa (PJ)"
    CLIENTE ||--o{ RESERVA : "faz"
    RESERVA ||--|{ ITEM_RESERVA : "contem"
    RESERVA ||--o| CONTRATO : "gera (1:1)"
    RESERVA ||--o{ OBSERVACAO : "possui"
    RESERVA ||--o{ OCORRENCIA : "registra"
    PECA ||--o{ ITEM_RESERVA : "e de"
    KIT |o--o{ ITEM_RESERVA : "veio do (opcional)"
    KIT ||--|{ ITEM_KIT : "compoe"
    PECA ||--o{ ITEM_KIT : "integra"
    PECA ||--o{ OCORRENCIA : "afeta"

    CLIENTE {
        int id_cliente PK
        enum tipo_cliente "PF | PJ"
        varchar nome
        varchar telefone UK
        varchar instagram "NULL"
    }

    CLIENTE_PF {
        int id_cliente PK,FK
        char cpf UK
        date data_nascimento "NULL"
    }

    CLIENTE_PJ {
        int id_cliente PK,FK
        char cnpj UK
        varchar razao_social
        varchar nome_responsavel
    }

    PECA {
        int id_peca PK
        varchar descricao UK
        int quantidade_estoque
    }

    KIT {
        int id_kit PK
        varchar nome UK
    }

    ITEM_KIT {
        int id_kit PK,FK
        int id_peca PK,FK
        int quantidade
    }

    RESERVA {
        int id_reserva PK
        int id_cliente FK
        date data_pedido
        date data_festa
        datetime data_hora_retirada
        datetime data_hora_devolucao
        enum status
    }

    ITEM_RESERVA {
        int id_item_reserva PK
        int id_reserva FK
        int id_peca FK
        int id_kit FK "NULL"
        int quantidade
    }

    CONTRATO {
        int id_contrato PK
        int id_reserva FK,UK
        datetime data_hora_assinatura
        text condicoes
    }

    OBSERVACAO {
        int id_observacao PK
        int id_reserva FK
        datetime data_hora
        enum momento
        varchar texto
    }

    OCORRENCIA {
        int id_ocorrencia PK
        int id_reserva FK
        int id_peca FK
        int quantidade
        enum tipo
        decimal valor_informado
        date data_registro
        boolean resolvida
        date data_resolucao "NULL"
        enum forma_resolucao "NULL"
    }
```

---

## 3. Notação Relacional Completa (Modelo Lógico)

```text
cliente      (PK id_cliente, tipo_cliente, nome, UQ telefone, instagram [NULL])
cliente_pf   (PK FK id_cliente -> cliente, UQ cpf, data_nascimento [NULL])
cliente_pj   (PK FK id_cliente -> cliente, UQ cnpj, razao_social, nome_responsavel)
peca         (PK id_peca, UQ descricao, quantidade_estoque)
kit          (PK id_kit, UQ nome)
item_kit     (PK FK id_kit -> kit, PK FK id_peca -> peca, quantidade)
reserva      (PK id_reserva, FK id_cliente -> cliente, data_pedido, data_festa,
              data_hora_retirada, data_hora_devolucao, status)
item_reserva (PK id_item_reserva, FK id_reserva -> reserva, FK id_peca -> peca,
              FK id_kit -> kit [NULL], quantidade)
contrato     (PK id_contrato, FK UQ id_reserva -> reserva, data_hora_assinatura, condicoes)
observacao   (PK id_observacao, FK id_reserva -> reserva, data_hora, momento, texto)
ocorrencia   (PK id_ocorrencia, FK id_reserva -> reserva, FK id_peca -> peca, quantidade,
              tipo, valor_informado, data_registro, resolvida, data_resolucao [NULL],
              forma_resolucao [NULL])
```

---

## 4. Decisão de Modelagem da Especialização (`cliente` → `cliente_pf` / `cliente_pj`)

- **Domínio:** além de famílias e clientes individuais (*Pessoa Física*), o *Pegue e Monte* atende buffets, cerimonialistas, escolas, igrejas e empresas (*Pessoa Jurídica*) que locam kits e peças para eventos corporativos e comemorativos.
- **Tipo de Especialização:** **Disjunta (`d`) e Total (`t`)** — todo cliente é exclusivamente `PF` ou `PJ`, sinalizado pelo discriminador `cliente.tipo_cliente ENUM('PF', 'PJ') NOT NULL DEFAULT 'PF'`.
- **Estratégia física escolhida (Tabela por Subclasse com PK compartilhada):**
  - Evita colunas esparsas (`NULL`s estruturais de CNPJ/razão social em clientes PF e de CPF/nascimento em clientes PJ), mantendo rigorosamente a **3FN**.
  - Preserva 100% intacta a FK `reserva.id_cliente -> cliente.id_cliente`, sem duplicar tabelas ou quebrar o fluxo principal de reservas, retiradas, devoluções e ocorrências.
  - Garante integridade referencial em `1:0..1` via `PRIMARY KEY (id_cliente)` + `FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente) ON DELETE CASCADE ON UPDATE CASCADE`.

---

## 5. Views Mantidas e Justificativa Arquitetural

1. **`vw_peca_indisponivel` (mantida):**
   - `SELECT id_peca, SUM(quantidade) AS qtd_em_ocorrencia FROM ocorrencia WHERE resolvida = FALSE GROUP BY id_peca;`
   - **Por que manter:** encapsula a regra crítica **RN01 / RN06** (peças em ocorrências abertas ficam bloqueadas para locação). Apoiada pelo índice composto `idx_ocorrencia_aberta (resolvida, id_peca)`, garante uma única definição de indisponibilidade compartilhada entre a aplicação (`app/server.js`) e as consultas analíticas (`sql/03_dql.sql`), evitando divergência de saldo e facilitando a escalabilidade à medida que o histórico de reservas e ocorrências cresce.
2. **`vw_cliente_completo` (adicionada):**
   - Realiza o `LEFT JOIN` entre `cliente`, `cliente_pf` e `cliente_pj`, expondo `documento` (`COALESCE(pf.cpf, pj.cnpj)`) e os demais atributos especializados sem desnormalizar as tabelas físicas.
