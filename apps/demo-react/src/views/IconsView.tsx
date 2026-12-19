import './IconsView.css'
import { useMemo, useState } from 'react'
import {
  ICON_CATEGORIES,
  VlBadge,
  VlCard,
  VlIcon,
  VlInput,
  VlSlider,
  VlTag,
  getLocalizedIconGroupLabel,
  useToast,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export default function IconsView() {
  const { t } = useDemoI18n()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [iconSize, setIconSize] = useState(20)

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ICON_CATEGORIES.filter((c) => activeCategory === 'all' || c.id === activeCategory)
      .map((c) => ({
        ...c,
        icons: c.icons.filter((name) => !q || name.toLowerCase().includes(q)),
      }))
      .filter((c) => c.icons.length > 0)
  }, [query, activeCategory])

  const totalVisible = useMemo(
    () => filteredCategories.reduce((acc, c) => acc + c.icons.length, 0),
    [filteredCategories],
  )

  const copyIcon = async (name: string) => {
    const snippet = `<VlIcon name="${name}" size={${iconSize}} />`
    try {
      await navigator.clipboard?.writeText(snippet)
      toast.success(t.icons.copiedToast(snippet))
    } catch {
      toast.info(snippet)
    }
  }

  return (
    <div className="v-icons">
      <VlCard
        title={t.icons.cardTitle}
        subtitle={t.icons.cardSubtitle}
        accentSide="left"
        accentTone="secondary"
      >
        <div className="icon-controls">
          <div style={{ flex: 1, minWidth: 200 }}>
            <VlInput
              value={query}
              onChange={setQuery}
              shape="pill"
              prefixIcon="search"
              clearable
              placeholder={t.icons.searchPlaceholder}
            />
          </div>
          <div style={{ width: 200 }}>
            <VlSlider
              value={iconSize}
              onChange={setIconSize}
              min={12}
              max={36}
              step={2}
              label={t.icons.sizeLabel}
              unit="px"
            />
          </div>
          <VlBadge tone="primary" size="md">
            {t.icons.countBadge(totalVisible)}
          </VlBadge>
        </div>

        <div className="cat-chips">
          <VlTag
            clickable
            active={activeCategory === 'all'}
            tone="primary"
            onClick={() => setActiveCategory('all')}
          >
            {t.icons.allCategories}
          </VlTag>
          {ICON_CATEGORIES.map((cat) => (
            <VlTag
              key={cat.id}
              clickable
              active={activeCategory === cat.id}
              tone="secondary"
              onClick={() => setActiveCategory(cat.id)}
            >
              {getLocalizedIconGroupLabel(cat.id)}
            </VlTag>
          ))}
        </div>
      </VlCard>

      {filteredCategories.map((cat) => (
        <section key={cat.id} className="icon-section">
          <div className="cat-head">
            <strong>{getLocalizedIconGroupLabel(cat.id)}</strong>
            <VlBadge tone="neutral" size="xs">
              {cat.icons.length}
            </VlBadge>
          </div>

          <div className="icon-grid">
            {cat.icons.map((name) => (
              <button
                key={name}
                type="button"
                className="icon-tile shape-rect"
                title={t.icons.copyTitle(name)}
                onClick={() => copyIcon(name)}
              >
                <span className="icon-box">
                  <VlIcon name={name} size={iconSize} />
                </span>
                <span className="icon-name">{name}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
