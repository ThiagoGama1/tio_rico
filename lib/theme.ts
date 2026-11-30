/**
 * Tema claro/escuro.
 *
 * - Sem escolha salva, começa claro (o tema principal do design), mesmo que o
 *   sistema esteja escuro. O escuro é opcional, pelo botão de tema.
 * - O botão de tema salva "light" ou "dark" no localStorage.
 * - O modo escuro é a classe `dark` no <html>, que ativa a paleta `.dark` do
 *   globals.css e as variantes `dark:` do Tailwind.
 */

export const THEME_STORAGE_KEY = "tio-rico:tema";

export type Theme = "light" | "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark";
}

/** Tema efetivo: o salvo, se válido; senão o claro. */
export function resolveTheme(stored: unknown): Theme {
  return isTheme(stored) ? stored : "light";
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

/**
 * Troca o tema na hora, sem animação.
 *
 * Botões, cards e campos têm `transition` de cor; sem isto, cada um anima das
 * cores antigas para as novas e a tela passa um instante "metade em cada tema".
 * Desliga as transições, aplica o tema, força o navegador a recalcular os
 * estilos e religa as transições logo depois.
 */
export function switchTheme(theme: Theme, doc: Document = document): void {
  const style = doc.createElement("style");
  style.setAttribute("data-theme-switch", "");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  doc.head.appendChild(style);

  applyTheme(theme, doc.documentElement);

  // lê um estilo para o navegador aplicar tudo já sem transição
  void doc.defaultView?.getComputedStyle(doc.body).opacity;
  setTimeout(() => style.remove(), 1);
}

/**
 * Roda no <head>, antes da página aparecer, para não piscar o tema claro.
 * Precisa ser autocontido (string), por isso repete a regra de resolveTheme.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=s==="dark";var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
