"use client";

import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { observarEstiloVisual } from "@/lib/aparencia";

export default function VisualStyleProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let cancelarAparencia: (() => void) | undefined;
    const cancelarAuth = onAuthStateChanged(auth, (usuario) => {
      cancelarAparencia?.();
      cancelarAparencia = undefined;
      if (!usuario) {
        document.documentElement.dataset.visualStyle = "atual";
        return;
      }
      cancelarAparencia = observarEstiloVisual((estilo) => {
        document.documentElement.dataset.visualStyle = estilo;
      });
    });

    return () => {
      cancelarAuth();
      cancelarAparencia?.();
    };
  }, []);

  return children;
}
