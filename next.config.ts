import type { NextConfig } from "next";

const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "Cache-Control", value: "no-store" },
];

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
      { source: "/exemplos", destination: "/sites-para-negocios#exemplos", permanent: false },
    ];
  },
  async headers() {
    return [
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
