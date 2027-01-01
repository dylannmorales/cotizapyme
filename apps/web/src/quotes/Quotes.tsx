import type { Client } from "../clients/api";
import { LoadError } from "../LoadError";
import { useList, type List } from "../useList";
import { listQuotes } from "./api";
import { QuoteForm } from "./QuoteForm";
import { QuoteItem } from "./QuoteItem";

export function Quotes({ clients }: { clients: List<Client> }) {
  const { items, failed, reload } = useList(listQuotes);
  return (
    <section aria-labelledby="quotes-title">
      <h2 id="quotes-title">Cotizaciones</h2>
      {clients.items?.length === 0 && <p>Para crear una cotización, primero agrega un cliente.</p>}
      {clients.items && clients.items.length > 0 && <QuoteForm clients={clients.items} onCreated={reload} />}
      {failed && <LoadError message="No se pudo cargar la lista de cotizaciones." onRetry={reload} />}
      {!items && !failed && <p>Cargando cotizaciones…</p>}
      {items?.length === 0 && <p>Aún no hay cotizaciones.</p>}
      {items && items.length > 0 && (
        <ul>
          {items.map((quote) => (
            <QuoteItem key={quote.id} quote={quote} onChanged={reload} />
          ))}
        </ul>
      )}
    </section>
  );
}
