"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RiskProfile, TargetAllocation } from "@/lib/types/domain";

/**
 * Questionário de perfil ("Não sei meu perfil", #40).
 *
 * As 4 perguntas e a pontuação são do motor (motor/perfil.ts); a tela só
 * mostra as opções e chama POST /api/motor/perfil, que devolve o perfil
 * sugerido e a carteira-alvo dele (inteiros que somam 100).
 */

type Question = {
  id: "objetivo" | "prazo" | "experiencia" | "reacaoQueda";
  title: string;
  options: { value: string; label: string }[];
};

// Mesma ordem do motor: a 1ª opção vale 0 ponto (mais conservadora), a 4ª vale 3.
const QUESTIONS: Question[] = [
  {
    id: "objetivo",
    title: "O que você quer com esse dinheiro?",
    options: [
      { value: "preservar", label: "Preservar o que já tenho" },
      { value: "renda_extra", label: "Ter uma renda extra" },
      { value: "crescer", label: "Fazer o patrimônio crescer" },
      { value: "multiplicar", label: "Multiplicar o patrimônio, mesmo com risco" },
    ],
  },
  {
    id: "prazo",
    title: "Quando você deve precisar desse dinheiro?",
    options: [
      { value: "ate_1_ano", label: "Em até 1 ano" },
      { value: "1_a_3_anos", label: "Entre 1 e 3 anos" },
      { value: "3_a_5_anos", label: "Entre 3 e 5 anos" },
      { value: "mais_de_5_anos", label: "Daqui a mais de 5 anos" },
    ],
  },
  {
    id: "experiencia",
    title: "Com o que você já investiu?",
    options: [
      { value: "nenhuma", label: "Nunca investi" },
      { value: "poupanca_renda_fixa", label: "Poupança ou renda fixa" },
      { value: "fundos_acoes", label: "Fundos ou ações" },
      { value: "ampla", label: "Vários tipos, inclusive renda variável" },
    ],
  },
  {
    id: "reacaoQueda",
    title: "Se sua carteira caísse 20% em um mês, o que você faria?",
    options: [
      { value: "vende_tudo", label: "Venderia tudo" },
      { value: "vende_parte", label: "Venderia uma parte" },
      { value: "mantem", label: "Manteria e esperaria" },
      { value: "compra_mais", label: "Aproveitaria para comprar mais" },
    ],
  },
];

const PROFILE_TITLES: Record<RiskProfile, string> = {
  conservador: "Conservador",
  moderado: "Moderado",
  arrojado: "Arrojado",
};

const MAX_POINTS = 12;

type Answers = Partial<Record<Question["id"], string>>;

export type QuizResult = {
  profile: RiskProfile;
  points: number;
  targetAllocation: TargetAllocation;
};

function isRiskProfile(value: unknown): value is RiskProfile {
  return value === "conservador" || value === "moderado" || value === "arrojado";
}

export function ProfileQuiz({
  onResult,
  resultHint = "Já marcamos acima e a carteira-alvo dele vem preenchida na etapa 3.",
}: {
  onResult: (result: QuizResult) => void;
  /** Texto depois do perfil sugerido: o que acontece com a sugestão nesta tela. */
  resultHint?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const unanswered = QUESTIONS.filter((question) => !answers[question.id]).length;

  async function suggestProfile() {
    if (unanswered > 0) {
      setError(
        unanswered === 1
          ? "Falta responder 1 pergunta."
          : `Faltam responder ${unanswered} perguntas.`,
      );
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/motor/perfil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const payload = (await response.json().catch(() => null)) as {
        tipo?: unknown;
        pontos?: unknown;
        alvoSugerido?: unknown;
      } | null;

      if (!response.ok || !payload || !isRiskProfile(payload.tipo)) {
        throw new Error("resposta inválida");
      }

      const next: QuizResult = {
        profile: payload.tipo,
        points: typeof payload.pontos === "number" ? payload.pontos : 0,
        targetAllocation:
          payload.alvoSugerido && typeof payload.alvoSugerido === "object"
            ? (payload.alvoSugerido as TargetAllocation)
            : {},
      };
      setResult(next);
      onResult(next);
    } catch {
      setError("Não foi possível calcular agora. Escolha o perfil manualmente acima.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!isOpen) {
    return (
      <div className="mt-5 border-t pt-5">
        <p className="font-k2d text-base text-muted">
          Não sabe qual escolher?{" "}
          <button
            type="button"
            className="cursor-pointer font-k2d font-medium text-(--green-1) underline-offset-4 hover:underline"
            aria-expanded={false}
            aria-controls="questionario-perfil"
            onClick={() => setIsOpen(true)}
          >
            Responda 4 perguntas
          </button>{" "}
          e sugerimos um perfil.
        </p>
      </div>
    );
  }

  return (
    <div id="questionario-perfil" className="@container mt-5 grid gap-6 border-t pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-k2d text-xl font-semibold tracking-tight text-foreground">
            Descubra seu perfil
          </h3>
          <p className="mt-2 font-k2d text-base text-muted">
            Escolha a resposta mais próxima da sua situação. O perfil sugerido
            fica marcado acima, e você ainda pode trocar.
          </p>
        </div>
        <button
          type="button"
          className="cursor-pointer font-k2d text-sm font-medium text-(--green-1) underline-offset-4 hover:underline"
          aria-expanded
          aria-controls="questionario-perfil"
          onClick={() => setIsOpen(false)}
        >
          Fechar perguntas
        </button>
      </div>

      {QUESTIONS.map((question, index) => (
        <fieldset key={question.id}>
          <legend className="font-k2d text-base font-semibold text-foreground">
            <span className="mr-2 font-intel text-xs text-muted">{index + 1}/4</span>
            {question.title}
          </legend>
          {/* colunas pela largura do cartão: 4 no onboarding, 2 no Perfil, 1 no celular */}
          <div className="mt-3 grid gap-3 @sm:grid-cols-2 @2xl:grid-cols-4">
            {question.options.map((option) => {
              const isSelected = answers[question.id] === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer items-center rounded-lg border px-4 py-3 font-k2d text-sm leading-snug text-foreground transition",
                    "has-focus-visible:ring-2 has-focus-visible:ring-(--green-1)/40",
                    isSelected
                      ? "border-(--green-1) bg-primary/5 ring-1 ring-(--green-1) dark:bg-primary/15"
                      : "border-border hover:border-(--green-1)/50",
                  )}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name={`quiz-${question.id}`}
                    value={option.value}
                    checked={isSelected}
                    onChange={() => {
                      setAnswers((current) => ({ ...current, [question.id]: option.value }));
                      setError("");
                    }}
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div aria-live="polite" className="font-k2d text-base">
          {error ? (
            <p className="text-destructive">{error}</p>
          ) : result ? (
            <p className="text-foreground">
              Perfil sugerido:{" "}
              <strong className="font-semibold text-(--green-1)">
                {PROFILE_TITLES[result.profile]}
              </strong>{" "}
              <span className="text-muted">
                ({result.points} de {MAX_POINTS} pontos). {resultHint}
              </span>
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          size="lg"
          className="w-full shrink-0 @sm:w-52"
          disabled={isLoading}
          onClick={() => void suggestProfile()}
        >
          {isLoading ? "Calculando..." : "Ver perfil sugerido"}
        </Button>
      </div>
    </div>
  );
}
