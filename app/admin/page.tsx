import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/guard";
import { loadDashboard, type AlertState, type Kpi } from "@/lib/observability/aggregate";
import { VITAL_THRESHOLDS, parseRange, type RangeKey, type Rating } from "@/lib/observability/types";
import { AreaChart, BarRow, Sparkline, StackBar, type BarTone } from "./_components/charts";
import {
  BROWSER_LABEL,
  DEVICE_LABEL,
  SECTION_LABEL,
  delta,
  fmtBytes,
  fmtDateTime,
  fmtDec,
  fmtDuration,
  fmtInt,
  fmtMs,
  fmtPct,
  fmtVital,
} from "./_components/format";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const RANGES: Array<{ key: RangeKey; label: string }> = [
  { key: "24h", label: "24 horas" },
  { key: "7d", label: "7 dias" },
  { key: "30d", label: "30 dias" },
];

const RATING_TEXT: Record<Rating, string> = { good: "Bom", ni: "Precisa melhorar", poor: "Ruim" };
const RATING_TONE: Record<Rating, BarTone> = { good: "good", ni: "warn", poor: "bad" };
const ALERT_TEXT: Record<AlertState, string> = {
  ok: "Normal",
  warn: "Atenção",
  crit: "Crítico",
  nodata: "Sem dados",
};
const ALERT_TONE: Record<AlertState, string> = {
  ok: "good",
  warn: "warn",
  crit: "bad",
  nodata: "mute",
};

function Section({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="admin-section">
      <h2 id={`${id}-title`} className="heading-flat">
        {title}
      </h2>
      <p className="admin-muted admin-lead">{lead}</p>
      {children}
    </section>
  );
}

function Card({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <article className="admin-card">
      <h3>{title}</h3>
      {sub && <p className="admin-sub">{sub}</p>}
      {children}
    </article>
  );
}

function Pill({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`admin-pill admin-pill-${tone}`}>{children}</span>;
}

function KpiCard({
  label,
  kpi,
  display,
  upIsGood,
}: {
  label: string;
  kpi: Kpi;
  display: string;
  upIsGood: boolean;
}) {
  const change = delta(kpi.value, kpi.prev, upIsGood);
  return (
    <article className="admin-card">
      <p className="admin-kpi-label">{label}</p>
      <p className="admin-kpi-value">{display}</p>
      <p className={`admin-delta admin-delta-${change.tone}`}>
        {change.text} <span className="admin-muted">vs. período anterior</span>
      </p>
      <Sparkline values={kpi.series} />
    </article>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const range = parseRange(typeof params.range === "string" ? params.range : undefined);
  const data = await loadDashboard(range);

  const open = data.alerts.filter((alert) => alert.state === "warn" || alert.state === "crit");
  const { funnel, signals, errors, security, system } = data;
  const lcp = data.vitals.find((vital) => vital.name === "LCP");
  const noData = system.eventsInWindow === 0;
  const glTotal = signals.webgl.yes + signals.webgl.no;
  const rmTotal = signals.reducedMotion.yes + signals.reducedMotion.no;
  const deviceTotal = data.devices.m + data.devices.t + data.devices.d;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1>Observabilidade</h1>
          <p className="admin-muted">Atualizado em {fmtDateTime(data.generatedAt)} (horário de Brasília)</p>
        </div>
        <div className="admin-header-actions">
          <Pill tone={open.length === 0 ? "good" : "warn"}>
            {open.length === 0 ? "Sem alertas" : `${open.length} alerta(s)`}
          </Pill>
          <nav aria-label="Período" className="admin-range">
            {RANGES.map((item) => (
              <Link
                key={item.key}
                href={`/admin?range=${item.key}`}
                prefetch={false}
                aria-current={item.key === range ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <form method="post" action="/api/admin/logout">
            <button type="submit" className="admin-button admin-button-ghost">
              Sair
            </button>
          </form>
        </div>
      </header>

      <nav aria-label="Seções do painel" className="admin-tabs">
        <a href="#resumo">Resumo</a>
        <a href="#vitals">Web Vitals</a>
        <a href="#contato">Contato</a>
        <a href="#trafego">Tráfego</a>
        <a href="#sinais">Sinais do site</a>
        <a href="#erros">Erros</a>
        <a href="#sistema">Alertas e sistema</a>
        <a href="#integracao">Integração</a>
      </nav>

      <p className="admin-note" role="note">
        As medições de uso vêm só de visitantes que aceitaram os cookies opcionais, então os números
        subestimam o tráfego total. Em 7 e 30 dias, visitantes são a soma dos visitantes únicos de cada
        dia.
        {noData && " Ainda não há medições neste período."}
      </p>

      <Section id="resumo" title="Resumo" lead="O que mudou no período, comparado ao período anterior de mesma duração.">
        <div className="admin-grid-kpi">
          <KpiCard label="Visitantes" kpi={data.kpis.visitors} display={fmtInt(data.kpis.visitors.value ?? 0)} upIsGood />
          <KpiCard label="Páginas vistas" kpi={data.kpis.pageviews} display={fmtInt(data.kpis.pageviews.value ?? 0)} upIsGood />
          <KpiCard label="Intenções de contato" kpi={data.kpis.contactIntents} display={fmtInt(data.kpis.contactIntents.value ?? 0)} upIsGood />
          <KpiCard label="Erros de JavaScript" kpi={data.kpis.errors} display={fmtInt(data.kpis.errors.value ?? 0)} upIsGood={false} />
          <KpiCard label="LCP p75" kpi={data.kpis.lcp} display={fmtVital("LCP", data.kpis.lcp.value)} upIsGood={false} />
        </div>
      </Section>

      <Section
        id="vitals"
        title="Web Vitals de usuários reais"
        lead="Percentil 75 de cada métrica, a mesma régua do Google. Meta do projeto: Lighthouse mobile igual ou acima de 90."
      >
        <div className="admin-grid-3">
          {data.vitals.map((vital) => {
            const limit = VITAL_THRESHOLDS[vital.name];
            return (
              <Card key={vital.name} title={vital.name} sub={`${fmtInt(vital.samples)} amostra(s)`}>
                <p className="admin-kpi-value">
                  {fmtVital(vital.name, vital.p75)}{" "}
                  {vital.rating && <Pill tone={RATING_TONE[vital.rating]}>{RATING_TEXT[vital.rating]}</Pill>}
                </p>
                {vital.samples > 0 && (
                  <StackBar
                    percentValues
                    parts={[
                      { label: "Bom", value: vital.good, tone: "good" },
                      { label: "A melhorar", value: vital.ni, tone: "warn" },
                      { label: "Ruim", value: vital.poor, tone: "bad" },
                    ]}
                  />
                )}
                <p className="admin-sub">
                  Limite bom: {fmtVital(vital.name, limit.good)}. Celular {fmtVital(vital.name, vital.byDevice.m)} ·
                  Desktop {fmtVital(vital.name, vital.byDevice.d)}
                </p>
              </Card>
            );
          })}
        </div>
        {lcp && (
          <Card title="Evolução do LCP p75" sub={`Por ${data.bucketUnit}; lacunas são períodos sem amostras`}>
            <AreaChart
              label="LCP p75 ao longo do período"
              labels={data.labels}
              series={[{ name: "LCP p75", values: lcp.series }]}
              format={(value) => fmtMs(value)}
              threshold={VITAL_THRESHOLDS.LCP.good}
            />
          </Card>
        )}
      </Section>

      <Section
        id="contato"
        title="Contato"
        lead="O formulário envia a mensagem direto para o e-mail (com verificação antispam). O WhatsApp abre o app do visitante, então ali a medição para no clique."
      >
        <div className="admin-grid-2">
          <Card title="Funil" sub="Visitantes distintos em cada etapa">
            <BarRow label="Visitaram o site" value={funnel.visitors} max={funnel.visitors} text={fmtInt(funnel.visitors)} />
            <BarRow label="Chegaram a Contato" value={funnel.reachedContact} max={funnel.visitors} text={`${fmtInt(funnel.reachedContact)} · ${fmtPct(funnel.reachedContact, funnel.visitors)}`} />
            <BarRow label="Começaram a preencher" value={funnel.started} max={funnel.visitors} text={`${fmtInt(funnel.started)} · ${fmtPct(funnel.started, funnel.reachedContact)}`} />
            <BarRow label="Mensagem enviada pelo formulário" value={funnel.email} max={funnel.visitors} tone="good" text={fmtInt(funnel.email)} />
            <BarRow label="Clicaram no WhatsApp" value={funnel.whatsapp} max={funnel.visitors} tone="good" text={fmtInt(funnel.whatsapp)} />
            <p className="admin-sub">
              Conversão (qualquer intenção sobre visitantes): {fmtPct(funnel.anyIntent, funnel.visitors)}. A
              porcentagem de &quot;começaram&quot; é sobre quem chegou a Contato.
            </p>
          </Card>
          <Card title="Intenções de contato" sub={`Por ${data.bucketUnit}`}>
            <AreaChart
              label="Intenções de contato ao longo do período"
              labels={data.labels}
              series={[{ name: "Intenções", values: data.kpis.contactIntents.series }]}
            />
          </Card>
        </div>
      </Section>

      <Section id="trafego" title="Tráfego" lead="Visitas, origem, dispositivo e até onde as pessoas rolam a página.">
        <div className="admin-grid-2">
          <Card title="Visitantes e páginas vistas" sub={`Por ${data.bucketUnit}`}>
            <AreaChart
              label="Visitantes e páginas vistas ao longo do período"
              labels={data.labels}
              series={[
                { name: "Visitantes", values: data.kpis.visitors.series },
                { name: "Páginas vistas", values: data.kpis.pageviews.series, dashed: true },
              ]}
            />
          </Card>
          <Card title="Origem do tráfego" sub="Visitantes por origem">
            {data.referrers.length === 0 && <p className="admin-muted">Sem dados.</p>}
            {data.referrers.map((item) => (
              <BarRow key={item.label} label={item.label} value={item.visitors} max={data.referrers[0].visitors} text={fmtInt(item.visitors)} />
            ))}
          </Card>
          <Card title="Até onde rolam" sub="Visitantes que chegaram a cada seção">
            {data.reach.map((item) => (
              <BarRow
                key={item.section}
                label={SECTION_LABEL[item.section]}
                value={item.visitors}
                max={funnel.visitors}
                text={`${fmtInt(item.visitors)} · ${fmtPct(item.visitors, funnel.visitors)}`}
              />
            ))}
          </Card>
          <Card title="Dispositivo, navegador e idioma">
            <p className="admin-sub">Dispositivo</p>
            <StackBar
              parts={[
                { label: DEVICE_LABEL.m, value: data.devices.m, tone: "primary" },
                { label: DEVICE_LABEL.d, value: data.devices.d, tone: "good" },
                { label: DEVICE_LABEL.t, value: data.devices.t, tone: "warn" },
              ]}
            />
            <p className="admin-sub">Navegador</p>
            {data.browsers.length === 0 && deviceTotal === 0 && <p className="admin-muted">Sem dados.</p>}
            {data.browsers.map((item) => (
              <BarRow key={item.browser} label={BROWSER_LABEL[item.browser]} value={item.visitors} max={data.browsers[0].visitors} text={fmtInt(item.visitors)} />
            ))}
            <p className="admin-sub">
              Trocas de idioma: {fmtInt(data.lang.toEn)} para inglês e {fmtInt(data.lang.toPt)} para português,
              feitas por {fmtInt(data.lang.visitors)} visitante(s).
            </p>
          </Card>
        </div>
      </Section>

      <Section id="sinais" title="Sinais do site" lead="Medidas específicas deste projeto.">
        <div className="admin-grid-3">
          <Card title="WebGL2 nas pedras 3D" sub="Visitas em que o StoneField ficou ativo">
            {glTotal === 0 ? (
              <p className="admin-muted">Sem dados.</p>
            ) : (
              <StackBar
                parts={[
                  { label: "WebGL2", value: signals.webgl.yes, tone: "good" },
                  { label: "Sprites de fallback", value: signals.webgl.no, tone: "warn" },
                ]}
              />
            )}
          </Card>
          <Card title="Tempo do PageLoader" sub="Até a página ser liberada (body.page-ready)">
            <p className="admin-kpi-value">{fmtMs(signals.loader.p50)}</p>
            <p className="admin-sub">
              p50 · p75 {fmtMs(signals.loader.p75)} · p95 {fmtMs(signals.loader.p95)} ·{" "}
              {fmtInt(signals.loader.samples)} amostra(s)
            </p>
          </Card>
          <Card title="Movimento reduzido" sub="Visitas com prefers-reduced-motion">
            {rmTotal === 0 ? (
              <p className="admin-muted">Sem dados.</p>
            ) : (
              <>
                <p className="admin-kpi-value">{fmtPct(signals.reducedMotion.yes, rmTotal)}</p>
                <p className="admin-sub">
                  {fmtInt(signals.reducedMotion.yes)} de {fmtInt(rmTotal)} visita(s)
                </p>
              </>
            )}
          </Card>
        </div>
      </Section>

      <Section id="erros" title="Erros de JavaScript" lead="Agrupados por mensagem e arquivo. No máximo 5 por visita; ruídos conhecidos são ignorados.">
        <Card
          title="Grupos de erro"
          sub={
            errors.perThousandViews === null
              ? `${fmtInt(errors.total)} evento(s)`
              : `${fmtInt(errors.total)} evento(s) · ${fmtDec(errors.perThousandViews, 1)} por mil páginas vistas`
          }
        >
          {errors.groups.length === 0 ? (
            <p className="admin-muted">Nenhum erro no período.</p>
          ) : (
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Erro</th>
                    <th scope="col">Arquivo</th>
                    <th scope="col">Eventos</th>
                    <th scope="col">Visitantes</th>
                    <th scope="col">Navegadores</th>
                    <th scope="col">Último</th>
                  </tr>
                </thead>
                <tbody>
                  {errors.groups.map((group) => (
                    <tr key={`${group.message}|${group.source}`}>
                      <td>
                        <code>{group.message}</code>
                      </td>
                      <td>{group.source || "—"}</td>
                      <td>{fmtInt(group.count)}</td>
                      <td>{fmtInt(group.visitors)}</td>
                      <td>{group.browsers.map((browser) => BROWSER_LABEL[browser]).join(", ")}</td>
                      <td>{fmtDateTime(group.lastSeen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </Section>

      <Section id="sistema" title="Alertas e sistema" lead="Regras avaliadas sempre que o painel abre. Não há envio de e-mail: use o endpoint de saúde em um monitor externo.">
        <div className="admin-grid-2">
          <Card title="Alertas">
            <ul className="admin-list">
              {data.alerts.map((alert) => (
                <li key={alert.id}>
                  <div>
                    <b>{alert.label}</b>
                    <p className="admin-sub">{alert.detail}</p>
                  </div>
                  <Pill tone={ALERT_TONE[alert.state]}>{ALERT_TEXT[alert.state]}</Pill>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Segurança do painel" sub="Tentativas de login no período">
            <ul className="admin-list">
              <li>
                <span>Entradas</span>
                <b>{fmtInt(security.ok)}</b>
              </li>
              <li>
                <span>Falhas</span>
                <b>{fmtInt(security.fail)}</b>
              </li>
              <li>
                <span>Bloqueios</span>
                <b>{fmtInt(security.locked)}</b>
              </li>
              <li>
                <span>Última entrada</span>
                <b>{fmtDateTime(security.lastOk)}</b>
              </li>
              <li>
                <span>Última falha</span>
                <b>{fmtDateTime(security.lastFail)}</b>
              </li>
            </ul>
          </Card>
          <Card title="Coleta e armazenamento">
            <ul className="admin-list">
              <li>
                <span>Eventos no período</span>
                <b>{fmtInt(system.eventsInWindow)}</b>
              </li>
              <li>
                <span>Primeira e última medição</span>
                <b>
                  {fmtDateTime(system.firstEventAt)} a {fmtDateTime(system.lastEventAt)}
                </b>
              </li>
              <li>
                <span>{system.storage.backend === "neon" ? "Dias no banco (Neon)" : "Arquivos em disco"}</span>
                <b>
                  {fmtInt(system.storage.files)} · {fmtBytes(system.storage.bytes)}
                </b>
              </li>
              <li>
                <span>Histórico guardado</span>
                <b>{system.storage.retentionDays} dias</b>
              </li>
              <li>
                <span>Limite de gravação por dia</span>
                <b>{fmtBytes(system.storage.maxDayBytes)}</b>
              </li>
              <li>
                <span>Última gravação (neste processo)</span>
                <b>{fmtDateTime(system.storage.lastWriteAt)}</b>
              </li>
            </ul>
          </Card>
          <Card title="Servidor">
            <ul className="admin-list">
              <li>
                <span>Node.js</span>
                <b>{system.nodeVersion}</b>
              </li>
              <li>
                <span>Processo no ar há</span>
                <b>{fmtDuration(system.uptimeSeconds)}</b>
              </li>
              <li>
                <span>Eventos descartados desde o início</span>
                <b>{fmtInt(system.storage.droppedSinceStart)}</b>
              </li>
            </ul>
          </Card>
        </div>
      </Section>

      <Section id="integracao" title="Integração" lead="Rotas disponíveis para monitores e automações.">
        <div className="admin-grid-2">
          <Card title="Saúde (pública)" sub="Aponte o UptimeRobot ou o Better Stack para cá">
            <pre className="admin-pre">GET /api/health{"\n"}→ {`{ "status": "ok", "time": "…" }`}</pre>
          </Card>
          <Card title="Métricas em JSON (exige login)" sub="Os mesmos dados deste painel">
            <pre className="admin-pre">GET /api/admin/metrics?range=24h|7d|30d</pre>
          </Card>
        </div>
      </Section>
    </div>
  );
}
