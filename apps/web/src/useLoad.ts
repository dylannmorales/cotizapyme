import { useEffect, useState } from "react";

export interface Loaded<T> {
  /** undefined mientras no llega la primera respuesta. */
  data: T | undefined;
  failed: boolean;
  reload: () => void;
}

/** Pide datos a la API. "load" debe ser una función estable, definida fuera del componente. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>): Loaded<T> {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  // Al cambiar, vuelve a pedir los datos. Así el orden y los cálculos los decide la API.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((next) => {
        // Evita que una respuesta antigua reemplace a una más nueva.
        if (controller.signal.aborted) return;
        setData(() => next);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [load, version]);

  return { data, failed, reload: () => setVersion((current) => current + 1) };
}
