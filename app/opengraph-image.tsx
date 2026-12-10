/**
 * Imagem de compartilhamento (1200x630) gerada no build.
 * É a prévia que aparece ao colar o link no LinkedIn, WhatsApp, Google etc.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Gabriel de Souza (Souzzagabe), Desenvolvedor Full Stack em Porto Alegre";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const photo = await readFile(join(process.cwd(), "public", "fotosite.png"));
  const photoSrc = `data:image/png;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #05070d 0%, #0b1424 60%, #062433 100%)",
          color: "#f5f7fa",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 64px",
            width: 760,
          }}
        >
          <div style={{ display: "flex", fontSize: 26, color: "#00C8FF", letterSpacing: 4 }}>
            SOUZZAGABE.COM.BR
          </div>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 800, marginTop: 24, lineHeight: 1.05 }}>
            Gabriel de Souza
          </div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 18, whiteSpace: "nowrap", color: "#cfd8e3" }}>
            Desenvolvedor Full Stack em Porto Alegre
          </div>
          <div style={{ display: "flex", fontSize: 28, marginTop: 32, color: "#8fa3b8" }}>
            Sites · Landing Pages · Sistemas Web
          </div>
          <div style={{ display: "flex", fontSize: 24, marginTop: 12, color: "#8fa3b8" }}>
            Lead Full Stack na Rezervo · Fundador da GSEC
          </div>
        </div>
        <div style={{ display: "flex", width: 440, height: 630, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoSrc} width={460} height={630} alt="" style={{ objectFit: "cover" }} />
        </div>
      </div>
    ),
    size,
  );
}
