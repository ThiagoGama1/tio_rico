// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import NotFound from "@/app/not-found";

afterEach(cleanup);

describe("página 404", () => {
  it("fala em português e leva de volta para a visão geral", () => {
    render(<NotFound />);

    expect(screen.getByRole("heading", { name: "Página não encontrada" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Ir para a visão geral" }).getAttribute("href")).toBe(
      "/overview",
    );
  });

  it("usa as cores do tema (fundo e cartão), não o branco fixo da página padrão", () => {
    const { container } = render(<NotFound />);

    expect((container.firstElementChild as HTMLElement).className).toContain("bg-background");
  });
});
