import { doc, getDoc, onSnapshot, setDoc, Timestamp } from "firebase/firestore";
import { db } from "./firebase";
import { registrarListenerFirestore } from "./firestore-listeners";

export type EstiloVisual = "atual" | "liquid-glass";
const aparenciaRef = doc(db, "configuracoes", "aparencia");

export async function buscarEstiloVisual(): Promise<EstiloVisual> {
  const snapshot = await getDoc(aparenciaRef);
  return snapshot.exists() && snapshot.data().estiloVisual === "liquid-glass"
    ? "liquid-glass"
    : "atual";
}

export async function salvarEstiloVisual(estiloVisual: EstiloVisual) {
  await setDoc(aparenciaRef, { estiloVisual, atualizadoEm: Timestamp.now() }, { merge: true });
}

export function observarEstiloVisual(callback: (estilo: EstiloVisual) => void) {
  return registrarListenerFirestore(onSnapshot(aparenciaRef, (snapshot) => {
    callback(snapshot.exists() && snapshot.data().estiloVisual === "liquid-glass"
      ? "liquid-glass"
      : "atual");
  }));
}
