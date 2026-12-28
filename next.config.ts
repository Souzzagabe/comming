import type { NextConfig } from "next";
import { DOMINIO, PREVIAS } from "./lib/previas";

const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Cache-Control", value: "no-store" },
];

/** Regra que só vale quando o visitante chegou pelo endereço próprio da prévia. */
const noEndereco = (nome: string) => [{ type: "host" as const, value: `${nome}.${DOMINIO}` }];
const previas = Object.entries(PREVIAS);

const nextConfig: NextConfig = {
  // O painel /admin (login e sessão) e as rotas /api precisam de um servidor Node, por isso o
  // projeto não usa mais `output: "export"`. Rode com `npm run build && npm run start`.
  images: {
    unoptimized: true,
  },
  // Link curto para campanhas: souzzagabe.com.br/exemplos abre a vitrine de exemplos.
  // Temporário (307) para poder mudar o destino depois; os parâmetros (utm_*) seguem junto.
  async redirects() {
    return [
      // No endereço da prévia só existe a prévia: qualquer outra página volta para o site.
      // Arquivos (com ponto no nome), /_next e /api continuam funcionando.
      ...previas.map(([nome]) => ({
        source: "/:pagina((?!_next/|api/)[^.]+)",
        has: noEndereco(nome),
        destination: `https://www.${DOMINIO}/:pagina`,
        permanent: false,
      })),
      { source: "/exemplos", destination: "/sites-para-negocios#exemplos", permanent: false },
    ];
  },
  // Prévias com endereço próprio (lista em lib/previas.ts).
  async rewrites() {
    return {
      beforeFiles: previas.map(([nome, slug]) => ({
        source: "/",
        has: noEndereco(nome),
        destination: `/demo/${slug}`,
      })),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      ...previas.map(([nome]) => ({
        source: "/:caminho*",
        has: noEndereco(nome),
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      })),
      {
        source: "/admin/:path*",
        headers: [
          ...privateHeaders,
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      { source: "/api/admin/:path*", headers: privateHeaders },
      // Prévias privadas para empresas reais: fora do Google, só por link.
      {
        source: "/demo/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      // Sites de exemplo (empresas fictícias): não devem aparecer no Google como se fossem negócios.
      { source: "/exemplos/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
    ];
  },
};

export default nextConfig;
