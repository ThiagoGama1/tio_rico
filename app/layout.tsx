import type { Metadata } from "next";
import { IBM_Plex_Sans, Intel_One_Mono, K2D } from "next/font/google";
import { ThemeProvider } from "@/components/ui/themeProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const k2d = K2D({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--k2d-font",
});

const intelOneMono = Intel_One_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--intel-font",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--ibm-plex-font",
});

export const metadata: Metadata = {
  title: "Tio Rico",
  description:
    "Assistente de investimentos que lembra de você e faz a conta certa.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${k2d.variable} ${intelOneMono.variable} ${ibmPlexSans.variable} h-full antialiased`}
      // o script abaixo pode pôr a classe "dark" antes de o React hidratar
      suppressHydrationWarning
    >
      <head>
        {/* aplica o tema antes da página aparecer, sem piscar o claro */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {/* estado do tema (claro/escuro) disponível para todas as telas via useTheme() */}
        <ThemeProvider>
          <div className="flex min-h-dvh">
            <main className="min-w-0 flex-1">{children}</main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
