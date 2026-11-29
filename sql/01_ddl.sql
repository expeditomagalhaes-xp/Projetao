-- =====================================================================
-- PROJETÃO · SISTEMA DE CONTROLE DE RESERVAS · PEGUE E MONTE
-- 01_ddl.sql — DDL: criação e alteração do banco e das tabelas (MySQL 8)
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
-- 2. Tabelas de cadastro (não dependem de outras)
-- ---------------------------------------------------------------------
CREATE TABLE cliente (
  id_cliente     INT           NOT NULL AUTO_INCREMENT,
  nome           VARCHAR(100)  NOT NULL,
  telefone       VARCHAR(20)   NOT NULL,              -- WhatsApp
  CONSTRAINT pk_cliente PRIMARY KEY (id_cliente),
  CONSTRAINT uq_cliente_telefone UNIQUE (telefone)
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

-- Composição do kit: relacionamento N:N entre KIT e PECA com atributo "quantidade"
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

-- 4.3 Índices para as consultas de disponibilidade por período e por status
ALTER TABLE reserva ADD INDEX idx_reserva_periodo (data_hora_retirada, data_hora_devolucao);
ALTER TABLE reserva ADD INDEX idx_reserva_status (status);
ALTER TABLE ocorrencia ADD INDEX idx_ocorrencia_aberta (resolvida, id_peca);

-- ---------------------------------------------------------------------
-- 5. Visão de apoio: quantidade de cada peça presa em ocorrências em aberto
-- ---------------------------------------------------------------------
CREATE VIEW vw_peca_indisponivel AS
SELECT id_peca, SUM(quantidade) AS qtd_em_ocorrencia
FROM ocorrencia
WHERE resolvida = FALSE
GROUP BY id_peca;

SHOW TABLES;
