import { ConflictError, NotFoundError } from "../../domain/errors/AppError.js";
import { validarIdKit, validarPayloadKit } from "../validators/kitValidator.js";

export class KitService {
  constructor(kitRepository, runInTransaction) {
    this.kitRepository = kitRepository;
    this.runInTransaction = runInTransaction;
  }

  async listar() {
    return this.kitRepository.listarKitsComPecas();
  }

  async criar(body) {
    const { nome, pecas } = validarPayloadKit(body);

    return this.runInTransaction(async (conn) => {
      const duplicado = await this.kitRepository.existePorNome(nome, conn);
      if (duplicado) {
        throw new ConflictError("Já existe kit com esse nome.");
      }
      const idKit = await this.kitRepository.criar(nome, pecas, conn);
      return { id_kit: idKit };
    });
  }

  async atualizar(idBruto, body) {
    const idKit = validarIdKit(idBruto);
    const { nome, pecas } = validarPayloadKit(body);

    return this.runInTransaction(async (conn) => {
      const existente = await this.kitRepository.buscarPorIdParaAtualizacao(idKit, conn);
      if (!existente) {
        throw new NotFoundError("Kit não encontrado.");
      }
      await this.kitRepository.atualizar(idKit, nome, pecas, conn);
      return { ok: true };
    });
  }
}
