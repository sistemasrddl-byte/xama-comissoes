import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  runTransaction,
  
} from "firebase/firestore";

import { db } from "./firebase";
import { registrarListenerFirestore } from "./firestore-listeners";
import { RegraComissaoVigencia, RegrasComissao } from "./configuracoes-comissoes";

export interface Colaborador {
  id: string;
  nome: string;
  primeiroNome: string;
  sobrenome: string;
  email: string;
  telefone: string;
  cpf: string;
  dataAdmissao: string;
  cargo: string;
  metaMensal: number;
  ativo: boolean;
  criadoEm?: Timestamp;
  historicoRegrasComissao?: RegraComissaoVigencia[];
}

export interface NovoColaborador {
  nome: string;
  primeiroNome: string;
  sobrenome: string;
  email: string;
  telefone: string;
  cpf: string;
  dataAdmissao: string;
  cargo: string;
  metaMensal: number;
  ativo: boolean;
}

export interface AtualizarColaborador {
  nome: string;
  primeiroNome: string;
  sobrenome: string;
  email: string;
  telefone: string;
  cpf: string;
  dataAdmissao: string;
  cargo: string;
  metaMensal: number;
  ativo: boolean;
}

export function obterPrimeiroNome(
  colaborador: Pick<
    Colaborador,
    "nome" | "primeiroNome"
  >
) {
  return (
    colaborador.primeiroNome?.trim() ||
    colaborador.nome.trim().split(/\\s+/)[0] ||
    "Colaborador"
  );
}

const colaboradoresRef = collection(
  db,
  "colaboradores"
);

export async function criarColaborador(
  dados: NovoColaborador
) {
  return addDoc(colaboradoresRef, {
    ...dados,
    criadoEm: Timestamp.now(),
  });
}

export function observarColaboradores(
  callback: (colaboradores: Colaborador[]) => void
) {
  const q = query(
    colaboradoresRef,
    orderBy("criadoEm", "desc")
  );

  return registrarListenerFirestore(onSnapshot(q, (snapshot) => {
    const colaboradores: Colaborador[] =
      snapshot.docs.map((documento) => ({
        id: documento.id,
        ...(documento.data() as Omit<
          Colaborador,
          "id"
        >),
      }));

    callback(colaboradores);
  }));
}

export function observarColaborador(
  id: string,
  callback: (colaborador: Colaborador | null) => void
) {
  const colaboradorRef = doc(
    db,
    "colaboradores",
    id
  );

  return registrarListenerFirestore(onSnapshot(colaboradorRef, (snapshot) => {
    if (!snapshot.exists()) {
      callback(null);
      return;
    }

    callback({
      id: snapshot.id,
      ...(snapshot.data() as Omit<
        Colaborador,
        "id"
      >),
    });
  }));
}

export async function atualizarColaborador(
  id: string,
  dados: AtualizarColaborador
) {
  const colaboradorRef = doc(
    db,
    "colaboradores",
    id
  );

  return updateDoc(colaboradorRef, {
    ...dados,
    atualizadoEm: Timestamp.now(),
  });
}

export async function alterarStatusColaborador(
  id: string,
  ativo: boolean
) {
  const colaboradorRef = doc(
    db,
    "colaboradores",
    id
  );

  return updateDoc(colaboradorRef, {
    ativo,
    atualizadoEm: Timestamp.now(),
  });
}

/**
 * Registra uma regra por competência.
 * Se a competência já existir, atualiza aquela versão e guarda os valores
 * anteriores em revisoes para auditoria, sem criar duas entradas concorrentes.
 */
export async function adicionarRegraComissaoColaborador(
  colaboradorId: string,
  competenciaInicio: string,
  regras: RegrasComissao | null
) {
  const colaboradorRef = doc(db, "colaboradores", colaboradorId);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(colaboradorRef);
    if (!snapshot.exists()) throw new Error("Colaborador não encontrado.");

    const dados = snapshot.data();
    const historico = Array.isArray(dados.historicoRegrasComissao)
      ? dados.historicoRegrasComissao as RegraComissaoVigencia[]
      : [];

    const indiceExistente = historico.findIndex(
      (item) => item.competenciaInicio === competenciaInicio
    );
    const agora = Timestamp.now();
    let novoHistorico: RegraComissaoVigencia[];

    if (indiceExistente >= 0) {
      const existente = historico[indiceExistente];
      const revisoes = [
        ...(existente.revisoes ?? []),
        { regrasAnteriores: existente.regras, alteradoEm: agora },
      ];

      novoHistorico = historico.map((item, indice) =>
        indice === indiceExistente
          ? { ...item, regras, revisoes }
          : item
      );
    } else {
      novoHistorico = [
        ...historico,
        { competenciaInicio, regras, criadoEm: agora },
      ];
    }

    novoHistorico.sort((a, b) =>
      a.competenciaInicio.localeCompare(b.competenciaInicio)
    );

    transaction.update(colaboradorRef, {
      historicoRegrasComissao: novoHistorico,
      atualizadoEm: agora,
    });
  });
}
