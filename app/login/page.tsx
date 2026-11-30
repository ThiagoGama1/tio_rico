import { FormLogin } from "@/components/pages/formLogin";
import { signInWithGoogle } from "@/app/login/actions";
import { isGoogleAuthConfigured } from "@/lib/auth/google";
import { ThemeToggle } from "@/components/ui/themeToggle";
import Image from "next/image";

export default function Login() {
  return (
    <div className="relative flex min-h-svh">
      <ThemeToggle className="absolute top-4 right-4" />
      <section className="hidden flex-1 flex-col items-center justify-center gap-6 bg-(--green-3) p-10 lg:flex">
        <Image
          className="h-auto w-full max-w-md"
          width={600}
          height={300}
          alt="Logo Tio Rico"
          src="/Logo-2.svg"
          loading="eager"
        />
        <p className="max-w-xs text-center font-ibm-plex text-sm leading-relaxed text-white/75">
          Acompanhe sua carteira, compare com sua alocação-alvo e faça
          check-ins mensais com clareza.
        </p>
      </section>
      <section className="flex flex-1 flex-col items-center justify-center gap-8 p-6 sm:p-10">
        <div className="text-center lg:hidden">
          <span className="font-k2d text-2xl font-bold tracking-tight text-(--green-2) dark:text-(--green-1)">
            TIO RICO
          </span>
          <span className="mt-1 block font-intel text-xs tracking-[0.12em] text-muted">
            INVESTIMENTOS
          </span>
        </div>
        <FormLogin
          googleEnabled={isGoogleAuthConfigured()}
          googleAction={signInWithGoogle}
        />
      </section>
    </div>
  );
}
