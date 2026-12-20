import { useCallback, useEffect, useMemo } from 'react'
import { useLocale, type SideNavGroup, type ValanceLocale } from '@mizauka/valance-ui/react'
import { DEMO_SECTIONS, buildDemoNavGroups, type DemoSectionMeta } from '../demoCatalog'
import type { DemoMessages } from './types'
import { DEMO_ZH_CN } from './zh-CN'
import { DEMO_ZH_TW } from './zh-TW'
import { DEMO_EN } from './en'
import { DEMO_JA } from './ja'

export type { DemoMessages, DemoSectionText } from './types'

export const DEMO_MESSAGES: Record<ValanceLocale, DemoMessages> = {
  'zh-CN': DEMO_ZH_CN,
  'zh-TW': DEMO_ZH_TW,
  en: DEMO_EN,
  ja: DEMO_JA,
}

export function getDemoMessages(locale: ValanceLocale): DemoMessages {
  return DEMO_MESSAGES[locale] ?? DEMO_ZH_CN
}

export function useDemoI18n() {
  const { locale, localePreference, localeOptions, setLocale, cycleLocale } = useLocale()
  const t = useMemo<DemoMessages>(() => getDemoMessages(locale), [locale])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${t.meta.documentTitle} (React)`
    }
  }, [t.meta.documentTitle])

  const localizedSections = useMemo<DemoSectionMeta[]>(
    () =>
      DEMO_SECTIONS.map((sec) => {
        const tr = t.catalog.sections[sec.id]
        if (!tr) return sec
        return {
          ...sec,
          title: tr.title,
          group: tr.group,
          badge: tr.badge !== undefined ? tr.badge : sec.badge,
          summary: tr.summary,
        }
      }),
    [t],
  )

  const getLocalizedNavGroups = useCallback(
    (openIds: Set<string>): SideNavGroup[] =>
      buildDemoNavGroups(openIds).map((grp) => {
        const items = grp.items.map((item) => {
          const tr = t.catalog.sections[item.id]
          if (!tr) return item
          return {
            ...item,
            label: tr.title,
            badge: tr.badge !== undefined ? tr.badge : item.badge,
          }
        })
        const firstId = items[0]?.id
        const groupTitle = firstId ? t.catalog.sections[firstId]?.group : undefined
        return {
          ...grp,
          label: groupTitle ?? grp.label,
          items,
        }
      }),
    [t],
  )

  return {
    t,
    locale,
    localePreference,
    localeOptions,
    setLocale,
    cycleLocale,
    localizedSections,
    getLocalizedNavGroups,
  }
}
