import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

interface FieldProps {
  id: string;
  label: string;
  error?: string;
}

export function InputField({ label, error, ...input }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label htmlFor={input.id}>{label}</label>
      <input {...input} {...errorAttributes(input.id, error)} />
      <FieldError id={input.id} error={error} />
    </div>
  );
}

export function SelectField({ label, error, ...select }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="field">
      <label htmlFor={select.id}>{label}</label>
      <select {...select} {...errorAttributes(select.id, error)} />
      <FieldError id={select.id} error={error} />
    </div>
  );
}

/** Asocia el mensaje con su campo, para que lo anuncien los lectores de pantalla. */
function errorAttributes(id: string, error?: string) {
  return { "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined };
}

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} role="alert">
      {error}
    </p>
  );
}
