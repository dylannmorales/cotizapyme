import { useRef, useState } from "react";
import type { FieldErrors, SaveResult } from "./http";

/** Guarda datos de a un envío por vez y conserva los errores para mostrarlos. */
export function useSave() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  // El estado se actualiza en el siguiente render. La referencia cambia al instante
  // y evita que un doble clic envíe el formulario dos veces.
  const inFlight = useRef(false);

  async function save<T>(send: () => Promise<SaveResult<T>>, onSaved: () => void): Promise<void> {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setErrors({});
    setFailed(false);
    try {
      const result = await send();
      if (result.ok) onSaved();
      else setErrors(result.fields);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { errors, failed, saving, save };
}
