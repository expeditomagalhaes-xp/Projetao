pegue_e_montepegue_e_montepegue_e_montepegue_e_montepegue_e_monte-- =====================================================================
-- PROJETÃO · PEGUE E MONTE
-- 03_dql.sql — DQL: 26 consultas SQL (Partes A, B, C, D e E)
-- Rodar depois do 01_ddl.sql e do 02_dml.sql
-- Compatível com MySQL 8 (ONLY_FULL_GROUP_BY habilitado)
-- =====================================================================
USE pegue_e_monte;

SET NAMES utf8mb4;  -- garante acentos corretos ao rodar o script

-- Parâmetros usados nas consultas (execute estas 3 linhas antes das consultas)
SET @inicio = '2026-12-12 15:00:00';   -- início do período pedido pelo cliente
SET @fim    = '2026-12-14 18:00:00';   -- fim do período
SET @hoje   = '2026-12-06';            -- "hoje" fixo para o resultado não mudar com a data real

-- =====================================================================
-- PARTE A — Consultas básicas e operacionais (01 a 05)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Consulta 01 (A1) · Quantidade de reservas por status (RF07)
-- Conceitos: função de agregação COUNT, GROUP BY, ORDER BY
-- ---------------------------------------------------------------------
SELECT status, COUNT(*) AS quantidade
FROM reserva
GROUP BY status
ORDER BY quantidade DESC;

-- ---------------------------------------------------------------------
-- Consulta 02 (A2) · Reservas de cliente por prefixo de nome (RF07)
-- Conceitos: INNER JOIN, operador LIKE, ORDER BY DESC
-- ---------------------------------------------------------------------
SELECT r.id_reserva, c.nome AS cliente, c.tipo_cliente, r.data_festa, r.status
FROM reserva r
INNER JOIN cliente c ON c.id_cliente = r.id_cliente
WHERE c.nome LIKE 'Mariana%'
ORDER BY r.data_festa DESC;

-- ---------------------------------------------------------------------
-- Consulta 03 (A3) · Lista de reserva para separar o material (RF08) — reserva 9
-- Conceitos: INNER JOIN, LEFT JOIN, COALESCE, operador relacional =
-- ---------------------------------------------------------------------
SELECT p.descricao AS peca,
       COALESCE(k.nome, 'Avulsa') AS origem,
       ir.quantidade
FROM item_reserva ir
INNER JOIN peca p ON p.id_peca = ir.id_peca
LEFT JOIN kit k   ON k.id_kit  = ir.id_kit
WHERE ir.id_reserva = 9
ORDER BY origem, peca;

-- ---------------------------------------------------------------------
-- Consulta 04 (A4) · Catálogo completo de clientes (Especialização PF e PJ)
-- Conceitos: LEFT JOIN múltiplo com especialização (cliente_pf/cliente_pj),
--            CASE WHEN, COALESCE, IS NULL / IS NOT NULL
-- ---------------------------------------------------------------------
SELECT c.id_cliente,
       c.nome,
       CASE c.tipo_cliente
         WHEN 'PF' THEN 'Pessoa Física'
         WHEN 'PJ' THEN 'Pessoa Jurídica'
       END AS perfil,
       COALESCE(pf.cpf, pj.cnpj) AS documento,
       COALESCE(pj.razao_social, '—') AS razao_social,
       COALESCE(pj.nome_responsavel, c.nome) AS responsavel_contato,
       c.telefone,
       CASE WHEN c.instagram IS NULL THEN 'Somente WhatsApp' ELSE c.instagram END AS canal_instagram
FROM cliente c
LEFT JOIN cliente_pf pf ON pf.id_cliente = c.id_cliente
LEFT JOIN cliente_pj pj ON pj.id_cliente = c.id_cliente
ORDER BY c.tipo_cliente, c.nome;

-- ---------------------------------------------------------------------
-- Consulta 05 (A5) · Empresas (PJ) com filtro por segmento e canal Instagram
-- Conceitos: INNER JOIN com cliente_pj, operadores AND, OR, LIKE, função IF()
-- ---------------------------------------------------------------------
SELECT c.id_cliente,
       c.nome AS nome_fantasia,
       pj.razao_social,
       pj.cnpj,
       pj.nome_responsavel,
       c.telefone,
       IF(c.instagram IS NOT NULL, 'Ativo no Instagram', 'Sem Instagram cadastrado') AS presenca_social
FROM cliente c
INNER JOIN cliente_pj pj ON pj.id_cliente = c.id_cliente
WHERE (pj.razao_social LIKE '%Eventos%' OR pj.razao_social LIKE '%Buffet%' OR pj.razao_social LIKE '%Festas%')
  AND c.telefone LIKE '(81)%'
ORDER BY c.nome;

-- =====================================================================
-- PARTE B — Consultas avançadas de negócio (06 a 11 · uma por integrante)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Consulta 06 (B1) · Integrante 1 · Ranking das peças mais alugadas no trimestre
-- Conceitos: INNER JOIN, IN, BETWEEN, GROUP BY, HAVING, >=, SUM, COUNT(DISTINCT),
--            tabela derivada no FROM, função de janela RANK() OVER, LIMIT
-- ---------------------------------------------------------------------
SELECT RANK() OVER (ORDER BY t.unidades_alugadas DESC) AS posicao,
       t.peca, t.unidades_alugadas, t.reservas
FROM (
  SELECT p.descricao                   AS peca,
         SUM(ir.quantidade)            AS unidades_alugadas,
         COUNT(DISTINCT ir.id_reserva) AS reservas
  FROM item_reserva ir
  INNER JOIN reserva r ON r.id_reserva = ir.id_reserva
  INNER JOIN peca p    ON p.id_peca    = ir.id_peca
  WHERE r.status IN ('RETIRADA', 'DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA')
    AND r.data_festa BETWEEN '2026-10-01' AND '2026-12-31'
  GROUP BY p.id_peca, p.descricao
  HAVING SUM(ir.quantidade) >= 2
) AS t
ORDER BY posicao, t.peca
LIMIT 10;

-- ---------------------------------------------------------------------
-- Consulta 07 (B2) · Integrante 2 · Disponibilidade de cada peça no período (RF04 / RN01)
-- Conceitos: subconsulta correlacionada, tabela derivada no FROM, LEFT JOIN com
--            VIEW vw_peca_indisponivel, COALESCE, <, >, <=, =, CASE WHEN
-- ---------------------------------------------------------------------
SELECT d.descricao AS peca, d.quantidade_estoque AS estoque, d.reservada, d.em_ocorrencia,
       d.quantidade_estoque - d.reservada - d.em_ocorrencia AS livre,
       CASE
         WHEN d.quantidade_estoque - d.reservada - d.em_ocorrencia <= 0 THEN 'SEM SALDO'
         WHEN d.quantidade_estoque - d.reservada - d.em_ocorrencia = 1  THEN 'ÚLTIMA UNIDADE'
         ELSE 'DISPONÍVEL'
       END AS situacao
FROM (
  SELECT p.id_peca, p.descricao, p.quantidade_estoque,
         COALESCE((SELECT SUM(ir.quantidade)
                   FROM item_reserva ir
                   INNER JOIN reserva r ON r.id_reserva = ir.id_reserva
                   WHERE ir.id_peca = p.id_peca                       -- correlacionada
                     AND r.status IN ('RESERVADA', 'RETIRADA')
                     AND r.data_hora_retirada  < @fim                  -- os períodos
                     AND r.data_hora_devolucao > @inicio), 0) AS reservada, -- se sobrepõem
         COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia
  FROM peca p
  LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
) AS d
ORDER BY livre, peca;

-- ---------------------------------------------------------------------
-- Consulta 08 (B3) · Integrante 3 · Quais kits podem ser oferecidos no período? (RF04 / RN01)
-- Conceitos: CTE (WITH), VIEW vw_peca_indisponivel, NOT EXISTS, LEFT JOIN,
--            GROUP_CONCAT, COALESCE, <, CASE WHEN
-- ---------------------------------------------------------------------
WITH saldo AS (
  SELECT p.id_peca, p.descricao,
         p.quantidade_estoque
         - COALESCE((SELECT SUM(ir.quantidade)
                     FROM item_reserva ir
                     INNER JOIN reserva r ON r.id_reserva = ir.id_reserva
                     WHERE ir.id_peca = p.id_peca
                       AND r.status IN ('RESERVADA', 'RETIRADA')
                       AND r.data_hora_retirada < @fim
                       AND r.data_hora_devolucao > @inicio), 0)
         - COALESCE(v.qtd_em_ocorrencia, 0) AS livre
  FROM peca p
  LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
)
SELECT k.nome AS kit,
       CASE WHEN NOT EXISTS (SELECT 1
                             FROM item_kit ik
                             INNER JOIN saldo s ON s.id_peca = ik.id_peca
                             WHERE ik.id_kit = k.id_kit
                               AND s.livre < ik.quantidade)
            THEN 'PODE OFERECER' ELSE 'INDISPONÍVEL' END AS situacao,
       COALESCE(GROUP_CONCAT(CONCAT(s.descricao, ' (precisa ', ik.quantidade, ', livre ', s.livre, ')')
                             ORDER BY s.descricao SEPARATOR '; '), '—') AS pecas_que_faltam
FROM kit k
LEFT JOIN item_kit ik ON ik.id_kit = k.id_kit
LEFT JOIN saldo s     ON s.id_peca = ik.id_peca AND s.livre < ik.quantidade
GROUP BY k.id_kit, k.nome
ORDER BY situacao DESC, kit;

-- ---------------------------------------------------------------------
-- Consulta 09 (B4) · Integrante 4 · Histórico de ocorrências por cliente PF/PJ (RF13)
-- Conceitos: JOIN múltiplo (VIEW vw_cliente_completo + reserva + ocorrencia + peca),
--            COUNT, SUM, CASE WHEN em agregação, GROUP_CONCAT DISTINCT, HAVING, >
-- ---------------------------------------------------------------------
SELECT vc.nome                                          AS cliente,
       vc.tipo_cliente                                  AS perfil,
       vc.documento,
       COUNT(o.id_ocorrencia)                           AS ocorrencias,
       SUM(o.quantidade)                                AS pecas_afetadas,
       SUM(o.valor_informado)                           AS valor_total_informado,
       SUM(CASE WHEN o.resolvida THEN 0 ELSE 1 END)     AS em_aberto,
       GROUP_CONCAT(DISTINCT CONCAT(p.descricao, ' - ', LOWER(o.tipo))
                    ORDER BY p.descricao SEPARATOR '; ') AS pecas
FROM vw_cliente_completo vc
INNER JOIN reserva r    ON r.id_cliente = vc.id_cliente
INNER JOIN ocorrencia o ON o.id_reserva = r.id_reserva
INNER JOIN peca p       ON p.id_peca    = o.id_peca
GROUP BY vc.id_cliente, vc.nome, vc.tipo_cliente, vc.documento
HAVING SUM(o.valor_informado) > 0
ORDER BY valor_total_informado DESC, cliente;

-- ---------------------------------------------------------------------
-- Consulta 10 (B5) · Integrante 5 · Agenda de retiradas dos próximos 15 dias
-- Conceitos: LEFT JOIN com contrato e tabela derivada no FROM, subconsulta
--            escalar no SELECT, BETWEEN com DATE_ADD, DATEDIFF, IS NULL, COALESCE, CASE WHEN
-- ---------------------------------------------------------------------
SELECT r.id_reserva                                      AS reserva,
       c.nome                                            AS cliente,
       c.tipo_cliente                                    AS perfil,
       c.telefone,
       DATE_FORMAT(r.data_hora_retirada, '%d/%m %H:%i')  AS retirada,
       DATEDIFF(DATE(r.data_hora_retirada), @hoje)       AS dias_ate_retirada,
       COALESCE(k.kits, 'Somente peças avulsas')         AS kits,
       (SELECT SUM(ir.quantidade) FROM item_reserva ir
        WHERE ir.id_reserva = r.id_reserva)              AS total_pecas,
       CASE WHEN ct.id_contrato IS NULL THEN 'Contrato a firmar na retirada'
            ELSE 'Contrato firmado' END                  AS contrato
FROM reserva r
INNER JOIN cliente c  ON c.id_cliente  = r.id_cliente
LEFT JOIN contrato ct ON ct.id_reserva = r.id_reserva
LEFT JOIN (SELECT ir.id_reserva,
                  GROUP_CONCAT(DISTINCT kt.nome SEPARATOR ', ') AS kits
           FROM item_reserva ir
           INNER JOIN kit kt ON kt.id_kit = ir.id_kit
           GROUP BY ir.id_reserva) AS k ON k.id_reserva = r.id_reserva
WHERE r.status = 'RESERVADA'
  AND r.data_hora_retirada BETWEEN @hoje AND DATE_ADD(@hoje, INTERVAL 15 DAY)
ORDER BY r.data_hora_retirada;

-- ---------------------------------------------------------------------
-- Consulta 11 (B6) · Integrante 6 · Taxa de ocorrência por kit (aluguéis encerrados)
-- Conceitos: CTE com dois blocos, LEFT JOIN, COUNT, SUM booleano, NULLIF,
--            ROUND, COALESCE, IS NOT NULL, IN
-- ---------------------------------------------------------------------
WITH alugueis_encerrados AS (
  SELECT DISTINCT ir.id_kit, r.id_reserva, r.status
  FROM item_reserva ir
  INNER JOIN reserva r ON r.id_reserva = ir.id_reserva
  WHERE ir.id_kit IS NOT NULL
    AND r.status IN ('DEVOLVIDA', 'DEVOLVIDA_COM_OCORRENCIA')
),
valor_por_kit AS (
  SELECT ir.id_kit, SUM(o.valor_informado) AS valor
  FROM ocorrencia o
  INNER JOIN item_reserva ir ON ir.id_reserva = o.id_reserva AND ir.id_peca = o.id_peca
  WHERE ir.id_kit IS NOT NULL
  GROUP BY ir.id_kit
)
SELECT k.nome                                                   AS kit,
       COUNT(a.id_reserva)                                      AS alugueis_encerrados,
       COALESCE(SUM(a.status = 'DEVOLVIDA_COM_OCORRENCIA'), 0)  AS com_ocorrencia,
       COALESCE(ROUND(100 * SUM(a.status = 'DEVOLVIDA_COM_OCORRENCIA')
                      / NULLIF(COUNT(a.id_reserva), 0), 1), 0) AS taxa_ocorrencia_pct,
       COALESCE(v.valor, 0)                                     AS valor_ocorrencias
FROM kit k
LEFT JOIN alugueis_encerrados a ON a.id_kit = k.id_kit
LEFT JOIN valor_por_kit v       ON v.id_kit = k.id_kit
GROUP BY k.id_kit, k.nome, v.valor
ORDER BY taxa_ocorrencia_pct DESC, alugueis_encerrados DESC, kit;

-- =====================================================================
-- PARTE C — Especialização cliente_pf / cliente_pj e Perfil de Clientes (12 a 16)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Consulta 12 (C1) · Comparativo operacional entre clientes PF e PJ
-- Conceitos: INNER JOIN, LEFT JOIN com especialização, COUNT, SUM, AVG,
--            ROUND, GROUP BY, HAVING
-- ---------------------------------------------------------------------
SELECT c.tipo_cliente                                                  AS perfil,
       COUNT(DISTINCT c.id_cliente)                                    AS clientes_com_reserva,
       COUNT(DISTINCT r.id_reserva)                                    AS total_reservas,
       COALESCE(SUM(t_itens.qtd_pecas), 0)                             AS total_pecas_locadas,
       ROUND(AVG(t_itens.qtd_pecas), 2)                                AS media_pecas_por_reserva,
       COUNT(DISTINCT o.id_ocorrencia)                                 AS total_ocorrencias,
       COALESCE(SUM(o.valor_informado), 0)                             AS soma_valores_ocorrencia
FROM cliente c
INNER JOIN reserva r ON r.id_cliente = c.id_cliente
INNER JOIN (
  SELECT id_reserva, SUM(quantidade) AS qtd_pecas
  FROM item_reserva
  GROUP BY id_reserva
) AS t_itens ON t_itens.id_reserva = r.id_reserva
LEFT JOIN ocorrencia o ON o.id_reserva = r.id_reserva
GROUP BY c.tipo_cliente
HAVING COUNT(DISTINCT r.id_reserva) >= 1
ORDER BY total_reservas DESC;

-- ---------------------------------------------------------------------
-- Consulta 13 (C2) · Clientes PF aniversariantes de dezembro ou sem data de nascimento
-- Conceitos: INNER JOIN cliente_pf, operadores OR, BETWEEN, IS NULL, função IF()
-- ---------------------------------------------------------------------
SELECT c.id_cliente,
       c.nome,
       pf.cpf,
       pf.data_nascimento,
       c.telefone,
       IF(pf.data_nascimento IS NULL,
          'Completar data de nascimento no próximo atendimento',
          CONCAT('Aniversariante de dezembro (dia ', DAY(pf.data_nascimento), ')')) AS acao_relacionamento
FROM cliente c
INNER JOIN cliente_pf pf ON pf.id_cliente = c.id_cliente
WHERE pf.data_nascimento IS NULL
   OR MONTH(pf.data_nascimento) BETWEEN 12 AND 12
ORDER BY pf.data_nascimento IS NULL, DAY(pf.data_nascimento), c.nome;

-- ---------------------------------------------------------------------
-- Consulta 14 (C3) · Empresas (PJ) com reservas ativas ou ocorrências registradas
-- Conceitos: INNER JOIN cliente_pj, subquery com EXISTS, subquery com IN,
--            operadores lógicos AND, OR
-- ---------------------------------------------------------------------
SELECT c.id_cliente,
       c.nome AS nome_fantasia,
       pj.razao_social,
       pj.cnpj,
       pj.nome_responsavel,
       COUNT(r.id_reserva) AS total_reservas_empresa
FROM cliente c
INNER JOIN cliente_pj pj ON pj.id_cliente = c.id_cliente
INNER JOIN reserva r     ON r.id_cliente  = c.id_cliente
WHERE c.id_cliente IN (
        SELECT id_cliente
        FROM reserva
        WHERE status IN ('RESERVADA', 'RETIRADA')
      )
   OR EXISTS (
        SELECT 1
        FROM reserva r2
        INNER JOIN ocorrencia o ON o.id_reserva = r2.id_reserva
        WHERE r2.id_cliente = c.id_cliente
          AND o.valor_informado >= 50.00
      )
GROUP BY c.id_cliente, c.nome, pj.razao_social, pj.cnpj, pj.nome_responsavel
ORDER BY total_reservas_empresa DESC, c.nome;

-- ---------------------------------------------------------------------
-- Consulta 15 (C4) · Clientes cadastrados (PF e PJ) que nunca fizeram reserva
-- Conceitos: VIEW vw_cliente_completo, subquery correlacionada com NOT EXISTS
-- ---------------------------------------------------------------------
SELECT vc.id_cliente,
       vc.tipo_cliente,
       vc.nome,
       vc.documento,
       vc.telefone,
       COALESCE(vc.instagram, 'Sem Instagram') AS instagram
FROM vw_cliente_completo vc
WHERE NOT EXISTS (
  SELECT 1
  FROM reserva r
  WHERE r.id_cliente = vc.id_cliente
)
ORDER BY vc.tipo_cliente, vc.nome;

-- ---------------------------------------------------------------------
-- Consulta 16 (C5) · Clientes com média de peças por reserva acima da média geral
-- Conceitos: VIEW vw_cliente_completo, subquery escalar no WHERE/HAVING com AVG,
--            COUNT, SUM, GROUP BY, HAVING, >=, >
-- ---------------------------------------------------------------------
SELECT vc.id_cliente,
       vc.nome,
       vc.tipo_cliente,
       COUNT(DISTINCT r.id_reserva) AS qtd_reservas,
       SUM(ir.quantidade)           AS total_pecas,
       ROUND(SUM(ir.quantidade) / COUNT(DISTINCT r.id_reserva), 2) AS media_pecas_cliente
FROM vw_cliente_completo vc
INNER JOIN reserva r       ON r.id_cliente = vc.id_cliente
INNER JOIN item_reserva ir ON ir.id_reserva = r.id_reserva
GROUP BY vc.id_cliente, vc.nome, vc.tipo_cliente
HAVING (SUM(ir.quantidade) / COUNT(DISTINCT r.id_reserva)) > (
  SELECT AVG(sub.total_por_reserva)
  FROM (
    SELECT id_reserva, SUM(quantidade) AS total_por_reserva
    FROM item_reserva
    GROUP BY id_reserva
  ) AS sub
)
ORDER BY media_pecas_cliente DESC, vc.nome;

-- =====================================================================
-- PARTE D — Estoque, Kits, RIGHT JOIN e Operadores Relacionais/Lógicos (17 a 21)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Consulta 17 (D1) · Cobertura de todas as peças em kits (incluindo exclusivas avulsas)
-- Conceitos: RIGHT JOIN com peca, LEFT JOIN com VIEW vw_peca_indisponivel,
--            COUNT, COALESCE, CASE WHEN, =
-- ---------------------------------------------------------------------
SELECT p.id_peca,
       p.descricao AS peca,
       p.quantidade_estoque,
       COALESCE(v.qtd_em_ocorrencia, 0) AS em_ocorrencia,
       COUNT(ik.id_kit) AS kits_vinculados,
       CASE
         WHEN COUNT(ik.id_kit) = 0 THEN 'Exclusiva avulsa'
         WHEN COUNT(ik.id_kit) = 1 THEN 'Exclusiva de 1 kit'
         ELSE 'Compartilhada em múltiplos kits'
       END AS classificacao_uso
FROM item_kit ik
RIGHT JOIN peca p                ON p.id_peca = ik.id_peca
LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
GROUP BY p.id_peca, p.descricao, p.quantidade_estoque, v.qtd_em_ocorrencia
ORDER BY kits_vinculados ASC, p.descricao;

-- ---------------------------------------------------------------------
-- Consulta 18 (D2) · Auditoria comercial de todos os kits (evidencia kits sem locação)
-- Conceitos: RIGHT JOIN com kit, COUNT(DISTINCT), SUM, COALESCE, função IF()
-- ---------------------------------------------------------------------
SELECT k.id_kit,
       k.nome AS kit,
       COUNT(DISTINCT ir.id_reserva) AS reservas_realizadas,
       COALESCE(SUM(ir.quantidade), 0) AS unidades_movimentadas,
       IF(COUNT(DISTINCT ir.id_reserva) = 0, 'Sem locação ainda — divulgar', 'Kit com giro') AS status_comercial
FROM item_reserva ir
RIGHT JOIN kit k ON k.id_kit = ir.id_kit
GROUP BY k.id_kit, k.nome
ORDER BY reservas_realizadas ASC, k.nome;

-- ---------------------------------------------------------------------
-- Consulta 19 (D3) · Peças críticas: estoque baixo ou retenção em ocorrências abertas
-- Conceitos: VIEW vw_peca_indisponivel, operadores relacionais <=, >, >=,
--            operadores lógicos OR, AND, NOT, CASE WHEN
-- ---------------------------------------------------------------------
SELECT p.id_peca,
       p.descricao AS peca,
       p.quantidade_estoque,
       COALESCE(v.qtd_em_ocorrencia, 0) AS qtd_bloqueada,
       p.quantidade_estoque - COALESCE(v.qtd_em_ocorrencia, 0) AS saldo_operacional,
       CASE
         WHEN p.quantidade_estoque <= 2 THEN 'Estoque reduzido (<= 2)'
         WHEN COALESCE(v.qtd_em_ocorrencia, 0) >= 2 THEN 'Múltiplas unidades retidas'
         ELSE 'Retenção unitária em aberto'
       END AS motivo_alerta
FROM peca p
LEFT JOIN vw_peca_indisponivel v ON v.id_peca = p.id_peca
WHERE (p.quantidade_estoque <= 2 OR COALESCE(v.qtd_em_ocorrencia, 0) > 0)
  AND NOT (p.quantidade_estoque = 0 AND COALESCE(v.qtd_em_ocorrencia, 0) = 0)
ORDER BY saldo_operacional ASC, qtd_bloqueada DESC, p.descricao;

-- ---------------------------------------------------------------------
-- Consulta 20 (D4) · Peças com estoque ativo que nunca registraram ocorrência
-- Conceitos: subquery com NOT IN, operadores relacionais <> e >, IS NOT NULL
-- ---------------------------------------------------------------------
SELECT p.id_peca,
       p.descricao AS peca,
       p.quantidade_estoque
FROM peca p
WHERE p.quantidade_estoque <> 0
  AND p.id_peca NOT IN (
    SELECT DISTINCT o.id_peca
    FROM ocorrencia o
    WHERE o.id_peca IS NOT NULL
  )
ORDER BY p.quantidade_estoque DESC, p.descricao;

-- ---------------------------------------------------------------------
-- Consulta 21 (D5) · Peças compartilhadas entre múltiplos kits (risco de gargalo)
-- Conceitos: INNER JOIN, GROUP BY, HAVING, COUNT(DISTINCT), MIN, MAX, AVG, >=
-- ---------------------------------------------------------------------
SELECT p.id_peca,
       p.descricao AS peca,
       p.quantidade_estoque,
       COUNT(DISTINCT ik.id_kit) AS qtd_kits,
       MIN(ik.quantidade)        AS min_por_kit,
       MAX(ik.quantidade)        AS max_por_kit,
       ROUND(AVG(ik.quantidade), 2) AS media_por_kit,
       GROUP_CONCAT(k.nome ORDER BY k.nome SEPARATOR ', ') AS kits
FROM peca p
INNER JOIN item_kit ik ON ik.id_peca = p.id_peca
INNER JOIN kit k       ON k.id_kit   = ik.id_kit
GROUP BY p.id_peca, p.descricao, p.quantidade_estoque
HAVING COUNT(DISTINCT ik.id_kit) >= 2
ORDER BY qtd_kits DESC, p.quantidade_estoque ASC, p.descricao;

-- =====================================================================
-- PARTE E — Ocorrências, Contratos, Observações e Indicadores (22 a 26)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Consulta 22 (E1) · Estatísticas financeiras das ocorrências por tipo e resolução
-- Conceitos: COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING, COALESCE, CASE WHEN
-- ---------------------------------------------------------------------
SELECT o.tipo,
       COALESCE(o.forma_resolucao, 'EM_ABERTO') AS situacao_resolucao,
       COUNT(*)                                 AS qtd_ocorrencias,
       SUM(o.quantidade)                        AS total_pecas,
       MIN(o.valor_informado)                   AS menor_valor,
       MAX(o.valor_informado)                   AS maior_valor,
       ROUND(AVG(o.valor_informado), 2)         AS valor_medio,
       SUM(o.valor_informado)                   AS valor_acumulado,
       CASE
         WHEN o.forma_resolucao IS NULL THEN 'Pendente de ação'
         WHEN o.forma_resolucao = 'CONSERTADA' THEN 'Recuperada via conserto (RF14)'
         ELSE 'Reposta no estoque (RF15)'
       END AS descricao_status
FROM ocorrencia o
GROUP BY o.tipo, o.forma_resolucao
HAVING COUNT(*) >= 1
ORDER BY o.tipo, valor_acumulado DESC;

-- ---------------------------------------------------------------------
-- Consulta 23 (E2) · SLA de resolução de ocorrências (tempo em dias até liberar peça)
-- Conceitos: DATEDIFF, COUNT, AVG, MIN, MAX, WHERE com AND e IS NOT NULL, GROUP BY
-- ---------------------------------------------------------------------
SELECT o.forma_resolucao,
       o.tipo,
       COUNT(*)                                              AS encerradas,
       MIN(DATEDIFF(o.data_resolucao, o.data_registro))      AS menor_prazo_dias,
       MAX(DATEDIFF(o.data_resolucao, o.data_registro))      AS maior_prazo_dias,
       ROUND(AVG(DATEDIFF(o.data_resolucao, o.data_registro)), 1) AS prazo_medio_dias
FROM ocorrencia o
WHERE o.resolvida = TRUE
  AND o.data_resolucao IS NOT NULL
GROUP BY o.forma_resolucao, o.tipo
ORDER BY prazo_medio_dias ASC;

-- ---------------------------------------------------------------------
-- Consulta 24 (E3) · Ocorrências com valor informado acima da média geral do sistema
-- Conceitos: INNER JOIN de 4 tabelas, subquery escalar no WHERE com AVG,
--            operador relacional >, função IF()
-- ---------------------------------------------------------------------
SELECT o.id_ocorrencia,
       r.id_reserva,
       c.nome AS cliente,
       c.tipo_cliente,
       p.descricao AS peca,
       o.tipo,
       o.quantidade,
       o.valor_informado,
       IF(o.resolvida = TRUE, CONCAT('Resolvida (', o.forma_resolucao, ')'), 'Em aberto') AS situacao
FROM ocorrencia o
INNER JOIN reserva r ON r.id_reserva = o.id_reserva
INNER JOIN cliente c ON c.id_cliente = r.id_cliente
INNER JOIN peca p    ON p.id_peca    = o.id_peca
WHERE o.valor_informado > (SELECT AVG(valor_informado) FROM ocorrencia)
ORDER BY o.valor_informado DESC, o.data_registro DESC;

-- ---------------------------------------------------------------------
-- Consulta 25 (E4) · Auditoria de conformidade contratual (RN04)
-- Conceitos: LEFT JOIN com contrato, operadores lógicos NOT, AND, OR,
--            IS NULL / IS NOT NULL, operador relacional <>, CASE WHEN
-- ---------------------------------------------------------------------
SELECT r.id_reserva,
       c.nome AS cliente,
       c.tipo_cliente,
       r.status,
       ct.id_contrato,
       ct.data_hora_assinatura,
       CASE
         WHEN r.status <> 'RESERVADA' AND ct.id_contrato IS NULL THEN 'INCONFORMIDADE RN04: saiu sem contrato'
         WHEN r.status = 'RESERVADA'  AND ct.id_contrato IS NOT NULL THEN 'ALERTA: contrato antecipado'
         WHEN r.status = 'RESERVADA'  AND ct.id_contrato IS NULL THEN 'OK: aguardando retirada para assinatura'
         ELSE 'OK: contrato firmado na retirada'
       END AS auditoria_rn04
FROM reserva r
INNER JOIN cliente c  ON c.id_cliente  = r.id_cliente
LEFT JOIN contrato ct ON ct.id_reserva = r.id_reserva
WHERE NOT (r.status = 'DEVOLVIDA' AND ct.id_contrato IS NOT NULL AND r.data_festa < '2026-06-01')
ORDER BY r.data_hora_retirada DESC;

-- ---------------------------------------------------------------------
-- Consulta 26 (E5) · Evolução mensal de reservas, peças locadas e observações por momento
-- Conceitos: tabela derivada no FROM, LEFT JOIN, DATE_FORMAT, BETWEEN,
--            COUNT, SUM com CASE WHEN, COALESCE, GROUP BY, ORDER BY
-- ---------------------------------------------------------------------
SELECT DATE_FORMAT(r.data_festa, '%Y-%m') AS mes_festa,
       COUNT(DISTINCT r.id_reserva)       AS total_reservas,
       SUM(CASE WHEN c.tipo_cliente = 'PF' THEN 1 ELSE 0 END) AS reservas_pf,
       SUM(CASE WHEN c.tipo_cliente = 'PJ' THEN 1 ELSE 0 END) AS reservas_pj,
       COALESCE(SUM(it.qtd_pecas), 0)     AS total_pecas_locadas,
       COALESCE(SUM(ob.obs_atendimento), 0) AS obs_atendimento,
       COALESCE(SUM(ob.obs_retirada), 0)    AS obs_retirada,
       COALESCE(SUM(ob.obs_devolucao), 0)   AS obs_devolucao
FROM reserva r
INNER JOIN cliente c ON c.id_cliente = r.id_cliente
LEFT JOIN (
  SELECT id_reserva, SUM(quantidade) AS qtd_pecas
  FROM item_reserva
  GROUP BY id_reserva
) AS it ON it.id_reserva = r.id_reserva
LEFT JOIN (
  SELECT id_reserva,
         SUM(CASE WHEN momento = 'ATENDIMENTO' THEN 1 ELSE 0 END) AS obs_atendimento,
         SUM(CASE WHEN momento = 'RETIRADA'    THEN 1 ELSE 0 END) AS obs_retirada,
         SUM(CASE WHEN momento = 'DEVOLUCAO'   THEN 1 ELSE 0 END) AS obs_devolucao
  FROM observacao
  GROUP BY id_reserva
) AS ob ON ob.id_reserva = r.id_reserva
WHERE r.data_festa BETWEEN '2026-01-01' AND '2027-01-31'
GROUP BY DATE_FORMAT(r.data_festa, '%Y-%m')
ORDER BY mes_festa;
