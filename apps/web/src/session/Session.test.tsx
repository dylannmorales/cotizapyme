import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getJson } from "../http";
import { Session } from "./Session";

const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
const signedIn = () => Response.json({ user: { id: "1", email: "ana@example.com" } });
const signedOut = () => Response.json({ user: null });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const renderSession = () => render(<Session>Datos privados</Session>);

async function submitLogin() {
  fireEvent.change(await screen.findByLabelText("Correo"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "secreta" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

it("no muestra el contenido mientras comprueba la sesión", () => {
  fetchMock.mockReturnValue(new Promise(() => {}));
  renderSession();
  expect(screen.getByText("Comprobando tu sesión…")).toBeTruthy();
  expect(screen.queryByText("Datos privados")).toBeNull();
});

it("pide iniciar sesión y muestra el contenido al entrar", async () => {
  fetchMock.mockResolvedValueOnce(signedOut()).mockResolvedValueOnce(signedIn()).mockResolvedValueOnce(signedIn());
  renderSession();
  await submitLogin();
  expect(await screen.findByText("Datos privados")).toBeTruthy();
  expect(screen.getByText("ana@example.com")).toBeTruthy();
  expect(JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))).toEqual({
    email: "ana@example.com",
    password: "secreta",
  });
});

it.each([401, 429])("explica el rechazo %d y conserva el correo", async (status) => {
  fetchMock
    .mockResolvedValueOnce(signedOut())
    .mockResolvedValueOnce(Response.json({ fields: { password: "Motivo" } }, { status }));
  renderSession();
  await submitLogin();
  expect(await screen.findByText("Motivo")).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Correo").value).toBe("ana@example.com");
  expect(screen.queryByText("Datos privados")).toBeNull();
});

it("vuelve al ingreso si la sesión vence", async () => {
  fetchMock
    .mockResolvedValueOnce(signedIn())
    .mockResolvedValueOnce(Response.json({ error: "Inicia sesión" }, { status: 401 }))
    .mockResolvedValueOnce(signedOut());
  renderSession();
  await screen.findByText("Datos privados");
  await act(async () => {
    await getJson("/api/clients").catch(() => {});
  });
  expect(await screen.findByLabelText("Contraseña")).toBeTruthy();
  expect(screen.queryByText("Datos privados")).toBeNull();
});

it("cierra la sesión", async () => {
  fetchMock
    .mockResolvedValueOnce(signedIn())
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(signedOut());
  renderSession();
  fireEvent.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
  expect(await screen.findByLabelText("Contraseña")).toBeTruthy();
  expect(fetchMock.mock.calls[1]?.[1]?.method).toBe("DELETE");
});

it("avisa si no pudo cerrar la sesión", async () => {
  fetchMock.mockResolvedValueOnce(signedIn()).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  renderSession();
  fireEvent.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
  expect(await screen.findByText(/No se pudo cerrar la sesión/)).toBeTruthy();
  expect(screen.getByText("Datos privados")).toBeTruthy();
});

it("permite reintentar si no pudo comprobar la sesión", async () => {
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 })).mockResolvedValueOnce(signedIn());
  renderSession();
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Datos privados")).toBeTruthy();
});
