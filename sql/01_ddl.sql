-- =====================================================================
-- PROJETÃO · SISTEMA DE CONTROLE DE RESERVAS · PEGUE E MONTE
-- 01_ddl.sql — DDL: criação e alteração do banco, tabelas, especialização,
--              índices e views (MySQL 8)
-- =====================================================================

SET NAMES utf8mb4;  -- garante acentos corretos ao rodar o script

-- ---------------------------------------------------------------------
-- 1. Criação do repositório (banco de dados)
-- ---------------------------------------------------------------------
DROP DATABASE IF EXISTS pegue_e_monte;
CREATE DATABASE pegue_e_monte
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;
USE pegue_e_monte;

-- ---------------------------------------------------------------------
-- 2. Tabelas de cadastro (não dependem de outras) e Especialização
-- ---------------------------------------------------------------------
-- Superclasse CLIENTE (Generalização/Especialização disjunta e total: PF ou PJ)
-- Padrão físico adotado: Tabela por Subclasse (Table-per-Subclass) com PK
-- compartilhada via FK em cliente_pf e cliente_pj, preservando 3FN sem colunas
-- esparsas (NULLs estruturais) na superclasse.
CREATE TABLE cliente (
  id_cliente     INT                 NOT NULL AUTO_INCREMENT,
  tipo_cliente   ENUM('PF', 'PJ')    NOT NULL DEFAULT 'PF',   -- discriminador da especialização
  nome           VARCHAR(100)        NOT NULL,                -- nome de atendimento / fantasia
  telefone       VARCHAR(20)         NOT NULL,                -- WhatsApp (único)
  CONSTRAINT pk_cliente PRIMARY KEY (id_cliente),
  CONSTRAINT uq_cliente_telefone UNIQUE (telefone),
  CONSTRAINT ck_cliente_nome CHECK (CHAR_LENGTH(TRIM(nome)) > 0)
);

-- Subclasse CLIENTE_PF: Pessoa Física (festas familiares, aniversários, chás)
-- Chave primária compartilhada (id_cliente) referencia cliente(id_cliente) em 1:0..1
CREATE TABLE cliente_pf (
  id_cliente       INT       NOT NULL,
  cpf              CHAR(14)  NOT NULL,                        -- formato 000.000.000-00
  data_nascimento  DATE      NULL,                            -- opcional (ações de relacionamento)
  CONSTRAINT pk_cliente_pf PRIMARY KEY (id_cliente),
  CONSTRAINT fk_cliente_pf_cliente FOREIGN KEY (id_cliente)
    REFERENCES cliente (id_cliente) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_cliente_pf_cpf UNIQUE (cpf),
  CONSTRAINT ck_cliente_pf_cpf CHECK (cpf REGEXP '^[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}$'),
  CONSTRAINT ck_cliente_pf_nascimento CHECK (data_nascimento IS NULL OR data_nascimento >= '1900-01-01')
);

-- Subclasse CLIENTE_PJ: Pessoa Jurídica (buffets, cerimonialistas, escolas, empresas)
-- Chave primária compartilhada (id_cliente) referencia cliente(id_cliente) em 1:0..1
CREATE TABLE cliente_pj (
  id_cliente        INT           NOT NULL,
  cnpj              CHAR(18)      NOT NULL,                   -- formato 00.000.000/0000-00
  razao_social      VARCHAR(120)  NOT NULL,
  nome_responsavel  VARCHAR(100)  NOT NULL,                   -- responsável pela retirada/contrato
  CONSTRAINT pk_cliente_pj PRIMARY KEY (id_cliente),
  CONSTRAINT fk_cliente_pj_cliente FOREIGN KEY (id_cliente)
    REFERENCES cliente (id_cliente) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_cliente_pj_cnpj UNIQUE (cnpj),
  CONSTRAINT ck_cliente_pj_cnpj CHECK (cnpj REGEXP '^[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}$'),
  CONSTRAINT ck_cliente_pj_razao CHECK (CHAR_LENGTH(TRIM(razao_social)) > 0),
  CONSTRAINT ck_cliente_pj_responsavel CHECK (CHAR_LENGTH(TRIM(nome_responsavel)) > 0)
);

CREATE TABLE peca (
  id_peca             INT           NOT NULL AUTO_INCREMENT,
  descricao           VARCHAR(120)  NOT NULL,
  quantidade_estoque  INT           NOT NULL DEFAULT 0,
  CONSTRAINT pk_peca PRIMARY KEY (id_peca),
  CONSTRAINT uq_peca_descricao UNIQUE (descricao),
  CONSTRAINT ck_peca_estoque CHECK (quantidade_estoque >= 0)
);

CREATE TABLE kit (
  id_kit  INT          NOT NULL AUTO_INCREMENT,
  nome    VARCHAR(80)  NOT NULL,
  CONSTRAINT pk_kit PRIMARY KEY (id_kit),
  CONSTRAINT uq_kit_nome UNIQUE (nome)
);

-- Composição do kit: relacionamento N:M entre KIT e PECA com atributo "quantidade"
CREATE TABLE item_kit (
  id_kit      INT  NOT NULL,
  id_peca     INT  NOT NULL,
  quantidade  INT  NOT NULL,
  CONSTRAINT pk_item_kit PRIMARY KEY (id_kit, id_peca),
  CONSTRAINT fk_item_kit_kit  FOREIGN KEY (id_kit)  REFERENCES kit (id_kit)  ON DELETE CASCADE,
  CONSTRAINT fk_item_kit_peca FOREIGN KEY (id_peca) REFERENCES peca (id_peca) ON DELETE RESTRICT,
  CONSTRAINT ck_item_kit_qtd CHECK (quantidade > 0)
);

-- ---------------------------------------------------------------------
-- 3. Reserva e tabelas que dependem dela
-- ---------------------------------------------------------------------
CREATE TABLE reserva (
  id_reserva            INT       NOT NULL AUTO_INCREMENT,   -- número da reserva (RN07)
  id_cliente            INT       NOT NULL,
  data_pedido           DATE      NOT NULL,
  data_festa            DATE      NOT NULL,
  data_hora_retirada    DATETIME  NOT NULL,
  data_hora_devolucao   DATETIME  NOT NULL,
  status                ENUM('RESERVADA','RETIRADA','DEVOLVIDA','DEVOLVIDA_COM_OCORRENCIA')
                                  NOT NULL DEFAULT 'RESERVADA',
  CONSTRAINT pk_reserva PRIMARY KEY (id_reserva),
  CONSTRAINT fk_reserva_cliente FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente) ON DELETE RESTRICT,
  CONSTRAINT ck_reserva_periodo CHECK (data_hora_devolucao > data_hora_retirada),
  CONSTRAINT ck_reserva_pedido  CHECK (data_pedido <= data_festa)
);

-- Lista de reserva: cada linha é uma peça; id_kit indica o kit de origem (NULL = peça avulsa) — RN02
CREATE TABLE item_reserva (
  id_item_reserva  INT  NOT NULL AUTO_INCREMENT,
  id_reserva       INT  NOT NULL,
  id_peca          INT  NOT NULL,
  id_kit           INT  NULL,
  quantidade       INT  NOT NULL,
  CONSTRAINT pk_item_reserva PRIMARY KEY (id_item_reserva),
  CONSTRAINT fk_item_reserva_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva) ON DELETE CASCADE,
  CONSTRAINT fk_item_reserva_peca    FOREIGN KEY (id_peca)    REFERENCES peca (id_peca)       ON DELETE RESTRICT,
  CONSTRAINT fk_item_reserva_kit     FOREIGN KEY (id_kit)     REFERENCES kit (id_kit)         ON DELETE SET NULL,
  CONSTRAINT ck_item_reserva_qtd CHECK (quantidade > 0)
);

-- Contrato: relacionamento 1:1 com RESERVA (UNIQUE na FK garante no máximo um contrato por reserva)
CREATE TABLE contrato (
  id_contrato           INT       NOT NULL AUTO_INCREMENT,
  id_reserva            INT       NOT NULL,
  data_hora_assinatura  DATETIME  NOT NULL,
  condicoes             TEXT      NOT NULL,
  CONSTRAINT pk_contrato PRIMARY KEY (id_contrato),
  CONSTRAINT uq_contrato_reserva UNIQUE (id_reserva),
  CONSTRAINT fk_contrato_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva) ON DELETE CASCADE
);

CREATE TABLE observacao (
  id_observacao  INT           NOT NULL AUTO_INCREMENT,
  id_reserva     INT           NOT NULL,
  data_hora      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  momento        ENUM('ATENDIMENTO','RETIRADA','DEVOLUCAO') NOT NULL,
  texto          VARCHAR(500)  NOT NULL,
  CONSTRAINT pk_observacao PRIMARY KEY (id_observacao),
  CONSTRAINT fk_observacao_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva) ON DELETE CASCADE
);

CREATE TABLE ocorrencia (
  id_ocorrencia    INT            NOT NULL AUTO_INCREMENT,
  id_reserva       INT            NOT NULL,
  id_peca          INT            NOT NULL,
  quantidade       INT            NOT NULL,
  tipo             ENUM('QUEBRADA','FALTANDO') NOT NULL,
  valor_informado  DECIMAL(10,2)  NOT NULL,
  data_registro    DATE           NOT NULL,
  resolvida        BOOLEAN        NOT NULL DEFAULT FALSE,
  data_resolucao   DATE           NULL,
  forma_resolucao  ENUM('CONSERTADA','REPOSTA') NULL,   -- RF14 / RF15
  CONSTRAINT pk_ocorrencia PRIMARY KEY (id_ocorrencia),
  CONSTRAINT fk_ocorrencia_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva) ON DELETE CASCADE,
  CONSTRAINT fk_ocorrencia_peca    FOREIGN KEY (id_peca)    REFERENCES peca (id_peca)       ON DELETE RESTRICT,
  CONSTRAINT ck_ocorrencia_qtd   CHECK (quantidade > 0),
  CONSTRAINT ck_ocorrencia_valor CHECK (valor_informado >= 0),
  -- resolvida, data_resolucao e forma_resolucao andam juntas (RN06)
  CONSTRAINT ck_ocorrencia_resolucao CHECK (
    (resolvida = FALSE AND data_resolucao IS NULL     AND forma_resolucao IS NULL) OR
    (resolvida = TRUE  AND data_resolucao IS NOT NULL AND forma_resolucao IS NOT NULL)),
  -- RN06: só peça quebrada pode ser consertada; a que faltou só pode ser reposta
  CONSTRAINT ck_ocorrencia_forma CHECK (forma_resolucao IS NULL OR forma_resolucao = 'REPOSTA' OR tipo = 'QUEBRADA')
);

-- ---------------------------------------------------------------------
-- 4. Alterações (ALTER) — ajustes feitos depois da criação
-- ---------------------------------------------------------------------
-- 4.1 O cliente também chega pelo Instagram: guardar o perfil (opcional)
ALTER TABLE cliente ADD COLUMN instagram VARCHAR(60) NULL AFTER telefone;

-- 4.2 Descrições de peças maiores do que o previsto
ALTER TABLE peca MODIFY COLUMN descricao VARCHAR(150) NOT NULL;

-- 4.3 Índices para consultas de disponibilidade, filtros operacionais e especialização
ALTER TABLE cliente ADD INDEX idx_cliente_tipo (tipo_cliente);
ALTER TABLE reserva ADD INDEX idx_reserva_periodo (data_hora_retirada, data_hora_devolucao);
ALTER TABLE reserva ADD INDEX idx_reserva_status (status);
ALTER TABLE ocorrencia ADD INDEX idx_ocorrencia_aberta (resolvida, id_peca);

-- ---------------------------------------------------------------------
-- 5. Visões de apoio (VIEWS) — encapsulamento de regras e escalabilidade
-- ---------------------------------------------------------------------
-- 5.1 vw_peca_indisponivel (MANTIDA):
-- Justificativa técnica:
--   Encapsula a regra de negócio RN01/RN06 (unidades presas em ocorrências em aberto,
--   com resolvida = FALSE), funcionando como fonte única de verdade para o cálculo de
--   disponibilidade de peças e kits. Com o crescimento do volume de reservas, peças e
--   ocorrências históricas, centralizar essa agregação em uma VIEW apoiada pelo índice
--   composto idx_ocorrencia_aberta (resolvida, id_peca) elimina duplicação de lógica
--   entre a aplicação (Node.js) e as consultas analíticas (03_dql.sql), reduz risco de
--   divergência de saldo e facilita a evolução/manutenção do banco.
CREATE VIEW vw_peca_indisponivel AS
SELECT id_peca, SUM(quantidade) AS qtd_em_ocorrencia
FROM ocorrencia
WHERE resolvida = FALSE
GROUP BY id_peca;

-- 5.2 vw_cliente_completo (NOVA):
-- Justificativa técnica:
--   Unifica a leitura da superclasse cliente com suas subclasses especializadas
--   cliente_pf e cliente_pj (PK compartilhada via FK), expondo de forma transparente
--   o documento (CPF ou CNPJ) e os atributos específicos sem quebrar a normalização (3FN)
--   das tabelas físicas. Simplifica relatórios, consultas gerenciais e os endpoints da API.
CREATE VIEW vw_cliente_completo AS
SELECT c.id_cliente,
       c.tipo_cliente,
       c.nome,
       c.telefone,
       c.instagram,
       COALESCE(pf.cpf, pj.cnpj) AS documento,
       pf.cpf,
       pf.data_nascimento,
       pj.cnpj,
       pj.razao_social,
       pj.nome_responsavel
FROM cliente c
LEFT JOIN cliente_pf pf ON pf.id_cliente = c.id_cliente
LEFT JOIN cliente_pj pj ON pj.id_cliente = c.id_cliente;

SHOW TABLES;
