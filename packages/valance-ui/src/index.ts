/**
 * @mizauka/valance-ui — Framework-Agnostic Core Entry (`.`)
 * Zero runtime dependency on Vue or React.
 * Exports Layer 0 engines/stores/controllers, Layer 1 Signal + VNode + Component Kernel,
 * and all raw universal `VlComponentTag` definitions & TypeScript types.
 */

import './styles/style.css'
import { installTouchFeedback } from './styles/touchFeedback'

installTouchFeedback()

// ─── Layer 1: Universal Signal, VNode & Component Kernel ─────────────
export {
  signal,
  computed,
  watch,
  batch,
  untrack,
  withTracking,
  unwrapValue,
  type VlSignal,
  type VlReadonlySignal,
  type MaybeSignalOrGetter,
} from './kernel/signal'

export { createVlContext, type VlContextKey } from './kernel/context'

export {
  vl,
  VlFragment,
  VlPortal,
  VlContextProvider,
  hostSlot,
  domRef,
  rawEvent,
  cx,
  type VlKey,
  type VlStyle,
  type VlNode,
  type VlChild,
  type VlElementNode,
  type VlFragmentNode,
  type VlPortalNode,
  type VlContextNode,
  type VlHostSlotNode,
  type VlComponentTag,
  type VlDomRef,
} from './kernel/vnode'

export {
  defineVlComponent,
  VlProp,
  createModelBinding,
  eventToReactHandlerName,
  toCamelCase,
  toKebabCase,
  type VlFramework,
  type VlPropSchema,
  type VlPropsConfig,
  type VlModelBinding,
  type VlModelOptions,
  type VlSetupContext,
  type VlComponentSpec,
} from './kernel/component'

// ─── Layer 0: Motion, Springs, Shapes & Color Engine ─────────────────
export { installTouchFeedback } from './styles/touchFeedback'

export {
  VL_MOTION,
  prefersReducedMotion,
  isDesktopViewport,
  scaledDuration,
  VlFocusMemory,
} from './styles/motion'

export {
  VL_SPRINGS,
  VlSpring,
  resolveSpringSpec,
  scheduleSpringBatch,
  cancelSpringBatch,
  vlRubberBand,
  vlOvershootOf,
  vlSaturate,
  vlSheetProjectionTime,
  vlSheetSettleTolerance,
  vlLaunchSheetSpring,
  type VlSpringSpec,
  type VlSpringResolved,
  type VlSpringListener,
} from './styles/vlSpring'

export {
  M3_EXPRESSIVE_SHAPES,
  ALL_M3_SHAPES,
  M3_SHAPE_MAP,
  M3_SHAPE_CANONICAL_RECT,
  getM3ShapePath,
  getM3ShapePoints,
  morphM3ShapePath,
  type M3ShapeName,
  type M3ShapeCategory,
  type M3ShapeMeta,
} from './styles/m3Shapes'

export {
  STANDARD_PALETTES,
  PRIDE_PALETTES,
  ALL_PRESET_PALETTES,
  MONET_HARMONY_OPTIONS,
  generateMonetPalette,
  pickHarmoniousSecondaryHue,
  withSecondaryStrategy,
  resolveSurfaceModeOverrides,
  vlPressBrighten,
  getPaletteById,
  resolvePaletteTokens,
  normalizeHex,
  pickInkForBackground,
  hexToRgb,
  rgbToHex,
  hexToHsl,
  hslToHex,
  relativeLuminance,
  contrastRatio,
  type SurfaceMode,
  type PaletteGroup,
  type MonetHarmonyMode,
  type MonetHarmonyOption,
  type PaletteDefinition,
  type AccentRamp,
  type SurfacePalette,
  type PaletteThemeMode,
} from './styles/colorEngine'

// ─── Layer 0: Observable Stores & DOM Controllers ────────────────────
export {
  themePreferenceSignal,
  resolvedThemeSignal,
  accentSchemeSignal,
  paletteIdSignal,
  monetSeedSignal,
  monetHarmonySignal,
  monetHueShiftSignal,
  monetFollowSystemSignal,
  systemAccentHexSignal,
  effectiveMonetSeedSignal,
  surfaceModeSignal,
  activePaletteSignal,
  activeLightBgHexSignal,
  activeDarkBgHexSignal,
  configureThemeMode,
  initThemeStore,
  themeActions,
  runRipple,
  createThemeInitScript,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type ThemeModeOptions,
} from './stores/themeStore'

export {
  localePreferenceSignal,
  resolvedLocaleSignal,
  messagesSignal,
  localeOptionsSignal,
  configureLocale,
  initLocale,
  setLocale,
  cycleLocale,
  detectBrowserLocale,
  normalizeValanceLocale,
  getActiveLocale,
  getVlMessages,
  getLocalizedShapeLabel,
  getLocalizedIconGroupLabel,
  getLocalizedPaletteName,
  getLocalizedPaletteSubtitle,
  createLocaleInitScript,
  type ValanceLocale,
  type LocalePreference,
  type LocaleConfigOptions,
  type LocaleSelectOption,
  type VlLocaleMessages,
} from './stores/localeStore'

export {
  currentToastSignal,
  showToast,
  dismissToast,
  toastActions,
  type ToastTone,
  type ToastMessage,
  type ToastActionOptions,
} from './stores/toastStore'

export {
  registerBackHandler,
  dispatchBack,
  clearBackHandlers,
  ensureGlobalBackListeners,
  getBackStackSize,
  type BackHandlerEntry,
} from './stores/backStackStore'

export {
  globalViewportWidthSignal,
  detectViewportTier,
  createViewportTierSignals,
  type ViewportTier,
  type ReactViewportTier,
  type ViewportTierOptions,
} from './stores/viewportStore'

export {
  MOTION_OVERLAY_CONTEXT,
  DEFAULT_MOTION_OVERLAY_CONTEXT,
  createScopedMotionOverlayContext,
  type VlMotionOverlayContext,
} from './controllers/motionOverlayController'

export {
  createElasticPressController,
  type VlElasticMotion,
  type ElasticPressControllerOptions,
} from './controllers/elasticPressController'

export { createExpandableHeaderController } from './controllers/expandableHeaderController'
export {
  createSplitResizeController,
  type SplitResizeOptions,
} from './controllers/splitResizeController'
export {
  createPushDrawerController,
  easeNonlinear,
  type PushDrawerControllerOptions,
} from './controllers/pushDrawerController'
export {
  createNavScrubController,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
} from './controllers/navScrubController'
export {
  createWidthTransitionController,
  type WidthTransitionOptions,
} from './controllers/widthTransitionController'

// ─── Universal Component Definitions & Types ─────────────────────────
export { VlIcon, type VlIconProps } from './components/icons/VlIcon'
export {
  ICON_REGISTRY,
  ICON_CATEGORIES,
  registerIcons,
  getAllIconNames,
  type IconName,
  type BuiltinIconName,
  type IconNode,
  type IconCategory,
} from './components/icons/iconRegistry'

export * from './components/primitives'
export * from './components/forms'
export * from './components/navigation'
export * from './components/layout'
export {
  VL_DOCK_METRICS,
  vlConcentricFloatingTopRadius,
  DOCK_STYLE_CONTEXT,
  type VlDockStyle,
} from './components/overlays/vlDockSheetMetrics'
export * from './components/overlays'
export * from './components/data'
export * from './components/charts'
