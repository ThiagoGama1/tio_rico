"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { switchTheme, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

import { Button } from "./button";
import { useOptionalTheme } from "./themeProvider";

/**
 * Botão que alterna entre tema claro e escuro.
 * No app, o estado vem do ThemeProvider do layout.tsx. Fora dele (ex.: uma tela
 * renderizada sozinha num teste), o botão ainda funciona aplicando o tema direto.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const context = useOptionalTheme();
  const [localTheme, setLocalTheme] = useState<Theme | null>(null);

  useEffect(() => {
    if (context) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- o tema só existe no cliente
    setLocalTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, [context]);

  const theme = context ? context.theme : localTheme;
  const isDark = theme === "dark";

  function toggle() {
    if (context) {
      context.toggleTheme();
      return;
    }
    const next: Theme = isDark ? "light" : "dark";
    switchTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // armazenamento bloqueado: o tema vale só nesta visita
    }
    setLocalTheme(next);
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={className}
      aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
      aria-pressed={theme === null ? undefined : isDark}
      title={isDark ? "Modo claro" : "Modo escuro"}
      onClick={toggle}
    >
      {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
