"use client";

import { Moon, Sun } from "lucide-react";

import { Button } from "./button";
import { useTheme } from "./themeProvider";

/** Botão que alterna entre tema claro e escuro (estado no ThemeProvider do layout). */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={className}
      aria-label={isDark ? "Ativar modo claro" : "Ativar modo escuro"}
      aria-pressed={theme === null ? undefined : isDark}
      title={isDark ? "Modo claro" : "Modo escuro"}
      onClick={toggleTheme}
    >
      {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
