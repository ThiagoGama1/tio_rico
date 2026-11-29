// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { FormLogin } from "@/components/pages/formLogin";
import { mockFetch } from "@/lib/testing/telas";

const googleAction = vi.fn(async () => {});

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("FormLogin — acesso", () => {
  it("mostra Google, o quadro da demo e a Política de Privacidade, sem login por e-mail", () => {
    render(<FormLogin googleEnabled googleAction={googleAction} />);

    expect(screen.getByRole("heading", { name: /acesso/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continuar com Google" })).toBeTruthy();
    expect(screen.getByText("Quer só testar a plataforma?")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Entrar com conta de demonstração" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Política de Privacidade" }).getAttribute("href")).toBe(
      "/privacidade",
    );

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByText(/ou entre com e-mail/i)).toBeNull();
    expect(screen.queryByRole("button", { name: "Gerar código de acesso" })).toBeNull();
  });

  it("sem Google configurado, mostra só a demo", () => {
    render(<FormLogin />);

    expect(screen.queryByRole("button", { name: "Continuar com Google" })).toBeNull();
    expect(screen.getByRole("button", { name: "Entrar com conta de demonstração" })).toBeTruthy();
  });

  it("'Continuar com Google' envia o formulário para a ação do Google", async () => {
    const user = userEvent.setup();
    render(<FormLogin googleEnabled googleAction={googleAction} />);

    await user.click(screen.getByRole("button", { name: "Continuar com Google" }));

    await waitFor(() => expect(googleAction).toHaveBeenCalledTimes(1));
  });

  it("mostra a mensagem quando o Google devolve erro na URL", () => {
    window.history.replaceState(null, "", "/login?error=AccessDenied");
    render(<FormLogin googleEnabled googleAction={googleAction} />);

    expect(screen.getByRole("alert").textContent).toBe("Acesso com Google cancelado.");
  });
});

describe("FormLogin — conta de demonstração", () => {
  it("chama POST /api/session/demo, mostra 'Entrando…' e vai para /overview", async () => {
    let liberar: (r: Response) => void = () => {};
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => new Promise<Response>((resolve) => (liberar = resolve)));
    const user = userEvent.setup();
    render(<FormLogin googleEnabled googleAction={googleAction} />);

    await user.click(screen.getByRole("button", { name: "Entrar com conta de demonstração" }));

    const botao = await screen.findByRole("button", { name: "Entrando…" });
    expect(botao.hasAttribute("disabled")).toBe(true);
    expect(
      screen.getByRole("button", { name: "Continuar com Google" }).hasAttribute("disabled"),
    ).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/session/demo",
      expect.objectContaining({ method: "POST" }),
    );

    liberar(new Response(JSON.stringify({ authenticated: true, demo: true }), { status: 200 }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/overview"));
  });

  it("mostra o erro da demo e deixa tentar de novo", async () => {
    mockFetch([
      {
        method: "POST",
        url: "/api/session/demo",
        status: 429,
        body: { error: "Muitas contas de demonstração criadas a partir desta rede. Tente novamente mais tarde." },
      },
    ]);
    const user = userEvent.setup();
    render(<FormLogin />);

    await user.click(screen.getByRole("button", { name: "Entrar com conta de demonstração" }));

    expect(await screen.findByText(/Muitas contas de demonstração/)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Entrar com conta de demonstração" }).hasAttribute("disabled"),
    ).toBe(false);
    expect(router.push).not.toHaveBeenCalled();
  });
});
