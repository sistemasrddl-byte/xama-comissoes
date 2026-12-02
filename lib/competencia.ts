/**
 * Retorna a competência do mês vigente no fuso local do navegador.
 * Formato: YYYY-MM.
 */
export function obterCompetenciaAtual(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  return `${ano}-${mes}`;
}
