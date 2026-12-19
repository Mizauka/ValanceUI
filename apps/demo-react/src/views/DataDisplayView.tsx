import './DataDisplayView.css'
import { useMemo, useState } from 'react'
import {
  VlAccordion,
  VlAvatar,
  VlBadge,
  VlCard,
  VlDivider,
  VlKbd,
  VlLineChart,
  VlStatTile,
  VlTable,
  VlTimeline,
  useToast,
  type ChartSeriesInput,
  type TableColumn,
  type TimelineItem,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export default function DataDisplayView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const columns = useMemo<TableColumn[]>(
    () => [
      { key: 'name', label: t.data.columns.name },
      { key: 'model', label: t.data.columns.model },
      { key: 'halfLife', label: t.data.columns.halfLife, align: 'right' },
      { key: 'status', label: t.data.columns.status, align: 'center' },
    ],
    [t],
  )

  const rows = useMemo(
    () => [
      {
        name: 'Estradiol Valerate (IM)',
        model: t.data.rows.evModel,
        halfLife: '120.5 h',
        status: t.data.rows.evStatus,
        statusTone: 'secondary' as const,
      },
      {
        name: 'Estradiol (Oral)',
        model: t.data.rows.oralModel,
        halfLife: '14.2 h',
        status: t.data.rows.oralStatus,
        statusTone: 'neutral' as const,
      },
      {
        name: 'Cyproterone Acetate',
        model: t.data.rows.cpaModel,
        halfLife: '48.0 h',
        status: t.data.rows.cpaStatus,
        statusTone: 'secondary' as const,
      },
      {
        name: 'Progesterone',
        model: t.data.rows.p4Model,
        halfLife: '16.5 h',
        status: t.data.rows.p4Status,
        statusTone: 'primary' as const,
      },
    ],
    [t],
  )

  const chartSeries = useMemo<ChartSeriesInput[]>(() => {
    const e2Points = []
    const cpaPoints = []
    const baseLine = []
    for (let h = 0; h <= 72; h += 2) {
      const wave = Math.exp(-h / 26) * Math.sin(h / 7.5 + 0.4) * 55
      const y1 = Math.max(25, 195 + wave + Math.sin(h / 5) * 28)
      const y0 = Math.max(20, 175 + wave * 0.72)
      e2Points.push({ x: h, y: y1, ciLow: y1 * 0.84, ciHigh: y1 * 1.18 })
      baseLine.push({ x: h, y: y0 })
      cpaPoints.push({ x: h, y: Math.max(8, 38 * Math.exp(-h / 42) + 12 + Math.cos(h / 9) * 6) })
    }
    return [
      {
        key: 'e2',
        name: t.data.chart.e2SeriesName,
        unit: 'pg/mL',
        points: e2Points,
        baselinePoints: baseLine,
        markers: [
          { x: 18, y: 238, label: t.data.chart.e2Point1 },
          { x: 46, y: 176, label: t.data.chart.e2Point2 },
        ],
      },
      {
        key: 'cpa',
        name: t.data.chart.cpaSeriesName,
        unit: 'ng/mL',
        points: cpaPoints,
        areaFill: true,
      },
    ]
  }, [t])

  const [selectedTimelineId, setSelectedTimelineId] = useState<string | number>('d-1')
  const timelineItems = useMemo<TimelineItem[]>(
    () => [
      {
        id: 'd-1',
        group: t.data.timeline.item1Group,
        time: '08:30',
        title: t.data.timeline.item1Title,
        subtitle: t.data.timeline.item1Sub,
        badge: t.data.timeline.item1Badge,
        tone: 'primary',
        icon: 'pill',
      },
      {
        id: 'd-2',
        group: t.data.timeline.item2Group,
        time: '14:15',
        title: t.data.timeline.item2Title,
        subtitle: t.data.timeline.item2Sub,
        badge: t.data.timeline.item2Badge,
        tone: 'secondary',
        icon: 'flask',
      },
      {
        id: 'd-3',
        group: t.data.timeline.item3Group,
        time: '21:00',
        title: t.data.timeline.item3Title,
        subtitle: t.data.timeline.item3Sub,
        badge: t.data.timeline.item3Badge,
        tone: 'success',
        icon: 'check',
      },
    ],
    [t],
  )

  return (
    <div className="v-data">
      <div className="stat-grid">
        <VlStatTile
          title={t.data.stats.e2Title}
          value="214.8 pg/mL"
          subtitle={t.data.stats.e2Subtitle}
          badge={t.data.stats.e2Badge}
          tone="primary"
          m3Shape="clover-4"
          icon="curve"
        />
        <VlStatTile
          title={t.data.stats.cpaTitle}
          value="18.4 ng/mL"
          subtitle={t.data.stats.cpaSubtitle}
          badge={t.data.stats.cpaBadge}
          tone="secondary"
          m3Shape="cookie-7"
          icon="flask"
        />
      </div>

      {/* Generalized Cross-Repo SVG Time-Series Line Chart */}
      <VlCard
        title={t.data.chart.cardTitle}
        subtitle={t.data.chart.cardSubtitle}
        accentSide="left"
        accentTone="primary"
      >
        <VlLineChart
          title={t.data.chart.chartTitle}
          series={chartSeries}
          referenceLines={[{ x: 36, label: t.data.chart.nowLineLabel }]}
        />
      </VlCard>

      <div className="two-col">
        <VlCard title={t.data.tableCardTitle} accentSide="left" accentTone="primary">
          <VlTable
            columns={columns}
            rows={rows}
            striped
            renderCell={(colKey, row, value) =>
              colKey === 'status' ? (
                <VlBadge
                  tone={(row.statusTone as 'primary' | 'secondary' | 'neutral') ?? 'neutral'}
                  size="xs"
                >
                  {String(value ?? '')}
                </VlBadge>
              ) : (
                String(value ?? '')
              )
            }
          />
        </VlCard>

        <VlCard
          title={t.data.timeline.cardTitle}
          subtitle={t.data.timeline.cardSubtitle}
          accentSide="left"
          accentTone="secondary"
        >
          <VlTimeline
            items={timelineItems}
            activeId={selectedTimelineId}
            onSelect={(it) => {
              setSelectedTimelineId(it.id)
              toast.info(t.data.timeline.selectToast(it.title))
            }}
          />
        </VlCard>
      </div>

      <div className="two-col">
        <VlCard title={t.data.accordionCardTitle} accentSide="left" accentTone="secondary">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <VlAccordion defaultOpen title={t.data.acc1Title} count={3} icon="book" bordered>
              <div className="acc-inner">{t.data.acc1Body}</div>
            </VlAccordion>
            <VlAccordion title={t.data.acc2Title} count={5} icon="flask" bordered>
              <div className="acc-inner">{t.data.acc2Body}</div>
            </VlAccordion>
          </div>
        </VlCard>

        <VlCard title={t.data.avatarCardTitle} surface="surface">
          <div className="avatar-row">
            <VlAvatar name="Mizauka" size="sm" status="online" />
            <VlAvatar name="Cats On Plains" size="md" tone="secondary" status="busy" />
            <VlAvatar name="VU" size="lg" m3Shape="clover-4" tone="primary" />
            <VlAvatar name="M3" size="lg" m3Shape="cookie-6" tone="secondary" />
            <VlAvatar name="EX" size="lg" m3Shape="sunny" tone="primary" />
            <VlAvatar name="LV" size="lg" m3Shape="heart" tone="secondary" status="online" />
          </div>

          <VlDivider label={t.data.kbdDivider} spacing="md" />

          <div className="kbd-row">
            <span>{t.data.kbdCommandLabel}</span>
            <VlKbd keys="Ctrl + K" />
            <span>{t.data.kbdSidebarLabel}</span>
            <VlKbd keys="Ctrl + B" />
          </div>
        </VlCard>
      </div>
    </div>
  )
}
