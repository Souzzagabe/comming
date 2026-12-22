/**
 * Dados estruturados (schema.org) — ajudam o Google a entender quem você é.
 * 100% estático: sem API, sem JavaScript no cliente. Coloque <JsonLd /> uma vez, no layout ou na página.
 * Ajuste SITE_URL se o domínio mudar.
 */
import { SITE_URL } from "@/app/seo";

const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: "Souzzagabe",
      alternateName: ["Gabriel de Souza", "souzzagabe.com.br"],
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profilepage`,
      url: `${SITE_URL}/`,
      name: "Gabriel de Souza (Souzzagabe) | Desenvolvedor Full Stack em Porto Alegre",
      inLanguage: "pt-BR",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: { "@id": `${SITE_URL}/#person` },
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "Gabriel de Souza",
      alternateName: ["Souzzagabe", "souzzagabe", "Gabriel Souza"],
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/fotosite.png`,
      email: "mailto:gabweb95@gmail.com",
      jobTitle: ["Desenvolvedor Full Stack", "Lead Full Stack Developer", "Fundador da GSEC"],
      description:
        "Desenvolvedor Full Stack em Porto Alegre, Lead Full Stack na Rezervo e fundador da GSEC. Sites estratégicos, landing pages, sistemas web, e-commerce e aplicações.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Porto Alegre",
        addressRegion: "RS",
        addressCountry: "BR",
      },
      worksFor: [
        { "@type": "Organization", name: "Rezervo" },
        { "@type": "Organization", name: "GSEC", url: "https://gsec.online" },
      ],
      knowsAbout: [
        "React",
        "Next.js",
        "Angular",
        "TypeScript",
        "JavaScript",
        "Node.js",
        "Java",
        "PHP",
        "WordPress",
        "Jest",
        "UX/UI",
        "Desenvolvimento Front-end",
        "Performance web",
      ],
      sameAs: [
        "https://github.com/Souzzagabe",
        "https://www.linkedin.com/in/gabriel-souza-web/",
        "https://www.instagram.com/souzzagabe/",
      ],
    },
    {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#service`,
      name: "Souzzagabe | Criação de sites e sistemas web",
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/opengraph-image`,
      email: "gabweb95@gmail.com",
      telephone: "+55 51 99310-6841",
      founder: { "@id": `${SITE_URL}/#person` },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Porto Alegre",
        addressRegion: "RS",
        addressCountry: "BR",
      },
      areaServed: [
        { "@type": "City", name: "Porto Alegre" },
        { "@type": "Country", name: "Brasil" },
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Serviços de desenvolvimento web",
        itemListElement: [
          "Criação de sites",
          "Landing pages",
          "Sistemas web",
          "E-commerce",
          "Aplicações web com React e Next.js",
        ].map((name) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name },
        })),
      },
    },
  ],
};

export default function JsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}