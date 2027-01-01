import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

// Cada sección tiene sus propias pruebas.
vi.mock("./clients/Clients", () => ({ Clients: () => null }));
vi.mock("./dashboard/Dashboard", () => ({ Dashboard: () => null }));
vi.mock("./quotes/Quotes", () => ({ Quotes: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("avisa que está comprobando mientras espera la respuesta", () => {
    vi.stubGlobal("fetch", () => new Promise(() => {}));
    render(<App />);
    expect(screen.getByRole("status").textContent).toBe("Comprobando el sistema…");
  });

  it("muestra que el sistema está disponible", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 200 }));
    render(<App />);
    expect(await screen.findByText("Sistema disponible")).toBeTruthy();
  });

  it("muestra que no está disponible si la API responde con error", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 503 }));
    render(<App />);
    expect(await screen.findByText("Sistema no disponible")).toBeTruthy();
  });

  it("muestra que no está disponible si no alcanza la API", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });
    render(<App />);
    expect(await screen.findByText("Sistema no disponible")).toBeTruthy();
  });
});
