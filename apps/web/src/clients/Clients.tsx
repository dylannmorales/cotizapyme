import { LoadError } from "../LoadError";
import type { Loaded } from "../useLoad";
import type { Client } from "./api";
import { ClientForm } from "./ClientForm";

export function Clients({ clients }: { clients: Loaded<Client[]> }) {
  const { data: items, failed, reload } = clients;
  return (
    <section aria-labelledby="clients-title">
      <h2 id="clients-title">Clientes</h2>
      <ClientForm onCreated={reload} />
      {failed && <LoadError message="No se pudo cargar la lista de clientes." onRetry={reload} />}
      {!items && !failed && <p>Cargando clientes…</p>}
      {items?.length === 0 && <p>Aún no hay clientes. Agrega el primero.</p>}
      {items && items.length > 0 && (
        <ul>
          {items.map((client) => (
            <li key={client.id}>
              <strong>{client.name}</strong> <span>{client.email ?? "Sin correo"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
