import { LoadError } from "../LoadError";
import { formatAmount } from "../quotes/amount";
import { STATUS_LABELS, type QuoteSummary } from "../quotes/api";
import type { Loaded } from "../useLoad";
import { formatPercent, formatWaiting } from "./format";

export function Dashboard({ summary }: { summary: Loaded<QuoteSummary> }) {
  const { data, failed, reload } = summary;
  return (
    <section aria-labelledby="dashboard-title">
      <h2 id="dashboard-title">Panel</h2>
      {failed && <LoadError message="No se pudo cargar el panel." onRetry={reload} />}
      {!data && !failed && <p>Cargando panel…</p>}
      {data && <Summary summary={data} />}
    </section>
  );
}

function Summary({ summary: { pending, won, lost, closeRate } }: { summary: QuoteSummary }) {
  const now = Date.now();
  return (
    <>
      <dl className="totals">
        <div>
          <dt>Pendientes</dt>
          <dd>
            <strong>{pending.count}</strong> por {formatAmount(pending.amount)}
          </dd>
        </div>
        <div>
          <dt>Porcentaje de cierre</dt>
          <dd>
            {closeRate === null ? (
              "Aún no hay cotizaciones ganadas ni perdidas"
            ) : (
              <>
                <strong>{formatPercent(closeRate)}</strong> (ganadas: {won}, perdidas: {lost})
              </>
            )}
          </dd>
        </div>
      </dl>
      {pending.oldest.length > 0 && (
        <>
          <h3>Para dar seguimiento</h3>
          {pending.count > pending.oldest.length && (
            <p>
              Las {pending.oldest.length} con más tiempo sin movimiento, de {pending.count} pendientes.
            </p>
          )}
          <ul className="list">
            {pending.oldest.map((quote) => (
              <li key={quote.id} className="client">
                <strong>{quote.title}</strong> <span>{quote.client.name}</span>{" "}
                <span className="secondary">
                  {STATUS_LABELS[quote.status]}, {formatWaiting(quote.statusChangedAt, now)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
