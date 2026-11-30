/**
 * Tema claro/escuro.
 *
 * - Sem escolha salva, segue o sistema (`prefers-color-scheme`).
 * - O botão de tema salva "light" ou "dark" no localStorage.
 * - O modo escuro é a classe `dark` no <html>, que ativa a paleta `.dark` do
 *   globals.css e as variantes `dark:` do Tailwind.
 */

export const THEME_STORAGE_KEY = "tio-rico:tema";

export type Theme = "light" | "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

/** Tema efetivo: o salvo, se válido; senão o do sistema. */
export function resolveTheme(stored: unknown, systemPrefersDark: boolean): Theme {
  if (isTheme(stored)) return stored;
  return systemPrefersDark ? "dark" : "light";
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

/**
 * Roda no <head>, antes da página aparecer, para não piscar o tema claro.
 * Precisa ser autocontido (string), por isso repete a regra de resolveTheme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
