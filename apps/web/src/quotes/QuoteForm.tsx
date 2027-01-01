import { useState, type FormEvent } from "react";
import type { Client } from "../clients/api";
import { InputField, SelectField } from "../Field";
import { useSave } from "../useSave";
import { parseAmount } from "./amount";
import { createQuote } from "./api";

export function QuoteForm({ clients, onCreated }: { clients: Client[]; onCreated: () => void }) {
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const { errors, failed, saving, save } = useSave();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(
      () => createQuote({ clientId, title, amount: parseAmount(amount) }),
      () => {
        setClientId("");
        setTitle("");
        setAmount("");
        onCreated();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <SelectField
        id="quote-client"
        label="Cliente"
        value={clientId}
        onChange={(event) => setClientId(event.target.value)}
        error={errors.clientId}
        disabled={saving}
      >
        <option value="">Elige un cliente</option>
        {clients.map((client) => (
          <option key={client.id} value={client.id}>
            {client.email ? `${client.name} (${client.email})` : client.name}
          </option>
        ))}
      </SelectField>
      <InputField
        id="quote-title"
        label="Detalle"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={errors.title}
        disabled={saving}
      />
      <InputField
        id="quote-amount"
        label="Monto en pesos"
        inputMode="numeric"
        value={amount}
        onChange={(event) => setAmount(event.target.value)}
        error={errors.amount}
        disabled={saving}
      />
      <button type="submit" disabled={saving}>
        {saving ? "Guardando…" : "Guardar cotización"}
      </button>
      {failed && <p role="alert">No se pudo guardar la cotización. Inténtalo de nuevo.</p>}
    </form>
  );
}
