import type { Metadata } from "next";
import type { ReactNode } from "react";
// Шрифты лежат внутри проекта — приложение работает без интернета.
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Север — Проекты, команда, результат",
  description: "Рабочее пространство отдела ИТО. Проекты, задачи, команда и аналитика в одном месте.",
  icons: {
    icon: "/logo-sever.png",
    shortcut: "/logo-sever.png",
    apple: "/logo-sever.png",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
