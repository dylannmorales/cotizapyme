import { useEffect, useState } from "react";
import { listClients } from "./clients/api";
import { Clients } from "./clients/Clients";
import { Dashboard } from "./dashboard/Dashboard";
import { getSummary } from "./quotes/api";
import { Quotes } from "./quotes/Quotes";
import { useLoad } from "./useLoad";

const MESSAGES = {
  checking: "Comprobando el sistema…",
  available: "Sistema disponible",
  unavailable: "Sistema no disponible",
};

export function App() {
  const [status, setStatus] = useState<keyof typeof MESSAGES>("checking");
  // Se comparte: un cliente nuevo debe aparecer también al crear una cotización.
  const clients = useLoad(listClients);
  const summary = useLoad(getSummary);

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
      <Dashboard summary={summary} />
      <Quotes clients={clients} onChanged={summary.reload} />
      <Clients clients={clients} />
    </main>
  );
}
