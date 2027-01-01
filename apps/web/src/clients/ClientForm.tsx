import { useRef, useState, type FormEvent } from "react";
import { createClient, type FieldErrors } from "./api";

export function ClientForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // El estado se actualiza en el siguiente render. La referencia cambia al instante
  // y evita que un doble clic envíe el formulario dos veces.
  const inFlight = useRef(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setErrors({});
    setFailed(false);
    try {
      const result = await createClient({ name, email });
      if (result.ok) {
        setName("");
        setEmail("");
        onCreated();
      } else {
        setErrors(result.fields);
      }
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  // noValidate deja la validación en la API, para mostrar siempre los mismos mensajes.
  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field id="client-name" label="Nombre" value={name} onChange={setName} error={errors.name} disabled={saving} />
      <Field
        id="client-email"
        label="Correo (opcional)"
        type="email"
        value={email}
        onChange={setEmail}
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

interface FieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled: boolean;
}

function Field({ id, label, type = "text", value, onChange, error, disabled }: FieldProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
