import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * Página 404 do app (endereço inexistente ou check-in de outra pessoa).
 * Antes caía na página padrão do Next: em inglês e sempre branca, até no escuro.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6 py-12">
      <Card className="w-full max-w-md rounded-xl p-8 text-center">
        <p className="font-intel text-xs tracking-[0.08em] text-muted uppercase">
          Erro 404
        </p>
        <h1 className="h1 mt-3 text-3xl">Página não encontrada</h1>
        <p className="mt-3 font-k2d text-base leading-relaxed text-muted">
          O endereço não existe ou não está disponível para a sua conta.
        </p>
        <Button
          render={<Link href="/overview" />}
          nativeButton={false}
          size="lg"
          className="mx-auto mt-6 w-auto px-6"
        >
          Ir para a visão geral
        </Button>
      </Card>
    </div>
  );
}
