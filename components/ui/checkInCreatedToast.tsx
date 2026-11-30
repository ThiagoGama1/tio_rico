"use client";

import { CheckCircle2, X } from "lucide-react";
import { useEffect, useState } from "react";

type CheckInCreatedToastProps = {
  initialVisible: boolean;
  autoHideMs?: number;
};

/**
 * Displays a dismissible confirmation toast when the user lands on the
 * newly created check-in analysis page, cleaning the URL query marker.
 */
export function CheckInCreatedToast({
  initialVisible,
  autoHideMs = 7000,
}: CheckInCreatedToastProps) {
  const [visible, setVisible] = useState(initialVisible);

  useEffect(() => {
    if (!visible) return;

    const url = new URL(window.location.href);
    if (url.searchParams.has("criado")) {
      url.searchParams.delete("criado");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }

    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, autoHideMs);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [visible, autoHideMs]);

  if (!visible) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[25rem]">
      <div
        role="status"
        aria-live="polite"
        className="flex items-start gap-3 rounded-xl border border-primary/30 bg-card p-4 shadow-[0_12px_32px_rgba(18,24,19,0.12)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] animate-in fade-in slide-in-from-bottom-3 duration-300"
      >
        <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-primary/12 text-(--green-1)">
          <CheckCircle2 className="size-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-k2d text-base font-semibold text-foreground">
            Check-in registrado com sucesso
          </p>
          <p className="mt-0.5 font-k2d text-sm leading-relaxed text-muted">
            Confira abaixo o resumo, o contexto macro e a análise educacional gerada.
          </p>
        </div>
        <button
          type="button"
          aria-label="Fechar notificação"
          onClick={() => setVisible(false)}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition hover:bg-muted/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
