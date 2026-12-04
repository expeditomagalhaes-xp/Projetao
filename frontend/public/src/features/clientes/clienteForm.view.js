import { escapeHtml, soDigitos } from "../../shared/security/sanitizer.js";
import { abrirFolha, fecharFolha } from "../../shared/ui/modalSheet.js";
import { toast } from "../../shared/ui/toast.js";

function formatarTelefoneMask(valor) {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length > 6) {
    return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  }
  if (d.length > 2) {
    return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  }
  return d;
}

export function abrirFormularioCliente(cliente, viewModel, aoSalvar) {
  let titulo = "Novo cliente";
  let nomeAtual = "";
  let telefoneAtual = "";
  let instagramAtual = "";
  if (cliente) {
    titulo = "Alterar cliente";
    nomeAtual = cliente.nome || "";
    telefoneAtual = cliente.telefone || "";
    instagramAtual = cliente.instagram || "";
  }

  abrirFolha(
    titulo,
    `
      <div class="campo"><label for="fNome">Nome completo</label><input id="fNome" maxlength="100" autocomplete="name" value="${escapeHtml(nomeAtual)}" placeholder="Ex.: Mariana Souza"></div>
      <div class="campo"><label for="fTel">Telefone (WhatsApp)</label><input id="fTel" type="tel" inputmode="tel" placeholder="(81) 99999-0000" value="${escapeHtml(telefoneAtual)}"></div>
      <div class="campo"><label for="fInsta">Instagram (opcional)</label><input id="fInsta" maxlength="60" placeholder="@perfil" value="${escapeHtml(instagramAtual)}"></div>
      <button type="button" class="btn" id="fSalvar">Salvar cliente</button>
    `,
    (cx) => {
      const tel = cx.querySelector("#fTel");
      tel.oninput = () => {
        tel.value = formatarTelefoneMask(tel.value);
      };

      const salvar = async () => {
        const body = {
          nome: cx.querySelector("#fNome").value.trim(),
          telefone: tel.value.trim(),
          instagram: cx.querySelector("#fInsta").value.trim(),
        };
        if (!body.nome || soDigitos(body.telefone).length < 10) {
          toast("Informe o nome e um telefone com DDD.", "erro");
          return;
        }
        try {
          const salvo = await viewModel.salvarCliente(cliente, body);
          await aoSalvar(salvo);
          fecharFolha();
          toast("Cliente salvo.", "ok");
        } catch (erro) {
          toast(erro.message, "erro");
        }
      };

      cx.querySelector("#fSalvar").onclick = salvar;
      cx.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            salvar();
          }
        });
      });
    }
  );
}
