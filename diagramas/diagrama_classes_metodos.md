# Diagrama de Classes — Atributos e Métodos (Pegue e Monte)

Documento de especificação orientada a objetos do sistema **Pegue e Monte · Controle de Reservas**, alinhado aos artefatos oficiais do repositório:

- `documentos/Modelagem_Negocio_Pegue_e_Monte.pdf` (BPMN principal e complementar)
- `documentos/Requisitos_Casos_de_Uso_e_Classes_Pegue_e_Monte.pdf` (RF01–RF15, RN01–RN07, UC01–UC14 e modelo de classes)
- `documentos/Historia_Usuario_Pegue_e_Monte.xlsx` (US001–US015 e critérios de aceitação)
- `documentos/Projeto_Banco_de_Dados_Pegue_e_Monte.pdf` e `documentos/Modelo_Fisico_Pegue_e_Monte.pdf`
- `sql/01_ddl.sql`, `diagramas/diagrama_classes.mdj`, `diagramas/classes.png` e `diagramas/modelo_logico_fisico_especificacao.md` (11 classes incluindo a especialização `Cliente` → `ClientePF` / `ClientePJ`, e 5 enumerações)

---

## 1. Diagrama de Classes UML (Atributos e Métodos)

```mermaid
classDiagram
    direction TB

    class StatusReserva {
        <<enumeration>>
        RESERVADA
        RETIRADA
        DEVOLVIDA
        DEVOLVIDA_COM_OCORRENCIA
    }

    class MomentoObservacao {
        <<enumeration>>
        ATENDIMENTO
        RETIRADA
        DEVOLUCAO
    }

    class TipoOcorrencia {
        <<enumeration>>
        QUEBRADA
        FALTANDO
    }

    class FormaResolucao {
        <<enumeration>>
        CONSERTADA
        REPOSTA
    }

    class TipoCliente {
        <<enumeration>>
        PF
        PJ
    }

    class Cliente {
        -id: int
        -tipoCliente: TipoCliente
        -nome: String
        -telefone: String
        -instagram: String
        +atualizarDados(nome: String, telefone: String, instagram: String) void
        +possuiTelefoneValido() boolean
        +obterDocumento() String
        +listarReservas() List~Reserva~
        +consultarOcorrencias() List~Ocorrencia~
    }

    class ClientePF {
        -cpf: String
        -dataNascimento: Date
        +validarCpf() boolean
        +ehAniversarianteMes(mes: int) boolean
    }

    class ClientePJ {
        -cnpj: String
        -razaoSocial: String
        -nomeResponsavel: String
        +validarCnpj() boolean
        +alterarResponsavel(nomeResponsavel: String) void
    }

    class Reserva {
        -numero: int
        -dataPedido: Date
        -dataFesta: Date
        -dataHoraRetirada: DateTime
        -dataHoraDevolucao: DateTime
        -status: StatusReserva
        +validarPeriodo() boolean
        +sobrepoePeriodo(inicio: DateTime, fim: DateTime) boolean
        +estaAtiva() boolean
        +adicionarKit(kit: Kit) void
        +adicionarPecaAvulsa(peca: Peca, quantidade: int) void
        +emitirListaReserva() List~ItemReserva~
        +consolidarPecasParaConferencia() List~ItemReserva~
        +adicionarObservacao(momento: MomentoObservacao, texto: String) Observacao
        +registrarRetirada(condicoes: String, obs: String) Contrato
        +registrarDevolucao(ocorrencias: List~Ocorrencia~, obs: String) StatusReserva
    }

    class ItemReserva {
        -quantidade: int
        +ehPecaAvulsa() boolean
        +obterOrigem() String
    }

    class Contrato {
        -numero: int
        -dataHoraAssinatura: DateTime
        -condicoes: String
        +validarCondicoes() boolean
        +gerarResumoContrato() String
    }

    class Observacao {
        -dataHora: DateTime
        -momento: MomentoObservacao
        -texto: String
        +validarTexto() boolean
        +formatarRegistro() String
    }

    class Ocorrencia {
        -quantidade: int
        -tipo: TipoOcorrencia
        -valorInformado: BigDecimal
        -dataRegistro: Date
        -resolvida: boolean
        -dataResolucao: Date
        -formaResolucao: FormaResolucao
        +estaEmAberto() boolean
        +podeSerConsertada() boolean
        +registrarPecaConsertada(dataResolucao: Date) void
        +registrarPecaReposta(dataResolucao: Date) void
    }

    class Kit {
        -codigo: int
        -nome: String
        +alterarNome(nome: String) void
        +adicionarPeca(peca: Peca, quantidade: int) void
        +removerPeca(peca: Peca) void
        +atualizarComposicao(itens: List~ItemKit~) void
        +verificarDisponibilidade(inicio: DateTime, fim: DateTime) boolean
        +listarPecasIndisponiveis(inicio: DateTime, fim: DateTime) List~String~
        +desmembrarParaReserva() List~ItemReserva~
    }

    class ItemKit {
        -quantidade: int
        +alterarQuantidade(quantidade: int) void
        +possuiSaldoSuficiente(inicio: DateTime, fim: DateTime) boolean
    }

    class Peca {
        -codigo: int
        -descricao: String
        -quantidadeEstoque: int
        +atualizarCadastro(descricao: String, quantidadeEstoque: int) void
        +ajustarEstoque(quantidade: int) void
        +calcularQuantidadeReservada(inicio: DateTime, fim: DateTime) int
        +calcularQuantidadeEmOcorrencia() int
        +calcularQuantidadeLivre(inicio: DateTime, fim: DateTime) int
        +estaDisponivel(inicio: DateTime, fim: DateTime, quantidade: int) boolean
        +consultarHistoricoOcorrencias() List~Ocorrencia~
    }

    Cliente <|-- ClientePF : especializacao disjunta/total
    Cliente <|-- ClientePJ : especializacao disjunta/total
    Cliente ..> TipoCliente

    Cliente "1" -- "0..*" Reserva : faz
    Reserva "1" *-- "1..*" ItemReserva : contem
    Reserva "1" *-- "0..1" Contrato : gera
    Reserva "1" *-- "0..*" Observacao : possui
    Reserva "1" *-- "0..*" Ocorrencia : registra

    ItemReserva "0..*" -- "1" Peca : refere-se a
    ItemReserva "0..*" -- "0..1" Kit : veio de

    Kit "1" *-- "1..*" ItemKit : composicao
    ItemKit "0..*" -- "1" Peca : peca

    Ocorrencia "0..*" -- "1" Peca : afeta

    Reserva ..> StatusReserva
    Observacao ..> MomentoObservacao
    Ocorrencia ..> TipoOcorrencia
    Ocorrencia ..> FormaResolucao

    note for ItemReserva "Lista de reserva gravada peca a peca no momento da reserva (RN02). Kit preenchido = origem; Kit vazio = avulsa."
```

---

## 2. Detalhamento de Classes, Atributos, Métodos e Rastreabilidade

### 2.1 `Cliente` (Superclasse) + Especialização `ClientePF` e `ClientePJ`
Representa a pessoa física ou jurídica que aluga kits ou peças para festas e eventos (atendida via WhatsApp ou Instagram). No modelo físico (`sql/01_ddl.sql`), a especialização disjunta e total é implementada pelo padrão **Tabela por Subclasse** com **chave primária compartilhada via FK** (`cliente_pf.id_cliente` e `cliente_pj.id_cliente` referenciando `cliente.id_cliente` com `ON DELETE CASCADE ON UPDATE CASCADE`).

#### Atributos (`Cliente`)
| Atributo | Tipo | Obrigatório | Coluna no BD (`cliente`) e Regras |
|---|---|---|---|
| `-id` | `int` | Sim | `id_cliente` (`PK`, `AUTO_INCREMENT` iniciado em 1). |
| `-tipoCliente` | `TipoCliente` | Sim | `tipo_cliente` (`ENUM('PF','PJ')`, `DEFAULT 'PF'`), discriminador da especialização. |
| `-nome` | `String` | Sim | `nome` (`VARCHAR(100)`), nome de atendimento ou nome fantasia, não vazio (`ck_cliente_nome`). |
| `-telefone` | `String` | Sim | `telefone` (`VARCHAR(20)`, `UNIQUE`), mínimo de 10 dígitos com DDD (10 ou 11 dígitos); unicidade comparada pelos dígitos (com ou sem máscara). |
| `-instagram` | `String` | Não | `instagram` (`VARCHAR(60)`, `NULL`), perfil opcional do cliente. |

#### Atributos (`ClientePF` — tabela `cliente_pf`)
| Atributo | Tipo | Obrigatório | Coluna no BD (`cliente_pf`) e Regras |
|---|---|---|---|
| `-cpf` | `String` | Sim | `cpf` (`CHAR(14)`, `UNIQUE`, `CHECK` formato `000.000.000-00`). PK compartilhada `id_cliente` → `cliente.id_cliente`. |
| `-dataNascimento` | `Date` | Não | `data_nascimento` (`DATE`, `NULL`, `CHECK >= '1900-01-01'`). |

#### Atributos (`ClientePJ` — tabela `cliente_pj`)
| Atributo | Tipo | Obrigatório | Coluna no BD (`cliente_pj`) e Regras |
|---|---|---|---|
| `-cnpj` | `String` | Sim | `cnpj` (`CHAR(18)`, `UNIQUE`, `CHECK` formato `00.000.000/0000-00`). PK compartilhada `id_cliente` → `cliente.id_cliente`. |
| `-razaoSocial` | `String` | Sim | `razao_social` (`VARCHAR(120)`, `NOT NULL`, não vazio). |
| `-nomeResponsavel` | `String` | Sim | `nome_responsavel` (`VARCHAR(100)`, `NOT NULL`, responsável pela retirada e assinatura do contrato). |

#### Métodos
| Classe / Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `Cliente.atualizarDados(nome, telefone, instagram): void` | Altera nome, telefone (único no sistema) e perfil opcional do Instagram. | RF01, UC01, US001 |
| `Cliente.possuiTelefoneValido(): boolean` | Valida se o telefone (WhatsApp) possui ao menos 10 dígitos com DDD e no máximo 20 caracteres. | RF01, US001 |
| `Cliente.obterDocumento(): String` | Retorna o CPF (`ClientePF`) ou CNPJ (`ClientePJ`), equivalente à coluna `documento` da view `vw_cliente_completo`. | RF01, RF09, US001 |
| `Cliente.listarReservas(): List<Reserva>` | Retorna todas as reservas vinculadas ao cliente, da mais recente para a mais antiga. | RF07, UC06, US007 |
| `Cliente.consultarOcorrencias(): List<Ocorrencia>` | Retorna o histórico de ocorrências associadas às reservas do cliente. | RF13, UC12, US013 |
| `ClientePF.validarCpf(): boolean` | Valida formato (`000.000.000-00`) e 11 dígitos do CPF (`ck_cliente_pf_cpf`). | RF01, US001 |
| `ClientePF.ehAniversarianteMes(mes): boolean` | Verifica se `dataNascimento` cai no mês informado (ações de fidelidade). | RF01 |
| `ClientePJ.validarCnpj(): boolean` | Valida formato (`00.000.000/0000-00`) e 14 dígitos do CNPJ (`ck_cliente_pj_cnpj`). | RF01, US001 |
| `ClientePJ.alterarResponsavel(nomeResponsavel): void` | Atualiza o responsável autorizado pela retirada do material e assinatura do contrato. | RF01, RF09, RN04 |

---

### 2.2 `Peca`
Representa um item individual de decoração mantido no estoque (pode integrar kits ou ser alugado como peça avulsa).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`peca`) e Regras |
|---|---|---|---|
| `-codigo` | `int` | Sim | `id_peca` (`PK`, `AUTO_INCREMENT`). |
| `-descricao` | `String` | Sim | `descricao` (`VARCHAR(150)`, `UNIQUE`), não vazia. |
| `-quantidadeEstoque` | `int` | Sim | `quantidade_estoque` (`INT`, `DEFAULT 0`, `CHECK >= 0`); não pode ficar abaixo de `picoReservado + emOcorrencia`. |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+atualizarCadastro(descricao, quantidadeEstoque): void` | Altera descrição (única, até 150 caracteres) e quantidade em estoque (`>= 0`). | RF02, UC02, US002 |
| `+ajustarEstoque(quantidade): void` | Atualiza o saldo total em estoque impedindo valores negativos (`ck_peca_estoque`) ou abaixo do pico comprometido em reservas ativas + ocorrências abertas. | RF02, RN01, US002 |
| `+calcularQuantidadeReservada(inicio, fim): int` | Soma as quantidades da peça em reservas `RESERVADA` ou `RETIRADA` cujo período se sobrepõe a `[inicio, fim]`. | RF04, RN01, US004 |
| `+calcularQuantidadeEmOcorrencia(): int` | Soma as quantidades da peça presas em ocorrências com `resolvida == false` (equivalente à view `vw_peca_indisponivel`). | RF04, RF12, RN01, US004 |
| `+calcularQuantidadeLivre(inicio, fim): int` | Calcula `quantidadeEstoque - reservada(inicio, fim) - emOcorrencia()`. | RF04, UC05, RN01, US004 |
| `+estaDisponivel(inicio, fim, quantidade): boolean` | Verifica se `calcularQuantidadeLivre(inicio, fim) >= quantidade`. | RF04, RF05, RN01, US004 |
| `+consultarHistoricoOcorrencias(): List<Ocorrencia>` | Lista o histórico de ocorrências envolvendo a peça. | RF13, UC12, US013 |

---

### 2.3 `Kit`
Representa um conjunto temático de peças (ex.: *Kit Safári*, *Kit Jardim*, *Kit Princesa*).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`kit`) e Regras |
|---|---|---|---|
| `-codigo` | `int` | Sim | `id_kit` (`PK`, `AUTO_INCREMENT`). |
| `-nome` | `String` | Sim | `nome` (`VARCHAR(80)`, `UNIQUE`), não vazio. |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+alterarNome(nome): void` | Atualiza o nome único do kit (até 80 caracteres). | RF03, UC03, US003 |
| `+adicionarPeca(peca, quantidade): void` | Adiciona uma peça à composição do kit exigindo `quantidade > 0` e sem duplicidade da mesma peça. | RF03, UC03, US003 |
| `+removerPeca(peca): void` | Remove uma peça da composição preservando ao menos 1 item no kit (`1..*`). | RF03, UC03, US003 |
| `+atualizarComposicao(itens): void` | Substitui a composição do kit sem alterar reservas já registradas (protegido pelo snapshot em `ItemReserva`). | RF03, UC03, RN02, US003 |
| `+verificarDisponibilidade(inicio, fim): boolean` | Retorna `true` somente se todos os `ItemKit` possuírem saldo livre suficiente no período. | RF04, UC05, RN01, US004 |
| `+listarPecasIndisponiveis(inicio, fim): List<String>` | Retorna os motivos detalhados das peças em falta (ex.: `"Castelo de MDF (precisa 1, livre 0)"`) para apoiar a oferta de alternativa ao cliente. | RF04, RN01, US004 |
| `+desmembrarParaReserva(): List<ItemReserva>` | Converte cada `ItemKit` em um `ItemReserva` vinculado à `Peca` e mantendo referência ao `Kit` de origem. | RF05, RN02, US005 |

---

### 2.4 `ItemKit`
Define a quantidade de cada peça na composição de um kit (parte composta de `Kit`; chave composta `(id_kit, id_peca)` no banco).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`item_kit`) e Regras |
|---|---|---|---|
| `-quantidade` | `int` | Sim | `quantidade` (`INT`, `CHECK > 0`). Vínculos `id_kit` e `id_peca` representados pela composição com `Kit` e associação com `Peca`. |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+alterarQuantidade(quantidade): void` | Atualiza a quantidade da peça no kit exigindo `quantidade > 0` (`ck_item_kit_qtd`). | RF03, US003 |
| `+possuiSaldoSuficiente(inicio, fim): boolean` | Delega para `peca.estaDisponivel(inicio, fim, quantidade)` no período solicitado. | RF04, RN01, US004 |

---

### 2.5 `Reserva`
Entidade central do domínio; controla o ciclo de vida do aluguel do pedido à devolução.

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`reserva`) e Regras |
|---|---|---|---|
| `-numero` | `int` | Sim | `id_reserva` (`PK`, `AUTO_INCREMENT`), gerado automaticamente de forma sequencial e única (RN07). |
| `-dataPedido` | `Date` | Sim | `data_pedido` (`DATE`), data do registro; `data_pedido <= data_festa` (`ck_reserva_pedido`). |
| `-dataFesta` | `Date` | Sim | `data_festa` (`DATE`), data do evento; deve estar contida entre a data da retirada e a da devolução. |
| `-dataHoraRetirada` | `DateTime` | Sim | `data_hora_retirada` (`DATETIME`), início da ocupação das peças. |
| `-dataHoraDevolucao` | `DateTime` | Sim | `data_hora_devolucao` (`DATETIME`), fim da ocupação; `data_hora_devolucao > data_hora_retirada` (`ck_reserva_periodo`). |
| `-status` | `StatusReserva` | Sim | `status` (`ENUM`, `DEFAULT 'RESERVADA'`), transição unidirecional (RN03). |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+validarPeriodo(): boolean` | Valida `dataHoraDevolucao > dataHoraRetirada` (`ck_reserva_periodo`), `dataPedido <= dataFesta` (`ck_reserva_pedido`), `dataFesta` dentro do intervalo `[retirada, devolucao]` e ao menos um item. | RF05, RN07, US005 |
| `+sobrepoePeriodo(inicio, fim): boolean` | Retorna `true` se `estaAtiva()` e `dataHoraRetirada < fim` e `dataHoraDevolucao > inicio` (períodos que apenas se encostam não conflitam). | RF04, RN01, US004 |
| `+estaAtiva(): boolean` | Retorna `true` quando o status é `RESERVADA` ou `RETIRADA` (status finais encerram o aluguel e liberam as peças). | RN01, RN03, US004 |
| `+adicionarKit(kit): void` | Chama `kit.desmembrarParaReserva()` e grava as peças em `ItemReserva` somente se todas estiverem livres no período. | RF04, RF05, UC04, RN01, RN02, US005 |
| `+adicionarPecaAvulsa(peca, quantidade): void` | Cria um `ItemReserva` com `kit = null` e `quantidade > 0`, verificando disponibilidade prévia. | RF04, RF05, UC04, RN01, RN02, US005 |
| `+emitirListaReserva(): List<ItemReserva>` | Retorna a lista gravada no momento da reserva (peças, quantidades e origem), usada para separação, saída e devolução. | RF08, UC07, RN02, US008 |
| `+consolidarPecasParaConferencia(): List<ItemReserva>` | Agrupa e soma quantidades da mesma peça (vinda de múltiplos kits ou avulsa) para a conferência peça a peça na saída e na devolução. | RF08, RF10, RF11, US008, US010, US011 |
| `+adicionarObservacao(momento, texto): Observacao` | Registra observação datada validando o momento permitido pelo status atual (`RETIRADA` a partir de retirada; `DEVOLUCAO` após devolução). | RF06, US006 |
| `+registrarRetirada(condicoes, obs): Contrato` | Exige status `RESERVADA`, registra o único `Contrato` de locação (1:1), opcionalmente grava observação de `RETIRADA` e altera o status para `RETIRADA`. | RF09, RF10, UC08, UC09, RN03, RN04, US009, US010 |
| `+registrarDevolucao(ocorrencias, obs): StatusReserva` | Exige status `RETIRADA`, valida que a soma de ocorrências por peça não excede o total retirado, grava cada `Ocorrencia` (se houver), opcionalmente grava observação de `DEVOLUCAO` e altera o status para `DEVOLVIDA` ou `DEVOLVIDA_COM_OCORRENCIA`. | RF11, RF12, UC10, UC11, RN03, RN05, US011, US012 |

---

### 2.6 `ItemReserva`
Linha imutável da lista de reserva (snapshot peça a peça gravado na criação da reserva; `id_item_reserva` como PK técnica no banco).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`item_reserva`) e Regras |
|---|---|---|---|
| `-quantidade` | `int` | Sim | `quantidade` (`INT`, `CHECK > 0`). Vínculos `id_reserva`, `id_peca` (obrigatórios) e `id_kit` (opcional, `NULL` = peça avulsa) representados pelas associações UML. |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+ehPecaAvulsa(): boolean` | Retorna `true` quando não possui `Kit` de origem (`kit == null`). | RF05, RN02, US005 |
| `+obterOrigem(): String` | Retorna o nome do `Kit` de origem ou `"Avulsa"`, usado na emissão e envio da lista de reserva. | RF08, RN02, US008 |

---

### 2.7 `Contrato`
Contrato de locação firmado obrigatoriamente na retirada (multiplicidade `0..1` por reserva; `UNIQUE(id_reserva)` no banco).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`contrato`) e Regras |
|---|---|---|---|
| `-numero` | `int` | Sim | `id_contrato` (`PK`, `AUTO_INCREMENT`). |
| `-dataHoraAssinatura` | `DateTime` | Sim | `data_hora_assinatura` (`DATETIME`), preenchida automaticamente no registro da retirada. |
| `-condicoes` | `String` | Sim | `condicoes` (`TEXT`), condições para peças devolvidas quebradas ou faltando (não vazio). |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+validarCondicoes(): boolean` | Garante que o texto das condições para peças quebradas ou faltando não está vazio. | RF09, RN04, US009 |
| `+gerarResumoContrato(): String` | Monta os dados completos do contrato obtendo cliente, peças/quantidades e datas da `Reserva` associada (sem duplicação de dados — 3FN). | RF09, UC09, US009 |

---

### 2.8 `Observacao`
Anotação no detalhe da reserva contextualizada pelo momento do atendimento (`id_observacao` como PK técnica no banco).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`observacao`) e Regras |
|---|---|---|---|
| `-dataHora` | `DateTime` | Sim | `data_hora` (`DATETIME`, `DEFAULT CURRENT_TIMESTAMP`). |
| `-momento` | `MomentoObservacao` | Sim | `momento` (`ENUM`: `ATENDIMENTO`, `RETIRADA`, `DEVOLUCAO`). |
| `-texto` | `String` | Sim | `texto` (`VARCHAR(500)`), não vazio. |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+validarTexto(): boolean` | Valida texto não vazio e dentro do limite de 500 caracteres. | RF06, US006 |
| `+formatarRegistro(): String` | Formata momento (`ATENDIMENTO`, `RETIRADA`, `DEVOLUCAO`), data/hora e conteúdo para exibição no histórico. | RF06, US006 |

---

### 2.9 `Ocorrencia`
Registra peça devolvida quebrada ou faltando, bloqueando sua disponibilidade até o encerramento (`id_ocorrencia` como PK técnica no banco).

#### Atributos
| Atributo | Tipo | Obrigatório | Coluna no BD (`ocorrencia`) e Regras |
|---|---|---|---|
| `-quantidade` | `int` | Sim | `quantidade` (`INT`, `CHECK > 0`); a soma das ocorrências da peça na reserva não pode exceder a quantidade retirada. |
| `-tipo` | `TipoOcorrencia` | Sim | `tipo` (`ENUM`: `QUEBRADA`, `FALTANDO`). |
| `-valorInformado` | `BigDecimal` | Sim | `valor_informado` (`DECIMAL(10,2)`, `CHECK >= 0`); usa precisão decimal exata (nunca `double`). |
| `-dataRegistro` | `Date` | Sim | `data_registro` (`DATE`), data do registro na devolução. |
| `-resolvida` | `boolean` | Sim | `resolvida` (`BOOLEAN`, `DEFAULT FALSE`). |
| `-dataResolucao` | `Date` | Condicional | `data_resolucao` (`DATE`, `NULL`); `NULL` enquanto `resolvida = false`, obrigatória quando `resolvida = true` (`ck_ocorrencia_resolucao`). |
| `-formaResolucao` | `FormaResolucao` | Condicional | `forma_resolucao` (`ENUM`, `NULL`); `NULL` enquanto `resolvida = false`, obrigatória (`CONSERTADA` ou `REPOSTA`) quando `resolvida = true` (`ck_ocorrencia_resolucao`, `ck_ocorrencia_forma`). |

#### Métodos
| Método | Responsabilidade e Regras | RF / UC / RN / US |
|---|---|---|
| `+estaEmAberto(): boolean` | Retorna `true` enquanto `resolvida == false` (mantém a peça indisponível para novas reservas). | RF12, RN01, RN06, US012 |
| `+podeSerConsertada(): boolean` | Retorna `true` somente se `estaEmAberto()` e `tipo == QUEBRADA` (peça `FALTANDO` não pode ser consertada). | RF14, RN06, US014 |
| `+registrarPecaConsertada(dataResolucao): void` | Exige `podeSerConsertada()`; define `resolvida = true`, `dataResolucao` e `formaResolucao = CONSERTADA`, liberando a peça no estoque. | RF14, UC13, RN06, US014 |
| `+registrarPecaReposta(dataResolucao): void` | Exige `estaEmAberto()` (aceita `FALTANDO` ou `QUEBRADA` sem conserto viável); define `resolvida = true`, `dataResolucao` e `formaResolucao = REPOSTA`, liberando a peça no estoque. | RF15, UC14, RN06, US015 |

---

## 3. Enumerações de Domínio

| Enumeração | Valores | Requisitos e Uso |
|---|---|---|
| `StatusReserva` | `RESERVADA`, `RETIRADA`, `DEVOLVIDA`, `DEVOLVIDA_COM_OCORRENCIA` | RF05, RF10, RF11 — ciclo de status unidirecional da `Reserva` (RN03). |
| `MomentoObservacao` | `ATENDIMENTO`, `RETIRADA`, `DEVOLUCAO` | RF06 — classificação das observações no detalhe da reserva. |
| `TipoOcorrencia` | `QUEBRADA`, `FALTANDO` | RF12 — tipo do problema identificado na devolução (RN05). |
| `FormaResolucao` | `CONSERTADA`, `REPOSTA` | RF14, RF15 — forma de encerramento da ocorrência (RN06). |
| `TipoCliente` | `PF`, `PJ` | RF01 — discriminador da generalização/especialização de `Cliente` (`ClientePF` / `ClientePJ`). |

---

## 4. Decisões de Modelagem Respeitadas

- **Sincronia com o modelo físico**: todas as 11 classes (9 originais + subclasses `ClientePF` e `ClientePJ`) e 5 enumerações refletem fielmente `sql/01_ddl.sql` e `diagramas/modelo_logico_fisico_especificacao.md`. (O diagrama visual `.mdj`/`classes.png` e a engenharia reversa `modelo_fisico.png` no MySQL Workbench devem refletir a inclusão de `cliente_pf` e `cliente_pj`.)
- **Chaves estrangeiras como associações**: no nível conceitual/UML, `id_cliente`, `id_reserva`, `id_peca` e `id_kit` são expressos pelas associações e composições, evitando poluição dos atributos de domínio (no banco físico viram FKs em `sql/01_ddl.sql`).
- **Sem operações fora do escopo**: conforme definido na seção *Fora do escopo* dos requisitos, não foram criados atributos nem métodos de pagamento/cobrança financeira, gestão interna de conserto (fornecedor, prazo, custo), compra de peças, divulgação de kits nem cancelamento de reserva.
- **Atributos derivados como métodos**: a disponibilidade (`calcularQuantidadeLivre`, `verificarDisponibilidade`) não é armazenada como atributo; é calculada dinamicamente pela regra **RN01**.
- **Snapshot da lista de reserva (RN02)**: `Kit.desmembrarParaReserva()` e `Reserva.adicionarKit()` garantem que alterações futuras em `Kit`/`ItemKit` nunca modifiquem reservas existentes.
- **Integridade da ocorrência (RN06)**: `Ocorrencia` encapsula a validação de que apenas ocorrências do tipo `QUEBRADA` aceitam `registrarPecaConsertada()`, enquanto `registrarPecaReposta()` aceita ambos os tipos (`FALTANDO` e `QUEBRADA`).
