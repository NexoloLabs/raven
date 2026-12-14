import type { Metadata } from "next";
import localFont from "next/font/local";
import { org } from "./data";
import "./globals.css";
import "./motion/interface.css";
import "./motion/readiness.css";

const golos=localFont({
  src:"./fonts/golos-text.woff2", style:"normal", weight:"400 900",
  display:"swap", variable:"--golos",
});

export const metadata: Metadata = {
  title: org.name + " — сайты и цифровые системы для бизнеса",
  description: org.name + ": сайты, личные кабинеты, интеграции и автоматизация работы бизнеса. " + org.support,
  applicationName: org.name,
  robots: { index: false, follow: false },
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="ru" className={golos.variable}><body>{children}</body></html>;
}
