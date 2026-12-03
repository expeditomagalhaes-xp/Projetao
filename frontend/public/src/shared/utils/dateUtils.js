export function pad(numero) {
  return String(numero).padStart(2, "0");
}

export function paraData(texto) {
  return new Date(String(texto).replace(" ", "T"));
}

export function sqlData(data) {
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

export function hojeSql() {
  return sqlData(new Date());
}

export function dataCurta(texto) {
  if (!texto) {
    return "—";
  }
  let normalizada = texto;
  if (texto.length === 10) {
    normalizada = `${texto} 12:00`;
  }
  return paraData(normalizada)
    .toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })
    .replace(".", "");
}

export function hora(texto) {
  if (!texto) {
    return "";
  }
  return texto.slice(11, 16);
}

export function dataHora(texto) {
  if (!texto) {
    return "—";
  }
  return `${dataCurta(texto)} · ${hora(texto)}`;
}

export function proximoFimDeSemana() {
  const hoje = new Date();
  let diferenca = (6 - hoje.getDay() + 7) % 7;
  if (diferenca === 0) {
    diferenca = 7;
  }
  return sqlData(new Date(hoje.getTime() + diferenca * 864e5));
}
