import { LoadError } from "../LoadError";
import type { Loaded } from "../useLoad";
import type { Client } from "./api";
import { ClientForm } from "./ClientForm";

export function Clients({ clients }: { clients: Loaded<Client[]> }) {
  const { data: items, failed, reload } = clients;
  return (
    <section className="clients" aria-labelledby="clients-title">
      <h2 id="clients-title">Clientes</h2>
      <details>
        <summary>Nuevo cliente</summary>
        <ClientForm onCreated={reload} />
      </details>
      {failed && <LoadError message="No se pudo cargar la lista de clientes." onRetry={reload} />}
      {!items && !failed && <p>Cargando clientes…</p>}
      {items?.length === 0 && <p>Aún no hay clientes. Agrega el primero.</p>}
      {items && items.length > 0 && (
        <ul className="list">
          {items.map((client) => (
            <li key={client.id} className="client">
              <strong>{client.name}</strong> <span className="secondary">{client.email ?? "Sin correo"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
