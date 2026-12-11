-- =====================================================================
-- PROJETÃO · PEGUE E MONTE
-- 04_testes_restricoes.sql — cada comando abaixo DEVE FALHAR.
-- Serve para mostrar na apresentação que as restrições protegem os dados.
-- No Workbench, execute um comando por vez, com o cursor na linha:
-- Ctrl+Enter no Workbench 8.0 ou Ctrl+Shift+Enter no Workbench 26.x.
-- =====================================================================
USE pegue_e_monte;

SET NAMES utf8mb4;  -- garante acentos corretos ao rodar o script

-- 1. UNIQUE: telefone já cadastrado para outro cliente
INSERT INTO cliente (tipo_cliente, nome, telefone) VALUES ('PF', 'Cliente Repetido', '(81) 99812-4501');

-- 2. CHECK: estoque negativo
UPDATE peca SET quantidade_estoque = -1 WHERE id_peca = 1;

-- 3. CHECK: devolução antes da retirada
INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao)
VALUES (1, '2026-12-01', '2026-12-10', '2026-12-10 18:00', '2026-12-09 10:00');

-- 4. FOREIGN KEY: reserva para cliente que não existe
INSERT INTO reserva (id_cliente, data_pedido, data_festa, data_hora_retirada, data_hora_devolucao)
VALUES (999, '2026-12-01', '2026-12-10', '2026-12-09 10:00', '2026-12-11 10:00');

-- 5. UNIQUE na FK (1:1): segundo contrato para a mesma reserva
INSERT INTO contrato (id_reserva, data_hora_assinatura, condicoes) VALUES (1, NOW(), 'Duplicado');

-- 6. ENUM: status que não existe no negócio
UPDATE reserva SET status = 'CANCELADA' WHERE id_reserva = 12;

-- 7. CHECK composto (RN06): ocorrência resolvida sem data de resolução
UPDATE ocorrencia SET resolvida = TRUE WHERE id_ocorrencia = 3;

-- 8. ON DELETE RESTRICT: excluir peça que aparece em kits e reservas
DELETE FROM peca WHERE id_peca = 5;

-- 9. CHECK (RN06): peça que FALTOU não pode ser encerrada como consertada
UPDATE ocorrencia
SET resolvida = TRUE, data_resolucao = '2026-12-10', forma_resolucao = 'CONSERTADA'
WHERE id_ocorrencia = 2;

-- 10. Especialização — CHECK formato de CPF inválido em cliente_pf
INSERT INTO cliente_pf (id_cliente, cpf, data_nascimento) VALUES (1, '12345678900', '1995-05-10');

-- 11. Especialização — UNIQUE CPF duplicado em cliente_pf
INSERT INTO cliente_pf (id_cliente, cpf, data_nascimento) VALUES (31, '111.222.333-01', '1992-04-12');

-- 12. Especialização — CHECK formato de CNPJ inválido em cliente_pj
INSERT INTO cliente_pj (id_cliente, cnpj, razao_social, nome_responsavel)
VALUES (31, '12345678000199', 'Empresa Teste Ltda', 'Carlos Silva');

-- 13. Especialização — FOREIGN KEY (PK compartilhada) para cliente inexistente
INSERT INTO cliente_pj (id_cliente, cnpj, razao_social, nome_responsavel)
VALUES (9999, '99.888.777/0001-99', 'Fantasma Eventos Ltda', 'Sem Cadastro');
