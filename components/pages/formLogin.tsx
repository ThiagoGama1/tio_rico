"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../ui/button";

type ApiError = { error?: string };

const subscribeNoop = () => () => {};

function getSearchSnapshot() {
  return typeof window === "undefined" ? "" : window.location.search;
}

function getServerSearchSnapshot() {
  return "";
}

function mapOAuthError(code: string): string {
  if (code === "AccessDenied") {
    return "Acesso com Google cancelado.";
  }
  return "Não foi possível entrar com o Google. Tente novamente ou use a conta de demonstração.";
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

async function requestJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as ApiError;

  if (!response.ok) {
    throw new Error(
      payload.error ?? "Não foi possível concluir esta solicitação.",
    );
  }
}

export function FormLogin({
  googleEnabled = false,
  googleAction,
}: {
  googleEnabled?: boolean;
  googleAction?: () => Promise<void>;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [dismissedOauthError, setDismissedOauthError] = useState(false);
  const [isEnteringDemo, setIsEnteringDemo] = useState(false);

  const search = useSyncExternalStore(
    subscribeNoop,
    getSearchSnapshot,
    getServerSearchSnapshot,
  );
  const oauthErrorCode = new URLSearchParams(search).get("error");
  const oauthErrorMessage =
    !dismissedOauthError && oauthErrorCode ? mapOAuthError(oauthErrorCode) : "";
  const displayError = error || oauthErrorMessage;

  async function enterDemo() {
    setError("");
    setDismissedOauthError(true);
    setIsEnteringDemo(true);

    try {
      await requestJson("/api/session/demo", {});
      router.push("/overview");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível entrar na conta de demonstração.",
      );
      setIsEnteringDemo(false);
    }
  }

  return (
    <div className="w-full max-w-sm space-y-6">
      <header className="space-y-1.5">
        <h1 className="h1 text-3xl sm:text-4xl">Acesso</h1>
        <p className="font-ibm-plex text-sm text-muted-foreground">
          Entre para acompanhar sua carteira e seus check-ins mensais.
        </p>
      </header>

      <div className="space-y-5">
        {googleEnabled && googleAction ? (
          <form action={googleAction}>
            <Button
              size="lg"
              type="submit"
              variant="outline"
              className="h-11 w-full justify-center gap-2.5 rounded-lg border border-(--green-1)/30 bg-card font-k2d text-sm font-medium text-foreground shadow-xs hover:bg-(--green-1)/5"
              disabled={isEnteringDemo}
            >
              <GoogleIcon />
              Continuar com Google
            </Button>
          </form>
        ) : null}

        {displayError ? (
          <p
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-center font-ibm-plex text-xs text-destructive"
          >
            {displayError}
          </p>
        ) : null}

        <section className="space-y-3 rounded-xs border border-(--green-1)/20 bg-(--green-1)/[0.04] p-4">
          <div className="space-y-1">
            <p className="font-k2d text-sm font-semibold text-(--green-2) dark:text-(--green-1)">
              Quer só testar a plataforma?
            </p>
            <p className="font-ibm-plex text-xs leading-relaxed text-muted-foreground">
              Explore uma carteira de exemplo isolada, sem criar conta.
            </p>
          </div>
          <Button
            size="lg"
            type="button"
            variant="outline"
            className="h-10 w-full justify-center border border-(--green-1)/35 bg-card font-k2d text-sm font-medium text-(--green-2) dark:text-(--green-1) shadow-xs hover:bg-(--green-1)/10"
            onClick={enterDemo}
            disabled={isEnteringDemo}
          >
            {isEnteringDemo ? "Entrando…" : "Entrar com conta de demonstração"}
          </Button>
        </section>

        <p className="text-center font-ibm-plex text-xs text-muted-foreground">
          Ao continuar, consulte nossa{" "}
          <Link
            href="/privacidade"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
