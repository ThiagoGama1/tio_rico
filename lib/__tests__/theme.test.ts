// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  applyTheme,
  isTheme,
  resolveTheme,
  switchTheme,
} from "@/lib/theme";

function mockSystem(prefersDark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: prefersDark && query.includes("dark"), media: query })),
  );
}

function runInitScript() {
  // executa a mesma string que vai no <head>
  new Function(THEME_INIT_SCRIPT)();
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
});

afterEach(() => vi.unstubAllGlobals());

describe("resolveTheme", () => {
  it("usa a escolha salva quando é válida", () => {
    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
  });

  it("sem escolha (ou valor inválido) começa claro", () => {
    expect(resolveTheme(null)).toBe("light");
    expect(resolveTheme(undefined)).toBe("light");
    expect(resolveTheme("roxo")).toBe("light");
  });

  it("isTheme só aceita light e dark", () => {
    expect(isTheme("light")).toBe(true);
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("system")).toBe(false);
    expect(isTheme(1)).toBe(false);
  });
});

describe("applyTheme", () => {
  it("liga e desliga a classe dark e o color-scheme do <html>", () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });
});

describe("switchTheme", () => {
  it("troca sem animação: desliga as transições na troca e religa logo depois", () => {
    vi.useFakeTimers();
    switchTheme("dark");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    const style = document.head.querySelector("style[data-theme-switch]");
    expect(style?.textContent).toContain("transition:none!important");

    vi.runAllTimers();
    expect(document.head.querySelector("style[data-theme-switch]")).toBeNull();
    vi.useRealTimers();
  });
});

describe("script do <head> (THEME_INIT_SCRIPT)", () => {
  it("sistema escuro e nada salvo: começa claro", () => {
    mockSystem(true);
    runInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("escuro salvo: aplica dark antes da página aparecer", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    runInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("sistema claro e nada salvo: fica claro", () => {
    mockSystem(false);
    runInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("escolha salva vence o sistema, nos dois sentidos", () => {
    mockSystem(false);
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    runInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    mockSystem(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    runInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("não quebra a página se o localStorage estiver bloqueado", () => {
    mockSystem(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => runInitScript()).not.toThrow();
  });
});
