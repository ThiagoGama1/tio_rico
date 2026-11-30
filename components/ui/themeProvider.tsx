"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";

import {
  applyTheme,
  isTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

function readStoredTheme(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Estado do tema (claro/escuro) para o app inteiro.
 *
 * Fica no layout.tsx envolvendo tudo. O layout raiz é Server Component (não
 * pode ter useState nem perder o `metadata`), então o estado mora aqui, num
 * componente cliente, e qualquer tela lê com `useTheme()`.
 *
 * `theme` começa `null` no servidor e no primeiro render; depois de montar,
 * resolve o tema (escolha salva ou sistema) e garante a classe no <html>.
 */

type ThemeContextValue = {
  theme: Theme | null;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme | null>(null);

  useEffect(() => {
    // Reaplica (não só lê) o tema: se o React recriar o <html> no cliente — acontece
    // na página 404 —, a classe que o script do <head> pôs some.
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const sync = () => {
      const resolved = resolveTheme(readStoredTheme(), media?.matches ?? false);
      applyTheme(resolved);
      setThemeState(resolved);
    };
    sync();

    // Sem escolha salva, acompanha quando o sistema troca de tema.
    const onSystemChange = () => {
      if (!isTheme(readStoredTheme())) sync();
    };
    media?.addEventListener?.("change", onSystemChange);
    return () => media?.removeEventListener?.("change", onSystemChange);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // armazenamento bloqueado: o tema vale só nesta visita
    }
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }, [setTheme]);

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme]);

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

/** Igual ao useTheme, mas devolve null fora do provider em vez de lançar erro. */
export function useOptionalTheme(): ThemeContextValue | null {
  return use(ThemeContext);
}

export function useTheme(): ThemeContextValue {
  const context = use(ThemeContext);
  if (!context) {
    throw new Error("useTheme precisa estar dentro do ThemeProvider (layout.tsx).");
  }
  return context;
}
