import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Quote, QuoteSummary } from "../quotes/api";
import { Dashboard } from "./Dashboard";
import { formatPercent, formatWaiting } from "./format";

afterEach(cleanup);

const quote: Quote = {
  id: "7",
  client: { id: "1", name: "Ana" },
  title: "Pintura",
  amount: 1500000,
  status: "answered",
  sentAt: "2026-01-01T12:00:00Z",
  statusChangedAt: new Date(Date.now() - 3.5 * 24 * 60 * 60 * 1000).toISOString(),
};
const summary: QuoteSummary = {
  pending: { count: 1, amount: 1500000, oldest: [quote] },
  won: 1,
  lost: 2,
  closeRate: 1 / 3,
};
const loaded = (data?: QuoteSummary) => ({ data, failed: false, reload: () => {} });

describe("formatWaiting", () => {
  const since = "2026-01-10T12:00:00Z";
  it.each([
    ["2026-01-11T11:59:59Z", "menos de un día sin movimiento"],
    ["2026-01-11T12:00:00Z", "1 día sin movimiento"],
    ["2026-01-12T12:00:00Z", "2 días sin movimiento"],
    ["2026-01-08T12:00:00Z", "menos de un día sin movimiento"],
  ])("a las %s dice %j", (now, expected) => {
    expect(formatWaiting(since, Date.parse(now))).toBe(expected);
  });
});

describe("formatPercent", () => {
  it.each([
    [0, /^0\s?%$/],
    [1 / 3, /^33,3\s?%$/],
    [1, /^100\s?%$/],
  ])("muestra %d con un decimal como máximo", (ratio, expected) => {
    expect(formatPercent(ratio)).toMatch(expected);
  });
});

it("muestra pendientes, monto y porcentaje con sus cantidades", () => {
  render(<Dashboard summary={loaded(summary)} />);
  expect(screen.getByText("Pendientes").nextSibling?.textContent).toMatch(/^1 por \$\s?1\.500\.000$/);
  expect(screen.getByText("Porcentaje de cierre").nextSibling?.textContent).toMatch(
    /^33,3\s?% \(ganadas: 1, perdidas: 2\)$/,
  );
  expect(screen.getByRole("listitem").textContent).toBe("Pintura Ana Respondida, 3 días sin movimiento");
  expect(screen.queryByText(/con más tiempo/)).toBeNull();
});

it("explica que aún no hay porcentaje en vez de mostrar 0 %", () => {
  render(<Dashboard summary={loaded({ ...summary, won: 0, lost: 0, closeRate: null })} />);
  expect(screen.getByText("Aún no hay cotizaciones ganadas ni perdidas")).toBeTruthy();
  expect(screen.queryByText(/%/)).toBeNull();
});

it("aclara cuando no se muestran todas las pendientes", () => {
  render(<Dashboard summary={loaded({ ...summary, pending: { ...summary.pending, count: 8 } })} />);
  expect(screen.getByText(/de 8 pendientes/)).toBeTruthy();
});

it("no muestra la lista si no hay pendientes", () => {
  render(<Dashboard summary={loaded({ ...summary, pending: { count: 0, amount: 0, oldest: [] } })} />);
  expect(screen.queryByText("Para dar seguimiento")).toBeNull();
});

it("avisa mientras carga", () => {
  render(<Dashboard summary={loaded()} />);
  expect(screen.getByText("Cargando panel…")).toBeTruthy();
});

it("permite reintentar si no carga", () => {
  const reload = vi.fn();
  render(<Dashboard summary={{ data: undefined, failed: true, reload }} />);
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(reload).toHaveBeenCalledOnce();
});
