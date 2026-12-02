import type { Unsubscribe } from "firebase/firestore";

/**
 * Centraliza os listeners em tempo real do Firestore para que
 * todos sejam encerrados antes de remover a sessão autenticada.
 */
const listenersAtivos = new Set<Unsubscribe>();

export function registrarListenerFirestore(
  unsubscribeOriginal: Unsubscribe
): Unsubscribe {
  listenersAtivos.add(unsubscribeOriginal);
  let encerrado = false;

  return () => {
    if (encerrado) return;
    encerrado = true;
    listenersAtivos.delete(unsubscribeOriginal);
    unsubscribeOriginal();
  };
}

export function cancelarTodosListenersFirestore(): void {
  for (const unsubscribe of Array.from(listenersAtivos)) {
    try {
      unsubscribe();
    } catch (error) {
      console.warn("Não foi possível encerrar um listener do Firestore:", error);
    }
  }

  listenersAtivos.clear();
}
