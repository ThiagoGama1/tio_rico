// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { OnboardingFirstStep } from "@/components/pages/onboardingFirstStep";
import { ONBOARDING_DRAFT_KEY } from "@/lib/onboarding/rascunho";

function draft() {
  return JSON.parse(sessionStorage.getItem(ONBOARDING_DRAFT_KEY) ?? "{}");
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("OnboardingFirstStep", () => {
  it("nome só com espaços mostra 'Informe seu nome', marca e foca o campo (#47)", async () => {
    const user = userEvent.setup();
    render(<OnboardingFirstStep email="ana@example.com" />);

    const name = screen.getByLabelText("Nome");
    await user.type(name, "   ");
    await user.click(screen.getByRole("button", { name: "Continuar para Metas" }));

    expect(screen.getByText("Informe seu nome")).toBeTruthy();
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(name);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("renda: '1500' vira '1.500' ao digitar e '1.500,00' ao sair do campo (#37/#65)", async () => {
    const user = userEvent.setup();
    render(<OnboardingFirstStep email="ana@example.com" />);

    const income = screen.getByLabelText("Renda mensal") as HTMLInputElement;
    await user.type(income, "1500");
    expect(income.value).toBe("1.500");

    await user.tab();
    expect(income.value).toBe("1.500,00");
  });

  it("letras e sinais somem da renda enquanto digita", async () => {
    const user = userEvent.setup();
    render(<OnboardingFirstStep email="ana@example.com" />);

    const income = screen.getByLabelText("Renda mensal") as HTMLInputElement;
    await user.type(income, "abc-500");
    expect(income.value).toBe("500");
  });

  it("com dados válidos grava o rascunho e vai para as metas", async () => {
    const user = userEvent.setup();
    render(<OnboardingFirstStep email="ana@example.com" />);

    await user.type(screen.getByLabelText("Nome"), "  Ana  ");
    await user.type(screen.getByLabelText("Renda mensal"), "1500");
    await user.click(screen.getByRole("button", { name: "Continuar para Metas" }));

    expect(router.push).toHaveBeenCalledWith("/onboarding/metas");
    expect(draft()).toMatchObject({
      name: "Ana",
      email: "ana@example.com",
      riskProfile: "moderado",
      horizonMonths: 60,
      // clicar no botão tira o foco da renda, que é normalizada para 2 casas
      monthlyIncome: "1.500,00",
    });
  });

  it("restaura o rascunho ao voltar para a etapa (#64)", async () => {
    sessionStorage.setItem(
      ONBOARDING_DRAFT_KEY,
      JSON.stringify({ name: "Ana", riskProfile: "arrojado", horizonMonths: 120, monthlyIncome: "2.000,00" }),
    );
    render(<OnboardingFirstStep email="ana@example.com" />);

    expect(await screen.findByDisplayValue("Ana")).toBeTruthy();
    expect((screen.getByLabelText("Horizonte de investimento") as HTMLInputElement).value).toBe("120");
    expect((screen.getByLabelText("Renda mensal") as HTMLInputElement).value).toBe("2.000,00");
    expect((screen.getByDisplayValue("arrojado") as HTMLInputElement).checked).toBe(true);
  });

  it("os rótulos estão ligados aos campos (#48)", () => {
    render(<OnboardingFirstStep email="ana@example.com" />);

    expect(screen.getByLabelText("Nome").tagName).toBe("INPUT");
    expect(screen.getByLabelText("Horizonte de investimento").tagName).toBe("INPUT");
    expect(screen.getByLabelText("Renda mensal").tagName).toBe("INPUT");
  });

  describe("questionário de perfil (#40)", () => {
    async function answerAll(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole("button", { name: "Responda 4 perguntas" }));
      await user.click(screen.getByLabelText("Fazer o patrimônio crescer"));
      await user.click(screen.getByLabelText("Daqui a mais de 5 anos"));
      await user.click(screen.getByLabelText("Fundos ou ações"));
      await user.click(screen.getByLabelText("Aproveitaria para comprar mais"));
    }

    it("envia as respostas ao motor, marca o perfil sugerido e leva a carteira para a etapa 3", async () => {
      const alvo = { renda_fixa_pos: 15, acoes: 35, internacional: 15, renda_fixa_ipca: 10, fiis: 10, cripto: 5, caixa: 5, renda_fixa_pre: 5 };
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(Response.json({ tipo: "arrojado", pontos: 10, alvoSugerido: alvo }));
      const user = userEvent.setup();
      render(<OnboardingFirstStep email="ana@example.com" />);

      await answerAll(user);
      await user.click(screen.getByRole("button", { name: "Ver perfil sugerido" }));

      expect(await screen.findByText("Arrojado", { selector: "strong" })).toBeTruthy();
      expect(screen.getByText(/10 de 12 pontos/)).toBeTruthy();
      expect((screen.getByDisplayValue("arrojado") as HTMLInputElement).checked).toBe(true);
      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe("/api/motor/perfil");
      expect(JSON.parse(String(init?.body))).toEqual({
        objetivo: "crescer",
        prazo: "mais_de_5_anos",
        experiencia: "fundos_acoes",
        reacaoQueda: "compra_mais",
      });

      await user.type(screen.getByLabelText("Nome"), "Ana");
      await user.click(screen.getByRole("button", { name: "Continuar para Metas" }));
      expect(draft()).toMatchObject({
        riskProfile: "arrojado",
        suggestedAllocation: { profile: "arrojado", allocation: alvo },
      });
    });

    it("trocar o perfil depois da sugestão não leva a carteira sugerida", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        Response.json({ tipo: "arrojado", pontos: 10, alvoSugerido: { acoes: 100 } }),
      );
      const user = userEvent.setup();
      render(<OnboardingFirstStep email="ana@example.com" />);

      await answerAll(user);
      await user.click(screen.getByRole("button", { name: "Ver perfil sugerido" }));
      await screen.findByText("Arrojado", { selector: "strong" });
      await user.click(screen.getByDisplayValue("conservador"));
      await user.type(screen.getByLabelText("Nome"), "Ana");
      await user.click(screen.getByRole("button", { name: "Continuar para Metas" }));

      expect(draft()).toMatchObject({ riskProfile: "conservador", suggestedAllocation: null });
    });

    it("sem responder tudo, avisa quantas faltam e não chama o motor", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      const user = userEvent.setup();
      render(<OnboardingFirstStep email="ana@example.com" />);

      await user.click(screen.getByRole("button", { name: "Responda 4 perguntas" }));
      await user.click(screen.getByLabelText("Ter uma renda extra"));
      await user.click(screen.getByRole("button", { name: "Ver perfil sugerido" }));

      expect(screen.getByText("Faltam responder 3 perguntas.")).toBeTruthy();
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("se o motor falhar, mantém o perfil escolhido e mostra o erro", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ error: "x" }, { status: 500 }));
      const user = userEvent.setup();
      render(<OnboardingFirstStep email="ana@example.com" />);

      await answerAll(user);
      await user.click(screen.getByRole("button", { name: "Ver perfil sugerido" }));

      expect(await screen.findByText(/Não foi possível calcular agora/)).toBeTruthy();
      expect((screen.getByDisplayValue("moderado") as HTMLInputElement).checked).toBe(true);
    });
  });
});
