import { useMemo, useState } from 'react'
import {
  VlAccordion,
  VlAvatar,
  VlBadge,
  VlButton,
  VlCard,
  VlKbd,
  VlLineChart,
  VlMetricGrid,
  VlQuadrantCanvas,
  VlStatTile,
  VlStripeMetricTile,
  VlTable,
  VlTimeline,
  useToast,
  type ChartSeriesInput,
  type TableColumn,
  type VlQuadrantPoint,
  type VlQuadrantStroke,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

interface CompoundRow extends Record<string, unknown> {
  id: string
  name: string
  model: string
  halfLife: string
  status: string
}

export function DataDisplayView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [quadPoints, setQuadPoints] = useState<VlQuadrantPoint[]>([{ x: 0.35, y: 0.42 }])
  const [quadStrokes, setQuadStrokes] = useState<VlQuadrantStroke[]>([])

  const chartSeries = useMemo<ChartSeriesInput[]>(() => {
    const e2Pts = Array.from({ length: 25 }).map((_, h) => {
      const y = 38 + 48 * Math.exp(-Math.pow((h - 8) / 7, 2)) + 10 * Math.sin(h / 4)
      return { x: h, y, yLow: Math.max(0, y - 9), yHigh: y + 9 }
    })
    const cpaPts = Array.from({ length: 25 }).map((_, h) => {
      const y = 18 + 30 * Math.exp(-Math.pow((h - 14) / 8, 2))
      return { x: h, y }
    })
    return [
      { id: 'e2', label: t.data.chart.e2SeriesName, unit: 'pg/mL', fill: true, points: e2Pts },
      { id: 'cpa', label: t.data.chart.cpaSeriesName, unit: 'ng/mL', points: cpaPts },
    ]
  }, [t.data.chart.cpaSeriesName, t.data.chart.e2SeriesName])

  const columns: TableColumn<CompoundRow>[] = [
    { key: 'name', label: t.data.columns.name, sortable: true },
    { key: 'model', label: t.data.columns.model, sortable: true },
    { key: 'halfLife', label: t.data.columns.halfLife, sortable: true },
    {
      key: 'status',
      label: t.data.columns.status,
      render: (val) => <VlBadge tone="primary" size="sm">{String(val)}</VlBadge>,
    },
  ]

  const rows: CompoundRow[] = [
    { id: 'ev', name: 'Estradiol Valerate', model: t.data.rows.evModel, halfLife: '3.5–5 d', status: t.data.rows.evStatus },
    { id: 'oral', name: 'Oral Estradiol', model: t.data.rows.oralModel, halfLife: '13–17 h', status: t.data.rows.oralStatus },
    { id: 'cpa', name: 'Cyproterone Acetate', model: t.data.rows.cpaModel, halfLife: '38–48 h', status: t.data.rows.cpaStatus },
    { id: 'p4', name: 'Progesterone', model: t.data.rows.p4Model, halfLife: '16–18 h', status: t.data.rows.p4Status },
  ]

  return (
    <div className="demo-view">
      <VlMetricGrid columns={2}>
        <VlStatTile
          label={t.data.stats.e2Title}
          value="82.1 pg/mL"
          hint={`${t.data.stats.e2Subtitle} · ${t.data.stats.e2Badge}`}
        />
        <VlStatTile
          label={t.data.stats.cpaTitle}
          value="46.4 ng/mL"
          hint={`${t.data.stats.cpaSubtitle} · ${t.data.stats.cpaBadge}`}
        />
      </VlMetricGrid>

      <VlCard className="demo-col" style={{ gap: 10 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          <span>{t.data.chart.cardTitle}</span>
          <VlBadge tone="secondary">{t.data.chart.cardSubtitle}</VlBadge>
        </div>
        <VlLineChart
          series={chartSeries}
          showScrubber
          xFormatter={(x) => `${String(Math.round(x)).padStart(2, '0')}:00`}
          referenceLines={[{ y: 85, label: t.data.chart.nowLineLabel }]}
          markers={[
            { x: 8, y: 88, label: t.data.chart.e2Point1 },
            { x: 14, y: 48, label: t.data.chart.e2Point2 },
          ]}
        />
        <div className="demo-grid-2">
          <VlStripeMetricTile
            label={t.data.chart.e2SeriesName}
            value="86.2 pg/mL"
            subtitle="Peak 08:00 · 68% CI band"
            color="var(--chart-series-1)"
          />
          <VlStripeMetricTile
            label={t.data.chart.cpaSeriesName}
            value="48.0 ng/mL"
            subtitle="Peak 14:00 · Steady state"
            color="var(--chart-series-2)"
          />
        </div>
      </VlCard>

      <div className="demo-grid-2">
        <VlCard className="demo-col" style={{ gap: 10 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            <span>Affect Circumplex (VlQuadrantCanvas)</span>
            <VlButton
              size="xs"
              variant="ghost"
              onClick={() => {
                setQuadPoints([])
                setQuadStrokes([])
              }}
            >
              Clear
            </VlButton>
          </div>
          <VlQuadrantCanvas
            points={quadPoints}
            strokes={quadStrokes}
            height={230}
            hint="Tap or draw freehand stroke"
            labels={{
              topLeft: 'Anxious / Tense',
              topRight: 'Excited / Joyful',
              bottomLeft: 'Low / Fatigued',
              bottomRight: 'Calm / Relaxed',
            }}
            onPointAdded={(pt) => setQuadPoints((prev) => [...prev, pt])}
            onStrokeAdded={(st) => setQuadStrokes((prev) => [...prev, st])}
          />
        </VlCard>

        <VlCard className="demo-col" style={{ gap: 10 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            <span>{t.data.timeline.cardTitle}</span>
            <VlBadge tone="primary">{t.data.timeline.cardSubtitle}</VlBadge>
          </div>
          <VlTimeline
            groups={[
              {
                date: t.data.timeline.item1Group,
                items: [
                  {
                    id: '1',
                    time: '09:00',
                    title: t.data.timeline.item1Title,
                    subtitle: `${t.data.timeline.item1Sub} · ${t.data.timeline.item1Badge}`,
                    color: 'var(--accent-primary)',
                  },
                  {
                    id: '2',
                    time: '14:30',
                    title: t.data.timeline.item2Title,
                    subtitle: `${t.data.timeline.item2Sub} · ${t.data.timeline.item2Badge}`,
                    color: 'var(--accent-secondary)',
                  },
                ],
              },
              {
                date: t.data.timeline.item3Group,
                items: [
                  {
                    id: '3',
                    time: '21:00',
                    title: t.data.timeline.item3Title,
                    subtitle: `${t.data.timeline.item3Sub} · ${t.data.timeline.item3Badge}`,
                    color: 'var(--accent-info)',
                  },
                ],
              },
            ]}
          />
        </VlCard>
      </div>

      <VlCard>
        <div className="demo-section-title">{t.data.tableCardTitle}</div>
        <VlTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          onRowClick={(r) => toast.info(`${r.name} · ${r.halfLife}`)}
        />
      </VlCard>

      <div className="demo-grid-2">
        <VlCard>
          <div className="demo-section-title">{t.data.accordionCardTitle}</div>
          <VlAccordion title={t.data.acc1Title} defaultOpen>
            <p className="demo-muted" style={{ margin: 0 }}>{t.data.acc1Body}</p>
          </VlAccordion>
          <VlAccordion title={t.data.acc2Title}>
            <p className="demo-muted" style={{ margin: 0 }}>{t.data.acc2Body}</p>
          </VlAccordion>
        </VlCard>

        <VlCard className="demo-col" style={{ gap: 12 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            {t.data.avatarCardTitle}
          </div>
          <div className="demo-row">
            <VlAvatar name="MZ" size={38} />
            <VlAvatar name="VL" size={38} tone="secondary" />
            <VlAvatar name="UI" size={38} shape="rect" tone="neutral" />
          </div>
          <div className="demo-muted">{t.data.kbdDivider}</div>
          <div className="demo-row" style={{ gap: 14 }}>
            <span className="demo-row" style={{ gap: 4 }}>
              <VlKbd>Ctrl</VlKbd>+<VlKbd>K</VlKbd>
              <span className="demo-muted">{t.data.kbdCommandLabel}</span>
            </span>
            <span className="demo-row" style={{ gap: 4 }}>
              <VlKbd>Ctrl</VlKbd>+<VlKbd>B</VlKbd>
              <span className="demo-muted">{t.data.kbdSidebarLabel}</span>
            </span>
          </div>
        </VlCard>
      </div>
    </div>
  )
}
