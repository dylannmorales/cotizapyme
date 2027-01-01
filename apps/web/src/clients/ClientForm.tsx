import { useState, type FormEvent } from "react";
import { InputField } from "../Field";
import { useSave } from "../useSave";
import { createClient } from "./api";

export function ClientForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { errors, failed, saving, save } = useSave();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(
      () => createClient({ name, email }),
      () => {
        setName("");
        setEmail("");
        onCreated();
      },
    );
  }

  // noValidate deja la validación en la API, para mostrar siempre los mismos mensajes.
  return (
    <form onSubmit={handleSubmit} noValidate>
      <InputField
        id="client-name"
        label="Nombre"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
        disabled={saving}
      />
      <InputField
        id="client-email"
        label="Correo (opcional)"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={errors.email}
        disabled={saving}
      />
      <button type="submit" disabled={saving}>
        {saving ? "Guardando…" : "Guardar cliente"}
      </button>
      {failed && <p role="alert">No se pudo guardar el cliente. Inténtalo de nuevo.</p>}
    </form>
  );
}
