// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeProvider, useTheme } from "@/components/ui/themeProvider";
import { ThemeToggle } from "@/components/ui/themeToggle";
import { THEME_STORAGE_KEY } from "@/lib/theme";

function renderToggle() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
}

/** matchMedia falso que deixa disparar a troca de tema do sistema. */
function mockSystem(prefersDark: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: prefersDark,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  return {
    change(next: boolean) {
      media.matches = next;
      listeners.forEach((fn) => fn());
    },
  };
}

const isDarkHtml = () => document.documentElement.classList.contains("dark");

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  mockSystem(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ThemeToggle", () => {
  it("sem escolha salva e sistema claro: começa claro", async () => {
    renderToggle();
    const button = await screen.findByRole("button", { name: "Ativar modo escuro" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(isDarkHtml()).toBe(false);
  });

  it("sem escolha salva e sistema escuro: começa escuro", async () => {
    mockSystem(true);
    renderToggle();
    const button = await screen.findByRole("button", { name: "Ativar modo claro" });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(isDarkHtml()).toBe(true);
  });

  it("escolha salva vence o sistema", async () => {
    mockSystem(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderToggle();
    expect(await screen.findByRole("button", { name: "Ativar modo escuro" })).toBeTruthy();
    expect(isDarkHtml()).toBe(false);
  });

  it("alterna o <html>, salva a escolha e atualiza o rótulo", async () => {
    const user = userEvent.setup();
    renderToggle();

    await user.click(await screen.findByRole("button", { name: "Ativar modo escuro" }));
    expect(isDarkHtml()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByRole("button", { name: "Ativar modo claro" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Ativar modo claro" }));
    expect(isDarkHtml()).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});

describe("ThemeProvider / useTheme", () => {
  it("expõe o estado do tema para qualquer tela", () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("light");

    act(() => result.current.setTheme("dark"));
    expect(result.current.theme).toBe("dark");
    expect(isDarkHtml()).toBe(true);
  });

  it("reaplica a classe se o <html> foi recriado sem ela (caso da página 404)", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    document.documentElement.className = "h-full antialiased"; // sem "dark"
    renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(isDarkHtml()).toBe(true);
  });

  it("sem escolha salva, acompanha a troca de tema do sistema", () => {
    const system = mockSystem(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("light");

    act(() => system.change(true));
    expect(result.current.theme).toBe("dark");
    expect(isDarkHtml()).toBe(true);
  });

  it("com escolha salva, ignora a troca de tema do sistema", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    const system = mockSystem(false);
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeProvider });

    act(() => system.change(true));
    expect(result.current.theme).toBe("light");
    expect(isDarkHtml()).toBe(false);
  });

  it("fora do provider, avisa com erro claro", () => {
    expect(() => renderHook(() => useTheme())).toThrow("ThemeProvider");
  });
});
