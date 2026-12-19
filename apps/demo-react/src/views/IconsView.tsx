import { useMemo, useState } from 'react'
import {
  ICON_REGISTRY,
  VlBadge,
  VlCard,
  VlIcon,
  VlInput,
  VlSlider,
  useToast,
  type IconName,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

const ALL_ICON_NAMES = Object.keys(ICON_REGISTRY) as IconName[]

export function IconsView() {
  const { t } = useDemoI18n()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [size, setSize] = useState(20)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ALL_ICON_NAMES
    return ALL_ICON_NAMES.filter((name) => name.toLowerCase().includes(q))
  }, [query])

  const copyIcon = (name: IconName) => {
    const snippet = `<VlIcon name="${name}" size={${size}} />`
    navigator.clipboard?.writeText(snippet).catch(() => {})
    toast.info(t.icons.copiedToast(snippet))
  }

  return (
    <div className="demo-view">
      <VlCard>
        <div className="demo-section-title">
          <span>{t.icons.cardTitle}</span>
          <VlBadge tone="secondary">{t.icons.countBadge(filtered.length)}</VlBadge>
        </div>
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.icons.cardSubtitle}</p>

        <div className="demo-grid-2" style={{ marginBottom: 14, alignItems: 'end' }}>
          <VlInput
            value={query}
            onChange={setQuery}
            shape="pill"
            prefixIcon="search"
            clearable
            placeholder={t.icons.searchPlaceholder}
          />
          <VlSlider
            label={t.icons.sizeLabel}
            value={size}
            min={14}
            max={36}
            unit="px"
            showValue
            onChange={setSize}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 8 }}>
          {filtered.map((name) => (
            <button
              key={name}
              type="button"
              className="icon-tile"
              title={t.icons.copyTitle(name)}
              onClick={() => copyIcon(name)}
            >
              <VlIcon name={name} size={size} />
              <span>{name}</span>
            </button>
          ))}
        </div>
      </VlCard>
    </div>
  )
}
