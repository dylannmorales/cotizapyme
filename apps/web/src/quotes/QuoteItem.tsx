import { useState } from "react";
import { useSave } from "../useSave";
import { formatAmount } from "./amount";
import { changeStatus, STATUS_LABELS, type Quote, type QuoteStatus } from "./api";

const dateFormatter = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium" });

export function QuoteItem({ quote, onChanged }: { quote: Quote; onChanged: () => void }) {
  // Estado confirmado por la API que la lista todavía no refleja.
  const [saved, setSaved] = useState({ from: quote, status: quote.status });
  const { errors, failed, saving, save } = useSave();
  // Cuando llega una lista nueva, manda lo que diga la lista.
  const status = saved.from === quote ? saved.status : quote.status;

  function handleChange(next: QuoteStatus) {
    void save(
      () => changeStatus(quote.id, next),
      () => {
        setSaved({ from: quote, status: next });
        onChanged();
      },
    );
  }

  return (
    <li className="quote">
      <strong>{quote.title}</strong> <span>{quote.client.name}</span>{" "}
      <span className="amount">{formatAmount(quote.amount)}</span>{" "}
      <time className="secondary" dateTime={quote.sentAt}>
        {dateFormatter.format(new Date(quote.sentAt))}
      </time>{" "}
      <select
        aria-label={`Estado de ${quote.title}`}
        data-status={status}
        value={status}
        disabled={saving}
        onChange={(event) => handleChange(event.target.value as QuoteStatus)}
      >
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {(failed || errors.status) && <p role="alert">No se pudo cambiar el estado. Inténtalo de nuevo.</p>}
    </li>
  );
}
