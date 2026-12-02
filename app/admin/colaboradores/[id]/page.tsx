"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  Edit3,
  Mail,
  Phone,
  Target,
  UserRound,
  Wallet,
  Pencil,
  RotateCcw,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  Colaborador,
  alterarStatusColaborador,
  adicionarRegraComissaoColaborador,
  observarColaborador,
} from "@/lib/colaboradores";
import { RegrasComissao } from "@/lib/configuracoes-comissoes";

function formatarData(data: string) {
  if (!data) {
    return "Não informada";
  }

  const partes = data.split("-");

  if (partes.length !== 3) {
    return data;
  }

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function competenciaAtualLocal() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
}

function proximaCompetenciaLocal() {
  const agora = new Date();
  const proximoMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 1);
  return `${proximoMes.getFullYear()}-${String(proximoMes.getMonth() + 1).padStart(2, "0")}`;
}

function formatarCompetencia(competencia: string) {
  const [ano, mes] = competencia.split("-");
  const data = new Date(Number(ano), Number(mes) - 1, 1);
  return data.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

export default function ColaboradorDetalhesPage() {
  const params = useParams();
  const router = useRouter();

  const id = String(params.id);

  const [colaborador, setColaborador] =
    useState<Colaborador | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [alterandoStatus, setAlterandoStatus] =
    useState(false);

  const [dialogStatusAberto, setDialogStatusAberto] =
    useState(false);

  const [dialogRegraAberto, setDialogRegraAberto] = useState(false);
  const [tipoAcaoRegra, setTipoAcaoRegra] = useState<"editar" | "geral">("editar");
  const [competenciaRegra, setCompetenciaRegra] = useState(proximaCompetenciaLocal());
  const [salvandoRegra, setSalvandoRegra] = useState(false);
  const [notificacao, setNotificacao] = useState<{
    tipo: "sucesso" | "erro";
    titulo: string;
    mensagem: string;
  } | null>(null);
  const [regrasEdicao, setRegrasEdicao] = useState<RegrasComissao>({
    liberacaoPercentual: 0,
    bonificacaoLiberacaoPercentual: 0,
    reembolsoPercentual: 0,
    seguroPercentual: 0,
    assistenciaValorPorCliente: 0,
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    const unsubscribe = observarColaborador(
      id,
      (dados) => {
        setColaborador(dados);
        setCarregando(false);
      }
    );

    return () => unsubscribe();
  }, [id]);

  useEffect(() => {
    if (!dialogRegraAberto) return;

    function tratarEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !salvandoRegra) {
        setDialogRegraAberto(false);
      }
    }

    window.addEventListener("keydown", tratarEscape);
    return () => window.removeEventListener("keydown", tratarEscape);
  }, [dialogRegraAberto, salvandoRegra]);

  function abrirDialogStatus() {
    if (!colaborador || alterandoStatus) {
      return;
    }

    setDialogStatusAberto(true);
  }

  function fecharDialogStatus() {
    if (alterandoStatus) {
      return;
    }

    setDialogStatusAberto(false);
  }

  async function confirmarAlteracaoStatus() {
    if (!colaborador) {
      return;
    }

    const novoStatus = !colaborador.ativo;

    try {
      setAlterandoStatus(true);

      await alterarStatusColaborador(
        colaborador.id,
        novoStatus
      );

      setDialogStatusAberto(false);
    } catch (error) {
      console.error(
        "Erro ao alterar status:",
        error
      );

      setNotificacao({
        tipo: "erro",
        titulo: "Não foi possível alterar o status",
        mensagem: error instanceof Error ? error.message : "Tente novamente.",
      });
    } finally {
      setAlterandoStatus(false);
    }
  }

  function abrirEdicaoRegra(regra: RegrasComissao) {
    setTipoAcaoRegra("editar");
    setRegrasEdicao({
      liberacaoPercentual: regra.liberacaoPercentual,
      bonificacaoLiberacaoPercentual: regra.bonificacaoLiberacaoPercentual,
      reembolsoPercentual: regra.reembolsoPercentual,
      seguroPercentual: regra.seguroPercentual,
      assistenciaValorPorCliente: regra.assistenciaValorPorCliente,
    });
    setCompetenciaRegra(proximaCompetenciaLocal());
    setDialogRegraAberto(true);
  }

  function abrirRetornoRegraGeral() {
    setTipoAcaoRegra("geral");
    setCompetenciaRegra(proximaCompetenciaLocal());
    setDialogRegraAberto(true);
  }

  async function salvarAlteracaoRegra() {
    if (!colaborador || !competenciaRegra) return;

    try {
      setSalvandoRegra(true);
      await adicionarRegraComissaoColaborador(
        colaborador.id,
        competenciaRegra,
        tipoAcaoRegra === "geral" ? null : regrasEdicao
      );
      setDialogRegraAberto(false);
      setNotificacao({
        tipo: "sucesso",
        titulo: "Regra atualizada",
        mensagem: tipoAcaoRegra === "geral"
          ? `Retorno à regra geral programado para ${formatarCompetencia(competenciaRegra)}.`
          : `Nova regra personalizada programada para ${formatarCompetencia(competenciaRegra)}.`,
      });
    } catch (error) {
      console.error("Erro ao atualizar regra de comissão:", error);
      setNotificacao({
        tipo: "erro",
        titulo: "Não foi possível salvar a regra",
        mensagem: error instanceof Error
          ? error.message
          : "Ocorreu um erro inesperado. Tente novamente.",
      });
    } finally {
      setSalvandoRegra(false);
    }
  }

  if (carregando) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-slate-400">
          Carregando colaborador...
        </p>
      </div>
    );
  }

  if (!colaborador) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <UserRound size={26} />
        </div>

        <h1 className="mt-4 text-lg font-semibold text-slate-800">
          Colaborador não encontrado
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          O colaborador pode ter sido removido ou o
          endereço é inválido.
        </p>

        <Link
          href="/admin/colaboradores"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#f97316] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ea580c]"
        >
          <ArrowLeft size={17} />
          Voltar para colaboradores
        </Link>
      </div>
    );
  }

  const competenciaAtual = competenciaAtualLocal();
  const regraVigente = [...(colaborador.historicoRegrasComissao ?? [])]
    .filter((item) => item.competenciaInicio <= competenciaAtual)
    .sort((a, b) => b.competenciaInicio.localeCompare(a.competenciaInicio))[0];
  const regraPersonalizadaVigente = regraVigente?.regras ?? null;

  return (
    <div className="space-y-6">
      {notificacao && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 top-20 z-[200] flex w-[min(92vw,420px)] items-start gap-3 rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl ${
            notificacao.tipo === "sucesso"
              ? "border-emerald-300/60 bg-white/90 text-emerald-950 dark:border-emerald-400/25 dark:bg-slate-900/90 dark:text-emerald-100"
              : "border-red-300/60 bg-white/92 text-red-950 dark:border-red-400/25 dark:bg-slate-900/92 dark:text-red-100"
          }`}
        >
          {notificacao.tipo === "sucesso"
            ? <CheckCircle2 size={21} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            : <AlertCircle size={21} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{notificacao.titulo}</p>
            <p className="mt-1 text-sm leading-5 opacity-85">{notificacao.mensagem}</p>
          </div>
          <button
            type="button"
            onClick={() => setNotificacao(null)}
            aria-label="Fechar notificação"
            className="rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
          >
            <X size={17} />
          </button>
        </div>
      )}
      {/* Cabeçalho */}
      <div>
        <Link
          href="/admin/colaboradores"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#ea580c]"
        >
          <ArrowLeft size={17} />
          Voltar para colaboradores
        </Link>
      </div>

      {/* Perfil */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-xl font-bold text-[#ea580c]">
              {colaborador.nome
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  {colaborador.nome}
                </h1>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    colaborador.ativo
                      ? "bg-green-50 text-green-600"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {colaborador.ativo
                    ? "Ativo"
                    : "Inativo"}
                </span>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                {colaborador.cargo ||
                  "Cargo não informado"}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Link
              href={`/admin/colaboradores/${colaborador.id}/editar`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <Edit3 size={17} />
              Editar
            </Link>

            <button
              type="button"
              onClick={abrirDialogStatus}
              disabled={alterandoStatus}
              className={`inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold transition ${
                colaborador.ativo
                  ? "border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                  : "bg-green-600 text-white hover:bg-green-700"
              } disabled:opacity-60`}
            >
              {alterandoStatus
                ? "Alterando..."
                : colaborador.ativo
                  ? "Desativar"
                  : "Ativar"}
            </button>
          </div>
        </div>
      </section>

      {/* Informações */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6">
            <h2 className="font-semibold text-slate-900">
              Dados pessoais
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Informações cadastradas.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <UserRound
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  Nome completo
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {colaborador.nome}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <UserRound
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  CPF
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {colaborador.cpf ||
                    "Não informado"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CalendarDays
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  Data de admissão
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {formatarData(
                    colaborador.dataAdmissao
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-6">
            <h2 className="font-semibold text-slate-900">
              Contato e função
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Informações profissionais.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <Mail
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  E-mail
                </p>

                <p className="mt-1 break-all text-sm font-medium text-slate-700">
                  {colaborador.email ||
                    "Não informado"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  Telefone
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {colaborador.telefone ||
                    "Não informado"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <BriefcaseBusiness
                size={18}
                className="mt-0.5 text-slate-400"
              />

              <div>
                <p className="text-xs text-slate-400">
                  Cargo / função
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {colaborador.cargo ||
                    "Não informado"}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Regra de comissão personalizada — só aparece quando há regra individual vigente. */}
      {regraPersonalizadaVigente && regraVigente && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#f97316]">
                  <Wallet size={19} />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">Regra de comissão</h2>
                  <p className="mt-1 text-xs text-slate-400">Regra personalizada aplicada a este colaborador.</p>
                </div>
              </div>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
              Personalizada
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { titulo: "Comissão por liberação", valor: `${regraPersonalizadaVigente.liberacaoPercentual}%` },
              { titulo: "Bonificação sobre liberação", valor: `${regraPersonalizadaVigente.bonificacaoLiberacaoPercentual}%` },
              { titulo: "Comissão por reembolso", valor: `${regraPersonalizadaVigente.reembolsoPercentual}%` },
              { titulo: "Comissão sobre seguros", valor: `${regraPersonalizadaVigente.seguroPercentual}%` },
              { titulo: "Comissão por assistência", valor: formatarMoeda(regraPersonalizadaVigente.assistenciaValorPorCliente) },
            ].map((item) => (
              <div key={item.titulo} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <p className="text-xs text-slate-500">{item.titulo}</p>
                <p className="mt-2 text-base font-bold text-slate-800">{item.valor}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Vigente desde <strong className="font-semibold text-slate-700">{formatarCompetencia(regraVigente.competenciaInicio)}</strong>
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => abrirEdicaoRegra(regraPersonalizadaVigente)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <Pencil size={15} /> Editar regra
              </button>
              <button
                type="button"
                onClick={abrirRetornoRegraGeral}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                <RotateCcw size={15} /> Voltar à regra geral
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Desempenho */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6">
          <h2 className="font-semibold text-slate-900">
            Desempenho
          </h2>

          <p className="mt-1 text-xs text-slate-400">
            Indicadores do colaborador.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-[#f97316]">
              <Target size={18} />
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Meta mensal
            </p>

            <p className="mt-1 text-lg font-bold text-slate-800">
              {formatarMoeda(
                colaborador.metaMensal
              )}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Target size={18} />
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Produção
            </p>

            <p className="mt-1 text-lg font-bold text-slate-800">
              R$ 0,00
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <Wallet size={18} />
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Comissão
            </p>

            <p className="mt-1 text-lg font-bold text-slate-800">
              R$ 0,00
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <Wallet size={18} />
            </div>

            <p className="mt-4 text-xs text-slate-400">
              Bonificação
            </p>

            <p className="mt-1 text-lg font-bold text-slate-800">
              R$ 0,00
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
          <p className="text-sm font-medium text-slate-600">
            Os dados de produção e comissão aparecerão aqui.
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Eles serão calculados automaticamente quando o
            módulo de resultados estiver configurado.
          </p>
        </div>
      </section>

      {dialogRegraAberto && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !salvandoRegra) setDialogRegraAberto(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-regra-titulo"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="dialog-regra-titulo" className="text-lg font-bold text-slate-900 dark:text-white">
                  {tipoAcaoRegra === "geral" ? "Voltar à regra geral" : "Editar regra de comissão"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {tipoAcaoRegra === "geral"
                    ? `A regra geral será aplicada a ${colaborador.nome} a partir da competência escolhida.`
                    : `A alteração será registrada como uma nova versão, preservando as competências anteriores.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDialogRegraAberto(false)}
                disabled={salvandoRegra}
                aria-label="Fechar"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Competência de início
              </label>
              <input
                type="month"
                min={competenciaAtualLocal()}
                value={competenciaRegra}
                onChange={(event) => setCompetenciaRegra(event.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#f97316] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {tipoAcaoRegra === "editar" ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {([
                  ["liberacaoPercentual", "Comissão por liberação", "%"],
                  ["bonificacaoLiberacaoPercentual", "Bonificação sobre liberação", "%"],
                  ["reembolsoPercentual", "Comissão por reembolso", "%"],
                  ["seguroPercentual", "Comissão sobre seguros", "%"],
                  ["assistenciaValorPorCliente", "Comissão por assistência", "R$"],
                ] as const).map(([campo, titulo, unidade]) => (
                  <div key={campo}>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{titulo}</label>
                    <div className="flex h-11 items-center rounded-xl border border-slate-200 bg-white px-3 focus-within:border-[#f97316] dark:border-slate-700 dark:bg-slate-800">
                      <span className="mr-2 text-xs text-slate-400">{unidade}</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={regrasEdicao[campo]}
                        onChange={(event) => setRegrasEdicao((atual) => ({ ...atual, [campo]: Math.max(0, Number(event.target.value)) }))}
                        className="w-full bg-transparent text-sm font-semibold text-slate-800 outline-none dark:text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800 dark:border-orange-900/50 dark:bg-orange-950/30 dark:text-orange-200">
                A partir desta competência, o colaborador utilizará os percentuais e valores definidos nas configurações gerais. As regras personalizadas anteriores continuarão registradas no histórico.
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDialogRegraAberto(false)}
                disabled={salvandoRegra}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={salvarAlteracaoRegra}
                disabled={salvandoRegra || !competenciaRegra}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition disabled:opacity-50 ${
                  tipoAcaoRegra === "geral" ? "bg-orange-600 hover:bg-orange-700" : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                <Save size={16} />
                {salvandoRegra ? "Salvando..." : tipoAcaoRegra === "geral" ? "Confirmar retorno à regra geral" : "Salvar nova regra"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialogStatusAberto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fecharDialogStatus();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-status-titulo"
            aria-describedby="dialog-status-descricao"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  colaborador.ativo
                    ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                    : "bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-400"
                }`}
              >
                <UserRound size={20} />
              </div>

              <div className="min-w-0">
                <h2
                  id="dialog-status-titulo"
                  className="text-base font-bold text-slate-900 dark:text-white"
                >
                  {colaborador.ativo
                    ? "Desativar colaborador?"
                    : "Ativar colaborador?"}
                </h2>

                <p
                  id="dialog-status-descricao"
                  className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400"
                >
                  {colaborador.ativo ? (
                    <>
                      Tem certeza que deseja desativar{" "}
                      <strong className="font-semibold text-slate-700 dark:text-slate-200">
                        {colaborador.nome}
                      </strong>
                      ? O acesso ao sistema será interrompido,
                      mas os dados e o histórico serão mantidos.
                    </>
                  ) : (
                    <>
                      Deseja reativar{" "}
                      <strong className="font-semibold text-slate-700 dark:text-slate-200">
                        {colaborador.nome}
                      </strong>
                      ? O colaborador poderá acessar o sistema
                      novamente.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={fecharDialogStatus}
                disabled={alterandoStatus}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={confirmarAlteracaoStatus}
                disabled={alterandoStatus}
                className={`inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  colaborador.ativo
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {alterandoStatus
                  ? "Alterando..."
                  : colaborador.ativo
                    ? "Desativar colaborador"
                    : "Ativar colaborador"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}