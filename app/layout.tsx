import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { MotionConfig } from "framer-motion";
import "./globals.css";
import { I18nProvider } from "./contexts/i18n-context";
import CookieConsent from "./components/CookieConsent";
import JsonLd from "./components/JsonLd";
import SiteOnly from "./components/SiteOnly";
import Telemetry from "./components/Telemetry";
import { SITE_URL } from "./seo";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const TITLE = "Gabriel de Souza (Souzzagabe) | Desenvolvedor Full Stack em Porto Alegre";
const DESCRIPTION =
  "Desenvolvedor Full Stack em Porto Alegre, Lead Full Stack na Rezervo e fundador da GSEC. Crio sites, landing pages e sistemas web rápidos com React, Next.js e Node.js.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Souzzagabe",
  keywords: [
    "Gabriel de Souza",
    "Souzzagabe",
    "desenvolvedor full stack",
    "desenvolvedor full stack Porto Alegre",
    "programador Porto Alegre",
    "criação de sites Porto Alegre",
    "landing page",
    "desenvolvedor React",
    "desenvolvedor Next.js",
    "sistemas web",
    "GSEC",
  ],
  alternates: { canonical: `${SITE_URL}/` },
  authors: [{ name: "Gabriel de Souza", url: SITE_URL }],
  creator: "Gabriel de Souza",
  publisher: "Gabriel de Souza",
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "WlwVS9JQyO8thQQgVCUZnUdM3AD0x5U2xZ8sWCjHbXU",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}/`,
    siteName: "Souzzagabe",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <MotionConfig reducedMotion="user">
          <I18nProvider>
            {children}
            <SiteOnly>
              <CookieConsent />
              <JsonLd />
              <Telemetry />
            </SiteOnly>
          </I18nProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
