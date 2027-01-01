import type { Client } from "../clients/api";
import { LoadError } from "../LoadError";
import { useLoad, type Loaded } from "../useLoad";
import { listQuotes } from "./api";
import { QuoteForm } from "./QuoteForm";
import { QuoteItem } from "./QuoteItem";

interface QuotesProps {
  clients: Loaded<Client[]>;
  /** Avisa que se creó una cotización o cambió un estado. */
  onChanged: () => void;
}

export function Quotes({ clients, onChanged }: QuotesProps) {
  const { data: items, failed, reload } = useLoad(listQuotes);

  function handleChanged() {
    reload();
    onChanged();
  }

  return (
    <section className="quotes" aria-labelledby="quotes-title">
      <h2 id="quotes-title">Cotizaciones</h2>
      {clients.data?.length === 0 && <p>Para crear una cotización, primero agrega un cliente.</p>}
      {clients.data && clients.data.length > 0 && (
        <details>
          <summary>Nueva cotización</summary>
          <QuoteForm clients={clients.data} onCreated={handleChanged} />
        </details>
      )}
      {failed && <LoadError message="No se pudo cargar la lista de cotizaciones." onRetry={reload} />}
      {!items && !failed && <p>Cargando cotizaciones…</p>}
      {items?.length === 0 && <p>Aún no hay cotizaciones.</p>}
      {items && items.length > 0 && (
        <ul className="list">
          {items.map((quote) => (
            <QuoteItem key={quote.id} quote={quote} onChanged={handleChanged} />
          ))}
        </ul>
      )}
    </section>
  );
}
