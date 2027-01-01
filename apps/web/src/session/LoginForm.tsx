import { useState, type FormEvent } from "react";
import { InputField } from "../Field";
import { useSave } from "../useSave";
import { login } from "./api";

export function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { errors, failed, saving, save } = useSave();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save(() => login({ email, password }), onLogin);
  }

  return (
    <form className="login" onSubmit={handleSubmit} noValidate aria-labelledby="login-title">
      <h2 id="login-title">Iniciar sesión</h2>
      <InputField
        id="login-email"
        label="Correo"
        type="email"
        autoComplete="username"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={saving}
      />
      <InputField
        id="login-password"
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={errors.password}
        disabled={saving}
      />
      <button type="submit" disabled={saving}>
        {saving ? "Entrando…" : "Entrar"}
      </button>
      {failed && <p role="alert">No se pudo iniciar sesión. Inténtalo de nuevo.</p>}
    </form>
  );
}
