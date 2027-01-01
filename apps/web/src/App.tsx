import { useEffect, useState } from "react";
import { listClients } from "./clients/api";
import { Clients } from "./clients/Clients";
import { Quotes } from "./quotes/Quotes";
import { useList } from "./useList";

const MESSAGES = {
  checking: "Comprobando el sistema…",
  available: "Sistema disponible",
  unavailable: "Sistema no disponible",
};

export function App() {
  const [status, setStatus] = useState<keyof typeof MESSAGES>("checking");
  // Se comparte: un cliente nuevo debe aparecer también al crear una cotización.
  const clients = useList(listClients);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((res) => setStatus(res.ok ? "available" : "unavailable"))
      .catch(() => {
        // Si se canceló al desmontar el componente, no es una falla real.
        if (!controller.signal.aborted) setStatus("unavailable");
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>CotizaPyme</h1>
      <p role="status">{MESSAGES[status]}</p>
      <Quotes clients={clients} />
      <Clients clients={clients} />
    </main>
  );
}
