import { listClients } from "./clients/api";
import { Clients } from "./clients/Clients";
import { Dashboard } from "./dashboard/Dashboard";
import { getSummary } from "./quotes/api";
import { Quotes } from "./quotes/Quotes";
import { useLoad } from "./useLoad";

/** Página de trabajo, para quien ya inició sesión. */
export function Workspace() {
  // Se comparte: un cliente nuevo debe aparecer también al crear una cotización.
  const clients = useLoad(listClients);
  const summary = useLoad(getSummary);
  return (
    <>
      <Dashboard summary={summary} />
      <Quotes clients={clients} onChanged={summary.reload} />
      <Clients clients={clients} />
    </>
  );
}
