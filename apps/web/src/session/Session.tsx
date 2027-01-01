import { useEffect, type ReactNode } from "react";
import { onSessionExpired } from "../http";
import { LoadError } from "../LoadError";
import { useLoad } from "../useLoad";
import { useSave } from "../useSave";
import { getUser, logout } from "./api";
import { LoginForm } from "./LoginForm";

/** Muestra su contenido solo a quien inició sesión. La API es la que protege los datos. */
export function Session({ children }: { children: ReactNode }) {
  const { data: user, failed, reload } = useLoad(getUser);

  // Si la sesión venció, la API responde que no hay usuario y aparece el ingreso.
  useEffect(() => onSessionExpired(reload));

  if (failed) return <LoadError message="No se pudo comprobar tu sesión." onRetry={reload} />;
  if (user === undefined) return <p>Comprobando tu sesión…</p>;
  if (user === null) return <LoginForm onLogin={reload} />;
  return (
    <>
      <LogoutButton email={user.email} onLogout={reload} />
      {children}
    </>
  );
}

function LogoutButton({ email, onLogout }: { email: string; onLogout: () => void }) {
  const { failed, saving, save } = useSave();
  return (
    <div className="account">
      <span>{email}</span>{" "}
      <button type="button" disabled={saving} onClick={() => void save(logout, onLogout)}>
        Cerrar sesión
      </button>
      {failed && <p role="alert">No se pudo cerrar la sesión. Inténtalo de nuevo.</p>}
    </div>
  );
}
