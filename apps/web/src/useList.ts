import { useEffect, useState } from "react";

export interface List<T> {
  /** undefined mientras no llega la primera respuesta. */
  items: T[] | undefined;
  failed: boolean;
  reload: () => void;
}

/** Carga una lista. "load" debe ser una función estable, definida fuera del componente. */
export function useList<T>(load: (signal: AbortSignal) => Promise<T[]>): List<T> {
  const [items, setItems] = useState<T[]>();
  const [failed, setFailed] = useState(false);
  // Al cambiar, vuelve a pedir la lista. Así el orden siempre lo decide la API.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((list) => {
        // Evita que una respuesta antigua reemplace a una más nueva.
        if (controller.signal.aborted) return;
        setItems(list);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [load, version]);

  return { items, failed, reload: () => setVersion((current) => current + 1) };
}
