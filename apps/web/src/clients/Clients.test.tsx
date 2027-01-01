import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLoad } from "../useLoad";
import { listClients } from "./api";
import { Clients } from "./Clients";

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ClientsPage = () => <Clients clients={useLoad(listClients)} />;
const ana = { id: "1", name: "Ana", email: null };
const list = (...clients: object[]) => Response.json({ clients });
const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "POST");
const input = (label: RegExp) => screen.getByLabelText<HTMLInputElement>(label);

/** Espera la lista vacía, escribe un nombre y envía el formulario. */
async function submitName(name: string) {
  await screen.findByText(/Aún no hay clientes/);
  fireEvent.change(input(/Nombre/), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar cliente" }));
}

it("avisa que está cargando", () => {
  fetchMock.mockReturnValue(new Promise(() => {}));
  render(<ClientsPage />);
  expect(screen.getByText("Cargando clientes…")).toBeTruthy();
});

it("muestra los clientes e indica cuando no tienen correo", async () => {
  fetchMock.mockResolvedValueOnce(list(ana));
  render(<ClientsPage />);
  expect((await screen.findByRole("listitem")).textContent).toBe("Ana Sin correo");
});

it("permite reintentar si la lista no carga", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 })).mockResolvedValueOnce(list(ana));
  render(<ClientsPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("actualiza la lista y limpia el formulario al guardar", async () => {
  fetchMock
    .mockResolvedValueOnce(list())
    .mockResolvedValueOnce(Response.json({ client: ana }, { status: 201 }))
    .mockResolvedValueOnce(list(ana));
  render(<ClientsPage />);
  await submitName("Ana");
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(input(/Nombre/).value).toBe("");
  expect(JSON.parse(String(posts()[0]?.[1]?.body))).toEqual({ name: "Ana", email: "" });
});

it("muestra el error junto al campo y conserva lo escrito", async () => {
  fetchMock
    .mockResolvedValueOnce(list())
    .mockResolvedValueOnce(Response.json({ fields: { email: "Correo repetido" } }, { status: 409 }));
  render(<ClientsPage />);
  await submitName("Ana");
  const error = await screen.findByText("Correo repetido");
  expect(input(/Correo/).getAttribute("aria-describedby")).toBe(error.id);
  expect(input(/Nombre/).value).toBe("Ana");
});

it("avisa y conserva lo escrito si falla el guardado", async () => {
  fetchMock.mockResolvedValueOnce(list()).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  render(<ClientsPage />);
  await submitName("Ana");
  expect(await screen.findByText(/No se pudo guardar/)).toBeTruthy();
  expect(input(/Nombre/).value).toBe("Ana");
});

it("envía una sola vez aunque el formulario se envíe dos veces seguidas", async () => {
  fetchMock.mockResolvedValueOnce(list()).mockReturnValue(new Promise(() => {}));
  const { container } = render(<ClientsPage />);
  await screen.findByText(/Aún no hay clientes/);
  const form = container.querySelector("form")!;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(posts()).toHaveLength(1);
});
