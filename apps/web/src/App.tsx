import { useEffect, useState } from "react";
import { Session } from "./session/Session";
import { Workspace } from "./Workspace";

const MESSAGES = {
  checking: "Comprobando el sistema…",
  available: "Sistema disponible",
  unavailable: "Sistema no disponible",
};

export function App() {
  const [status, setStatus] = useState<keyof typeof MESSAGES>("checking");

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
    <>
      <header className="app-header">
        <h1>CotizaPyme</h1>
      </header>
      <main>
        <Session>
          <Workspace />
        </Session>
      </main>
      <footer className="app-footer">
        <p role="status" data-status={status}>
          {MESSAGES[status]}
        </p>
      </footer>
    </>
  );
}
