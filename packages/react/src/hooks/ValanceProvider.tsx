import { useEffect, type ReactNode } from 'react'
import { configureThemeMode, useThemeMode, type ThemeModeOptions } from './useThemeMode'
import { configureLocale, initLocale, type LocaleConfigOptions } from './useLocale'
import { MotionOverlayProvider } from './useMotionOverlay'
import { VlDockStyleProvider, type VlDockStyle } from '../components/overlays/vlDockSheetMetrics'

export interface ValanceProviderProps {
  theme?: ThemeModeOptions
  locale?: LocaleConfigOptions
  dockStyle?: VlDockStyle
  children: ReactNode
}

export function ValanceProvider({
  theme,
  locale,
  dockStyle = 'floating',
  children,
}: ValanceProviderProps) {
  if (theme) configureThemeMode(theme)
  if (locale) configureLocale(locale)
  useThemeMode(theme)

  useEffect(() => {
    initLocale()
  }, [])

  return (
    <MotionOverlayProvider>
      <VlDockStyleProvider style={dockStyle}>{children}</VlDockStyleProvider>
    </MotionOverlayProvider>
  )
}
