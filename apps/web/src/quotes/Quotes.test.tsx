import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Client } from "../clients/api";
import type { Loaded } from "../useLoad";
import { formatAmount, parseAmount } from "./amount";
import { Quotes } from "./Quotes";

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const onChanged = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  onChanged.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ana: Client = { id: "1", name: "Ana", email: null };
const clientList = (...data: Client[]): Loaded<Client[]> => ({ data, failed: false, reload: () => {} });
const quote = {
  id: "7",
  client: { id: "1", name: "Ana" },
  title: "Pintura",
  amount: 1500000,
  status: "sent",
  sentAt: "2026-01-01T12:00:00Z",
};
const list = (...quotes: object[]) => Response.json({ quotes });
const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const statusSelect = () => screen.findByLabelText<HTMLSelectElement>("Estado de Pintura");
const sentBody = (call: number) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

describe("montos", () => {
  it.each([
    ["1500000", 1500000],
    ["1.500.000", 1500000],
    [" $ 1.500 ", 1500],
    ["0", 0],
  ])("interpreta %j como %d", (text, expected) => {
    expect(parseAmount(text)).toBe(expected);
  });

  it.each(["", "1500.50", "1.50", "1,5", "1.5000", "-5", "1e3", "abc"])("no adivina %j", (text) => {
    expect(parseAmount(text)).toBeNull();
  });

  it("muestra pesos con puntos de miles y sin decimales", () => {
    expect(formatAmount(1500000)).toMatch(/^\$\s?1\.500\.000$/);
  });
});

it("pide crear un cliente si aún no hay ninguno", async () => {
  fetchMock.mockResolvedValueOnce(list());
  render(<Quotes clients={clientList()} onChanged={onChanged} />);
  expect(screen.getByText(/primero agrega un cliente/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Guardar cotización" })).toBeNull();
  expect(await screen.findByText("Aún no hay cotizaciones.")).toBeTruthy();
});

it("permite reintentar si la lista no carga", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 })).mockResolvedValueOnce(list(quote));
  render(<Quotes clients={clientList(ana)} onChanged={onChanged} />);
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Pintura")).toBeTruthy();
});

it("crea una cotización, actualiza la lista y limpia el formulario", async () => {
  fetchMock
    .mockResolvedValueOnce(list())
    .mockResolvedValueOnce(Response.json({ quote }, { status: 201 }))
    .mockResolvedValueOnce(list(quote));
  render(<Quotes clients={clientList(ana)} onChanged={onChanged} />);
  await screen.findByText("Aún no hay cotizaciones.");
  change("Cliente", "1");
  change("Detalle", "Pintura");
  change("Monto en pesos", "1.500.000");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cotización" }));

  expect((await screen.findByRole("listitem")).textContent).toMatch(/Pintura Ana \$\s?1\.500\.000/);
  expect(sentBody(1)).toEqual({ clientId: "1", title: "Pintura", amount: 1500000 });
  expect(screen.getByLabelText<HTMLInputElement>("Detalle").value).toBe("");
  expect(onChanged).toHaveBeenCalledOnce();
});

it("muestra el error junto al campo y conserva lo escrito", async () => {
  fetchMock
    .mockResolvedValueOnce(list())
    .mockResolvedValueOnce(Response.json({ fields: { amount: "Monto no válido" } }, { status: 400 }));
  render(<Quotes clients={clientList(ana)} onChanged={onChanged} />);
  await screen.findByText("Aún no hay cotizaciones.");
  change("Monto en pesos", "1500.50");
  fireEvent.click(screen.getByRole("button", { name: "Guardar cotización" }));

  const error = await screen.findByText("Monto no válido");
  const input = screen.getByLabelText<HTMLInputElement>("Monto en pesos");
  expect(input.getAttribute("aria-describedby")).toBe(error.id);
  expect(input.value).toBe("1500.50");
  expect(sentBody(1).amount).toBeNull();
});

it("guarda el estado nuevo", async () => {
  const won = { ...quote, status: "won" };
  fetchMock
    .mockResolvedValueOnce(list(quote))
    .mockResolvedValueOnce(Response.json({ quote: won }))
    .mockResolvedValueOnce(list(won));
  render(<Quotes clients={clientList(ana)} onChanged={onChanged} />);
  fireEvent.change(await statusSelect(), { target: { value: "won" } });
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  expect((await statusSelect()).value).toBe("won");
  expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/quotes/7");
  expect(sentBody(1)).toEqual({ status: "won" });
  expect(onChanged).toHaveBeenCalledOnce();
});

it("avisa y vuelve al estado guardado si el cambio falla", async () => {
  fetchMock.mockResolvedValueOnce(list(quote)).mockResolvedValueOnce(new Response(null, { status: 500 }));
  render(<Quotes clients={clientList(ana)} onChanged={onChanged} />);
  fireEvent.change(await statusSelect(), { target: { value: "won" } });
  expect(await screen.findByText(/No se pudo cambiar el estado/)).toBeTruthy();
  expect((await statusSelect()).value).toBe("sent");
  expect(onChanged).not.toHaveBeenCalled();
});
