"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/app/contexts/i18n-context";
import { referrerHost, track } from "@/lib/telemetry/client";
import { startCollectors } from "@/lib/telemetry/collectors";
import { CONSENT_EVENT, hasConsent } from "@/lib/telemetry/consent";

/**
 * Medições anônimas de uso e desempenho. Só começa depois que o visitante aceita os cookies
 * opcionais (ver lib/telemetry/consent.ts) e nunca roda no /admin (ver SiteOnly).
 */
export default function Telemetry() {
  const pathname = usePathname();
  const { locale } = useI18n();
  const sentPath = useRef<string | null>(null);
  const isFirstPageview = useRef(true);
  const lastLocale = useRef(locale);

  useEffect(() => {
    const begin = () => {
      if (!hasConsent() || sentPath.current === pathname) return;
      sentPath.current = pathname;
      startCollectors();
      track({ k: "pv", p: pathname, r: isFirstPageview.current ? referrerHost() : "" });
      isFirstPageview.current = false;
    };
    begin();
    window.addEventListener(CONSENT_EVENT, begin);
    return () => window.removeEventListener(CONSENT_EVENT, begin);
  }, [pathname]);

  useEffect(() => {
    if (lastLocale.current === locale) return;
    lastLocale.current = locale;
    track({ k: "lang", l: locale });
  }, [locale]);

  return null;
}
