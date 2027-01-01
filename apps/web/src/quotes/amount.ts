const formatter = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

export function formatAmount(amount: number): string {
  return formatter.format(amount);
}

/**
 * Interpreta un monto en pesos, con o sin puntos de miles. Devuelve null si es
 * ambiguo: quitar todos los puntos convertiría "1500.50" en 150050.
 */
export function parseAmount(text: string): number | null {
  const value = text.trim().replace(/^\$\s*/, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(value)) return null;
  return Number(value.replaceAll(".", ""));
}
