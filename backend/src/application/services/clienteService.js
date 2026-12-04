import { ConflictError, NotFoundError } from "../../domain/errors/AppError.js";
import { extrairDigitos } from "../validators/commonValidators.js";
import { validarIdCliente, validarPayloadCliente } from "../validators/clienteValidator.js";

export class ClienteService {
  constructor(clienteRepository) {
    this.clienteRepository = clienteRepository;
  }

  async listar() {
    return this.clienteRepository.listarComTotalReservas();
  }

  async criar(body) {
    const dados = validarPayloadCliente(body);
    const digitosTelefone = extrairDigitos(dados.telefone);
    const donoExistente = await this.clienteRepository.buscarNomePorDigitosTelefone(digitosTelefone);

    if (donoExistente) {
      throw new ConflictError(`Já existe cliente com esse telefone (${donoExistente}).`);
    }

    const idCliente = await this.clienteRepository.criar(dados);
    return { id_cliente: idCliente };
  }

  async atualizar(idBruto, body) {
    const idCliente = validarIdCliente(idBruto);
    const dados = validarPayloadCliente(body);
    const digitosTelefone = extrairDigitos(dados.telefone);
    const donoExistente = await this.clienteRepository.buscarNomePorDigitosTelefone(
      digitosTelefone,
      idCliente
    );

    if (donoExistente) {
      throw new ConflictError(`Já existe cliente com esse telefone (${donoExistente}).`);
    }

    const atualizado = await this.clienteRepository.atualizar(idCliente, dados);
    if (!atualizado) {
      throw new NotFoundError("Cliente não encontrado.");
    }

    return { ok: true };
  }
}
