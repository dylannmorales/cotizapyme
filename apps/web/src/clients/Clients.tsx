import { useEffect, useState } from "react";
import { listClients, type Client } from "./api";
import { ClientForm } from "./ClientForm";

export function Clients() {
  const [clients, setClients] = useState<Client[]>();
  const [failed, setFailed] = useState(false);
  // Al cambiar, vuelve a pedir la lista. Así el orden siempre lo decide la API.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listClients(controller.signal)
      .then((list) => {
        setClients(list);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [version]);

  const reload = () => setVersion((current) => current + 1);

  return (
    <section aria-labelledby="clients-title">
      <h2 id="clients-title">Clientes</h2>
      <ClientForm onCreated={reload} />
      {failed && (
        <div role="alert">
          <p>No se pudo cargar la lista de clientes.</p>
          <button type="button" onClick={reload}>
            Reintentar
          </button>
        </div>
      )}
      {!clients && !failed && <p>Cargando clientes…</p>}
      {clients?.length === 0 && <p>Aún no hay clientes. Agrega el primero.</p>}
      {clients && clients.length > 0 && (
        <ul>
          {clients.map((client) => (
            <li key={client.id}>
              <strong>{client.name}</strong> <span>{client.email ?? "Sin correo"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
