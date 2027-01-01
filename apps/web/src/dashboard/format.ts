const DAY = 24 * 60 * 60 * 1000;
const percentFormatter = new Intl.NumberFormat("es-CL", { style: "percent", maximumFractionDigits: 1 });

export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio);
}

/** Describe cuánto lleva una cotización sin movimiento, en días completos. */
export function formatWaiting(since: string, now: number): string {
  const days = Math.floor((now - Date.parse(since)) / DAY);
  // Un reloj atrasado daría días negativos.
  if (days < 1) return "menos de un día sin movimiento";
  return `${days} ${days === 1 ? "día" : "días"} sin movimiento`;
}
