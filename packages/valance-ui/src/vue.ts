/**
 * @mizauka/valance-ui/vue — Native Vue 3 Subpath Entry
 * Compiles the single canonical Valance UI component specifications into native Vue 3
 * components via `adaptToVue`, and exports all Vue 3 composables, `ValanceUI` plugin,
 * and `GlobalComponents` Volar/vue-tsc augmentation.
 */

import type { App, Plugin } from 'vue'
import './styles/style.css'
import { installTouchFeedback } from './styles/touchFeedback'
import { adaptToVue } from './adapters/vue'

installTouchFeedback()

// ─── Motion, Springs, Shapes & Color Engine ──────────────────────────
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

// ─── Icons ───────────────────────────────────────────────────────────
import { VlIcon as RawVlIcon, type VlIconProps } from './components/icons/VlIcon'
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
export type { VlIconProps }

export const VlIcon = adaptToVue(RawVlIcon)

// ─── Primitives & Expressive Shapes ──────────────────────────────────
import {
  VlButton as RawVlButton,
  VlIconButton as RawVlIconButton,
  VlBadge as RawVlBadge,
  VlTag as RawVlTag,
  VlDivider as RawVlDivider,
  VlAvatar as RawVlAvatar,
  VlKbd as RawVlKbd,
  VlShape as RawVlShape,
  VlMotionOverlay as RawVlMotionOverlay,
  VlElasticPress as RawVlElasticPress,
  VlFocusable as RawVlFocusable,
  type VlButtonVariant,
  type VlButtonSize,
  type VlButtonShape,
  type VlButtonProps,
  type VlHitPadding,
  type VlIconButtonProps,
  type VlBadgeProps,
  type VlTagProps,
  type VlDividerProps,
  type VlAvatarProps,
  type VlKbdProps,
  type VlShapeProps,
  type VlElasticPressProps,
  type VlFocusableProps,
  type VlMotionOverlayProps,
} from './components/primitives'

export const VlButton = adaptToVue(RawVlButton)
export const VlIconButton = adaptToVue(RawVlIconButton)
export const VlBadge = adaptToVue(RawVlBadge)
export const VlTag = adaptToVue(RawVlTag)
export const VlDivider = adaptToVue(RawVlDivider)
export const VlAvatar = adaptToVue(RawVlAvatar)
export const VlKbd = adaptToVue(RawVlKbd)
export const VlShape = adaptToVue(RawVlShape)
export const VlMotionOverlay = adaptToVue(RawVlMotionOverlay)
export const VlElasticPress = adaptToVue(RawVlElasticPress)
export const VlFocusable = adaptToVue(RawVlFocusable)

export type {
  VlButtonVariant,
  VlButtonSize,
  VlButtonShape,
  VlButtonProps,
  VlHitPadding,
  VlIconButtonProps,
  VlBadgeProps,
  VlTagProps,
  VlDividerProps,
  VlAvatarProps,
  VlKbdProps,
  VlShapeProps,
  VlElasticPressProps,
  VlFocusableProps,
  VlMotionOverlayProps,
}

// ─── Forms & Pickers ─────────────────────────────────────────────────
import {
  VlInput as RawVlInput,
  VlTextarea as RawVlTextarea,
  VlSelect as RawVlSelect,
  VlSwitch as RawVlSwitch,
  VlCheckbox as RawVlCheckbox,
  VlRadioGroup as RawVlRadioGroup,
  VlSlider as RawVlSlider,
  VlStepper as RawVlStepper,
  VlSegmentedControl as RawVlSegmentedControl,
  VlPalettePicker as RawVlPalettePicker,
  VlCalendar as RawVlCalendar,
  VlDatePicker as RawVlDatePicker,
  VlTimePicker as RawVlTimePicker,
  VlDateTimePicker as RawVlDateTimePicker,
  VlTagInput as RawVlTagInput,
  VlFileDropzone as RawVlFileDropzone,
  type VlInputProps,
  type VlTextareaProps,
  type SelectOption,
  type VlSelectProps,
  type VlSwitchProps,
  type VlCheckboxProps,
  type RadioOption,
  type VlRadioGroupProps,
  type VlSliderProps,
  type VlStepperProps,
  type SegmentOption,
  type VlSegmentedControlProps,
  type VlPalettePickerProps,
  type VlCalendarProps,
  type VlDatePickerProps,
  type VlTimePickerProps,
  type VlDateTimePickerProps,
  type VlTagInputProps,
  type DroppedFileItem,
  type VlFileDropzoneProps,
} from './components/forms'

export const VlInput = adaptToVue(RawVlInput)
export const VlTextarea = adaptToVue(RawVlTextarea)
export const VlSelect = adaptToVue(RawVlSelect)
export const VlSwitch = adaptToVue(RawVlSwitch)
export const VlCheckbox = adaptToVue(RawVlCheckbox)
export const VlRadioGroup = adaptToVue(RawVlRadioGroup)
export const VlSlider = adaptToVue(RawVlSlider)
export const VlStepper = adaptToVue(RawVlStepper)
export const VlSegmentedControl = adaptToVue(RawVlSegmentedControl)
export const VlPalettePicker = adaptToVue(RawVlPalettePicker)
export const VlCalendar = adaptToVue(RawVlCalendar)
export const VlDatePicker = adaptToVue(RawVlDatePicker)
export const VlTimePicker = adaptToVue(RawVlTimePicker)
export const VlDateTimePicker = adaptToVue(RawVlDateTimePicker)
export const VlTagInput = adaptToVue(RawVlTagInput)
export const VlFileDropzone = adaptToVue(RawVlFileDropzone)

export type {
  VlInputProps,
  VlTextareaProps,
  SelectOption,
  VlSelectProps,
  VlSwitchProps,
  VlCheckboxProps,
  RadioOption,
  VlRadioGroupProps,
  VlSliderProps,
  VlStepperProps,
  SegmentOption,
  VlSegmentedControlProps,
  VlPalettePickerProps,
  VlCalendarProps,
  VlDatePickerProps,
  VlTimePickerProps,
  VlDateTimePickerProps,
  VlTagInputProps,
  DroppedFileItem,
  VlFileDropzoneProps,
}

// ─── Navigation ──────────────────────────────────────────────────────
import {
  VlTitleBar as RawVlTitleBar,
  VlWindowControls as RawVlWindowControls,
  VlActivityBar as RawVlActivityBar,
  VlSideNav as RawVlSideNav,
  VlNavRail as RawVlNavRail,
  VlBottomDock as RawVlBottomDock,
  VlTabBar as RawVlTabBar,
  VlTabs as RawVlTabs,
  VlBreadcrumb as RawVlBreadcrumb,
  VlPagination as RawVlPagination,
  VlStatusBar as RawVlStatusBar,
  VlSteps as RawVlSteps,
  VlBackTop as RawVlBackTop,
  VlBlurredEdgeScrim as RawVlBlurredEdgeScrim,
  VlCollapsibleMobileBar as RawVlCollapsibleMobileBar,
  VlTitleToggleButton as RawVlTitleToggleButton,
  type VlTitleBarProps,
  type VlWindowControlsProps,
  type ActivityBarItem,
  type ActivityBarGroup,
  type ActivityBarGroupAlign,
  type VlActivityBarProps,
  type SideNavGroup,
  type SideNavItem,
  type VlSideNavProps,
  type NavRailItem,
  type VlNavRailProps,
  type BottomDockItem,
  type VlBottomDockProps,
  type TabBarItem,
  type VlTabBarProps,
  type TabOption,
  type VlTabsProps,
  type BreadcrumbItem,
  type VlPaginationProps,
  type VlStatusBarProps,
  type StepItem,
  type VlStepsProps,
  type VlBackTopProps,
} from './components/navigation'

export const VlTitleBar = adaptToVue(RawVlTitleBar)
export const VlWindowControls = adaptToVue(RawVlWindowControls)
export const VlActivityBar = adaptToVue(RawVlActivityBar)
export const VlSideNav = adaptToVue(RawVlSideNav)
export const VlNavRail = adaptToVue(RawVlNavRail)
export const VlBottomDock = adaptToVue(RawVlBottomDock)
export const VlTabBar = adaptToVue(RawVlTabBar)
export const VlTabs = adaptToVue(RawVlTabs)
export const VlBreadcrumb = adaptToVue(RawVlBreadcrumb)
export const VlPagination = adaptToVue(RawVlPagination)
export const VlStatusBar = adaptToVue(RawVlStatusBar)
export const VlSteps = adaptToVue(RawVlSteps)
export const VlBackTop = adaptToVue(RawVlBackTop)
export const VlBlurredEdgeScrim = adaptToVue(RawVlBlurredEdgeScrim)
export const VlCollapsibleMobileBar = adaptToVue(RawVlCollapsibleMobileBar)
export const VlTitleToggleButton = adaptToVue(RawVlTitleToggleButton)

export type {
  VlTitleBarProps,
  VlWindowControlsProps,
  ActivityBarItem,
  ActivityBarGroup,
  ActivityBarGroupAlign,
  VlActivityBarProps,
  SideNavGroup,
  SideNavItem,
  VlSideNavProps,
  NavRailItem,
  VlNavRailProps,
  BottomDockItem,
  VlBottomDockProps,
  TabBarItem,
  VlTabBarProps,
  TabOption,
  VlTabsProps,
  BreadcrumbItem,
  VlPaginationProps,
  VlStatusBarProps,
  StepItem,
  VlStepsProps,
  VlBackTopProps,
}

// ─── Layout, Transitions, Masonry & Flat Blocks ──────────────────────
import {
  VlScrollArea as RawVlScrollArea,
  VlSplitPane as RawVlSplitPane,
  VlPushDrawer as RawVlPushDrawer,
  VlPanel as RawVlPanel,
  VlCard as RawVlCard,
  VlAccordion as RawVlAccordion,
  VlPullRefresh as RawVlPullRefresh,
  VlWorkbenchShell as RawVlWorkbenchShell,
  VlSnapPager as RawVlSnapPager,
  VlCollapse as RawVlCollapse,
  VlTransitionSwitcher as RawVlTransitionSwitcher,
  VlFlipListScope as RawVlFlipListScope,
  VL_FLIP_SCOPE_KEY,
  VlFlipListTile as RawVlFlipListTile,
  VlGestureIgnoreZone as RawVlGestureIgnoreZone,
  VlHeaderDragIgnoreZone as RawVlHeaderDragIgnoreZone,
  VlMasonryGrid as RawVlMasonryGrid,
  VL_MASONRY_KEY,
  VlMasonryItem as RawVlMasonryItem,
  VlDashboardCardFrame as RawVlDashboardCardFrame,
  VlEmptyCardPlaceholder as RawVlEmptyCardPlaceholder,
  VlDashboardEditBar as RawVlDashboardEditBar,
  VlEditableDashboardTile as RawVlEditableDashboardTile,
  VlPanelHeader as RawVlPanelHeader,
  VlSectionHeader as RawVlSectionHeader,
  VlSubHeader as RawVlSubHeader,
  VlSectionDivider as RawVlSectionDivider,
  VlWorkspaceHeader as RawVlWorkspaceHeader,
  VlGroupSectionBar as RawVlGroupSectionBar,
  VlContextBar as RawVlContextBar,
  VlFieldLabel as RawVlFieldLabel,
  VlPillBadge as RawVlPillBadge,
  VlSeverityDots as RawVlSeverityDots,
  VlTimelineDateRow as RawVlTimelineDateRow,
  VlTimelineEntryRow as RawVlTimelineEntryRow,
  VlFolderRow as RawVlFolderRow,
  VlFolderSection as RawVlFolderSection,
  VlTreeFileRow as RawVlTreeFileRow,
  type VlScrollAreaHandle,
  type VlScrollAreaProps,
  type VlSplitPaneProps,
  type VlPushDrawerProps,
  type VlWorkbenchShellProps,
  type VlAccordionProps,
  type VlTransitionVariant,
  type VlFlipScopeContext,
  type VlMasonryItemEntry,
  type VlMasonryGridContext,
} from './components/layout'

export const VlScrollArea = adaptToVue(RawVlScrollArea)
export const VlSplitPane = adaptToVue(RawVlSplitPane)
export const VlPushDrawer = adaptToVue(RawVlPushDrawer)
export const VlPanel = adaptToVue(RawVlPanel)
export const VlCard = adaptToVue(RawVlCard)
export const VlAccordion = adaptToVue(RawVlAccordion)
export const VlPullRefresh = adaptToVue(RawVlPullRefresh)
export const VlWorkbenchShell = adaptToVue(RawVlWorkbenchShell)
export const VlSnapPager = adaptToVue(RawVlSnapPager)
export const VlCollapse = adaptToVue(RawVlCollapse)
export const VlTransitionSwitcher = adaptToVue(RawVlTransitionSwitcher)
export const VlFlipListScope = adaptToVue(RawVlFlipListScope)
export const VlFlipListTile = adaptToVue(RawVlFlipListTile)
export const VlGestureIgnoreZone = adaptToVue(RawVlGestureIgnoreZone)
export const VlHeaderDragIgnoreZone = adaptToVue(RawVlHeaderDragIgnoreZone)
export const VlMasonryGrid = adaptToVue(RawVlMasonryGrid)
export const VlMasonryItem = adaptToVue(RawVlMasonryItem)
export const VlDashboardCardFrame = adaptToVue(RawVlDashboardCardFrame)
export const VlEmptyCardPlaceholder = adaptToVue(RawVlEmptyCardPlaceholder)
export const VlDashboardEditBar = adaptToVue(RawVlDashboardEditBar)
export const VlEditableDashboardTile = adaptToVue(RawVlEditableDashboardTile)
export const VlPanelHeader = adaptToVue(RawVlPanelHeader)
export const VlSectionHeader = adaptToVue(RawVlSectionHeader)
export const VlSubHeader = adaptToVue(RawVlSubHeader)
export const VlSectionDivider = adaptToVue(RawVlSectionDivider)
export const VlWorkspaceHeader = adaptToVue(RawVlWorkspaceHeader)
export const VlGroupSectionBar = adaptToVue(RawVlGroupSectionBar)
export const VlContextBar = adaptToVue(RawVlContextBar)
export const VlFieldLabel = adaptToVue(RawVlFieldLabel)
export const VlPillBadge = adaptToVue(RawVlPillBadge)
export const VlSeverityDots = adaptToVue(RawVlSeverityDots)
export const VlTimelineDateRow = adaptToVue(RawVlTimelineDateRow)
export const VlTimelineEntryRow = adaptToVue(RawVlTimelineEntryRow)
export const VlFolderRow = adaptToVue(RawVlFolderRow)
export const VlFolderSection = adaptToVue(RawVlFolderSection)
export const VlTreeFileRow = adaptToVue(RawVlTreeFileRow)

export { VL_FLIP_SCOPE_KEY, VL_MASONRY_KEY }
export type {
  VlScrollAreaHandle,
  VlScrollAreaProps,
  VlSplitPaneProps,
  VlPushDrawerProps,
  VlWorkbenchShellProps,
  VlAccordionProps,
  VlTransitionVariant,
  VlFlipScopeContext,
  VlMasonryItemEntry,
  VlMasonryGridContext,
}

// ─── Overlays & Feedback ─────────────────────────────────────────────
export {
  VL_DOCK_METRICS,
  vlConcentricFloatingTopRadius,
  type VlDockStyle,
} from './components/overlays/vlDockSheetMetrics'

import {
  VlDockSheet as RawVlDockSheet,
  VlSheet as RawVlSheet,
  VlDialog as RawVlDialog,
  VlToast as RawVlToast,
  VlTooltip as RawVlTooltip,
  VlDropdown as RawVlDropdown,
  VlPopover as RawVlPopover,
  VlPopconfirm as RawVlPopconfirm,
  VlContextMenu as RawVlContextMenu,
  VlCommandPalette as RawVlCommandPalette,
  VlPushPage as RawVlPushPage,
  VlPushPageDelayedContent as RawVlPushPageDelayedContent,
  type DockSheetDetent,
  type DockSheetMorphState,
  type VlDockSheetProps,
  type VlSheetProps,
  type VlDialogProps,
  type DropdownItem,
  type CommandPaletteItem,
  type VlCommandPaletteProps,
  type VlSourceRect,
  type VlPushPageProps,
} from './components/overlays'

export const VlDockSheet = adaptToVue(RawVlDockSheet)
export const VlSheet = adaptToVue(RawVlSheet)
export const VlDialog = adaptToVue(RawVlDialog)
export const VlToast = adaptToVue(RawVlToast)
export const VlTooltip = adaptToVue(RawVlTooltip)
export const VlDropdown = adaptToVue(RawVlDropdown)
export const VlPopover = adaptToVue(RawVlPopover)
export const VlPopconfirm = adaptToVue(RawVlPopconfirm)
export const VlContextMenu = adaptToVue(RawVlContextMenu)
export const VlCommandPalette = adaptToVue(RawVlCommandPalette)
export const VlPushPage = adaptToVue(RawVlPushPage)
export const VlPushPageDelayedContent = adaptToVue(RawVlPushPageDelayedContent)

export type {
  DockSheetDetent,
  DockSheetMorphState,
  VlDockSheetProps,
  VlSheetProps,
  VlDialogProps,
  DropdownItem,
  CommandPaletteItem,
  VlCommandPaletteProps,
  VlSourceRect,
  VlPushPageProps,
}

// ─── Data Display ────────────────────────────────────────────────────
import {
  VlProgress as RawVlProgress,
  VlAlert as RawVlAlert,
  VlEmptyState as RawVlEmptyState,
  VlSkeleton as RawVlSkeleton,
  VlTable as RawVlTable,
  VlStatTile as RawVlStatTile,
  VlColorSwatch as RawVlColorSwatch,
  VlLineChart as RawVlLineChart,
  VlTimeline as RawVlTimeline,
  VlAnimatedRowRemoval as RawVlAnimatedRowRemoval,
  VlDayTimelineGroup as RawVlDayTimelineGroup,
  VlMetricGrid as RawVlMetricGrid,
  VlStripeMetricTile as RawVlStripeMetricTile,
  VlCalloutBanner as RawVlCalloutBanner,
  type TableColumn,
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
  type TimelineItem,
  type TimelineGroup,
  type VlDayTimelineEntry,
} from './components/data'

export const VlProgress = adaptToVue(RawVlProgress)
export const VlAlert = adaptToVue(RawVlAlert)
export const VlEmptyState = adaptToVue(RawVlEmptyState)
export const VlSkeleton = adaptToVue(RawVlSkeleton)
export const VlTable = adaptToVue(RawVlTable)
export const VlStatTile = adaptToVue(RawVlStatTile)
export const VlColorSwatch = adaptToVue(RawVlColorSwatch)
export const VlLineChart = adaptToVue(RawVlLineChart)
export const VlTimeline = adaptToVue(RawVlTimeline)
export const VlAnimatedRowRemoval = adaptToVue(RawVlAnimatedRowRemoval)
export const VlDayTimelineGroup = adaptToVue(RawVlDayTimelineGroup)
export const VlMetricGrid = adaptToVue(RawVlMetricGrid)
export const VlStripeMetricTile = adaptToVue(RawVlStripeMetricTile)
export const VlCalloutBanner = adaptToVue(RawVlCalloutBanner)

export type {
  TableColumn,
  ChartPoint,
  ChartMarkerPoint,
  ChartSeriesInput,
  ChartReferenceLine,
  TimelineItem,
  TimelineGroup,
  VlDayTimelineEntry,
}

// ─── Modular Charts & Quadrant Canvas ────────────────────────────────
import {
  VlChartCompactHeader as RawVlChartCompactHeader,
  VlChartToolbarBar as RawVlChartToolbarBar,
  VlChartInteractiveStage as RawVlChartInteractiveStage,
  VlChartOverviewScrubber as RawVlChartOverviewScrubber,
  VlChartHoverCrosshair as RawVlChartHoverCrosshair,
  VlChartTooltipShell as RawVlChartTooltipShell,
  VlChartTooltipDot as RawVlChartTooltipDot,
  VlQuadrantCanvas as RawVlQuadrantCanvas,
  type VlChartHoverDot,
  type VlQuadrantCanvasProps,
} from './components/charts'

export const VlChartCompactHeader = adaptToVue(RawVlChartCompactHeader)
export const VlChartToolbarBar = adaptToVue(RawVlChartToolbarBar)
export const VlChartInteractiveStage = adaptToVue(RawVlChartInteractiveStage)
export const VlChartOverviewScrubber = adaptToVue(RawVlChartOverviewScrubber)
export const VlChartHoverCrosshair = adaptToVue(RawVlChartHoverCrosshair)
export const VlChartTooltipShell = adaptToVue(RawVlChartTooltipShell)
export const VlChartTooltipDot = adaptToVue(RawVlChartTooltipDot)
export const VlQuadrantCanvas = adaptToVue(RawVlQuadrantCanvas)

export type { VlChartHoverDot, VlQuadrantCanvasProps }

export {
  vlBuildTimeAxisTicks,
  vlDecimateVisibleIndices,
  vlNiceCeil,
  vlArrayMax,
  vlFormatChartValue,
  type VlTimeTick,
} from './components/charts/vlChartMath'

export {
  VL_CHART_FONT_FAMILY,
  createVlChartStageMetrics,
  vlSetupHiDpiCanvas,
  vlResolveCssVar,
  vlDrawChartText,
  vlDrawDashedLine,
  vlDrawDashedPath,
  vlBuildChartLinePoints,
  vlStrokeChartLine,
  vlDrawChartTimeAxisTicks,
  vlDrawChartNowLine,
  vlDrawChartNowPill,
  vlChartXToTimeH,
  vlComputeWheelZoomRange,
  type VlChartStageMetrics,
} from './components/charts/vlChartCanvasUtils'

export {
  ZERO_QUADRANT_METRICS,
  clampQuadrantPoint,
  quadrantDistance,
  classifyVlQuadrantZone,
  resampleQuadrantStroke,
  computeVlQuadrantMetrics,
  vlQuadrantColor,
  type VlQuadrantPoint,
  type VlQuadrantStroke,
  type VlQuadrantZone,
  type VlQuadrantMetrics,
  type VlQuadrantTrajectoryNode,
  type VlQuadrantLabels,
  type VlQuadrantPalette,
} from './components/charts/vlQuadrantMath'

// ─── Vue 3 Adapter & Composables ─────────────────────────────────────
export {
  adaptToVue,
  signalToVueWritableRef,
  signalToVueReadonlyRef,
  useFocusMemory,
  useThemeMode,
  configureThemeMode,
  createThemeInitScript,
  runRipple,
  provideMotionOverlay,
  useMotionOverlay,
  provideDockStyle,
  useDockStyle,
  useElasticPress,
  useExpandableHeader,
  useSplitResize,
  usePushDrawerGesture,
  easeNonlinear,
  useNavScrubGesture,
  useViewportTier,
  useViewportTier as useViewportTierState,
  useToast,
  showToast,
  dismissToast,
  useBackNavigation,
  useBackHandler,
  registerBackHandler,
  dispatchBack,
  clearBackHandlers,
  useWidthTransition,
  useLocale,
  initLocale,
  configureLocale,
  detectBrowserLocale,
  normalizeValanceLocale,
  getActiveLocale,
  getVlMessages,
  getLocalizedShapeLabel,
  getLocalizedIconGroupLabel,
  getLocalizedPaletteName,
  getLocalizedPaletteSubtitle,
  createLocaleInitScript,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type ThemeModeOptions,
  type VueMotionOverlayContext as VlMotionOverlayContext,
  type VlElasticMotion,
  type UseElasticPressOptions,
  type ExpandableHeaderController,
  type SplitResizeOptions,
  type PushDrawerGestureOptions,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
  type ViewportTier,
  type ViewportTierOptions,
  type ToastTone,
  type ToastMessage,
  type ToastActionOptions,
  type BackHandlerEntry,
  type WidthTransitionOptions,
  type ValanceLocale,
  type LocalePreference,
  type LocaleConfigOptions,
  type LocaleSelectOption,
  type VlLocaleMessages,
} from './adapters/vue'

// ─── Vue Plugin Registration & Volar GlobalComponents ────────────────
const components = {
  VlIcon,
  VlButton,
  VlIconButton,
  VlBadge,
  VlTag,
  VlDivider,
  VlAvatar,
  VlKbd,
  VlShape,
  VlMotionOverlay,
  VlElasticPress,
  VlFocusable,
  VlInput,
  VlTextarea,
  VlSelect,
  VlSwitch,
  VlCheckbox,
  VlRadioGroup,
  VlSlider,
  VlStepper,
  VlSegmentedControl,
  VlPalettePicker,
  VlCalendar,
  VlDatePicker,
  VlTimePicker,
  VlDateTimePicker,
  VlTagInput,
  VlFileDropzone,
  VlTitleBar,
  VlActivityBar,
  VlSideNav,
  VlNavRail,
  VlBottomDock,
  VlTabBar,
  VlTabs,
  VlBreadcrumb,
  VlPagination,
  VlStatusBar,
  VlSteps,
  VlBackTop,
  VlWindowControls,
  VlCollapsibleMobileBar,
  VlBlurredEdgeScrim,
  VlTitleToggleButton,
  VlScrollArea,
  VlSplitPane,
  VlPushDrawer,
  VlPanel,
  VlCard,
  VlAccordion,
  VlPullRefresh,
  VlWorkbenchShell,
  VlSnapPager,
  VlCollapse,
  VlTransitionSwitcher,
  VlFlipListScope,
  VlFlipListTile,
  VlGestureIgnoreZone,
  VlHeaderDragIgnoreZone,
  VlMasonryGrid,
  VlMasonryItem,
  VlDashboardCardFrame,
  VlEmptyCardPlaceholder,
  VlDashboardEditBar,
  VlEditableDashboardTile,
  VlPanelHeader,
  VlSectionHeader,
  VlSubHeader,
  VlSectionDivider,
  VlWorkspaceHeader,
  VlGroupSectionBar,
  VlContextBar,
  VlFieldLabel,
  VlPillBadge,
  VlSeverityDots,
  VlTimelineDateRow,
  VlTimelineEntryRow,
  VlFolderRow,
  VlFolderSection,
  VlTreeFileRow,
  VlDockSheet,
  VlSheet,
  VlDialog,
  VlToast,
  VlTooltip,
  VlDropdown,
  VlPopover,
  VlPopconfirm,
  VlContextMenu,
  VlCommandPalette,
  VlPushPage,
  VlPushPageDelayedContent,
  VlProgress,
  VlAlert,
  VlEmptyState,
  VlSkeleton,
  VlTable,
  VlStatTile,
  VlColorSwatch,
  VlLineChart,
  VlTimeline,
  VlAnimatedRowRemoval,
  VlDayTimelineGroup,
  VlMetricGrid,
  VlStripeMetricTile,
  VlCalloutBanner,
  VlChartCompactHeader,
  VlChartToolbarBar,
  VlChartInteractiveStage,
  VlChartOverviewScrubber,
  VlChartHoverCrosshair,
  VlChartTooltipShell,
  VlChartTooltipDot,
  VlQuadrantCanvas,
}

export const ValanceUI: Plugin = {
  install(app: App) {
    for (const [name, comp] of Object.entries(components)) {
      app.component(name, comp as any)
    }
  },
}

declare module 'vue' {
  export interface GlobalComponents {
    VlIcon: typeof VlIcon
    VlButton: typeof VlButton
    VlIconButton: typeof VlIconButton
    VlBadge: typeof VlBadge
    VlTag: typeof VlTag
    VlDivider: typeof VlDivider
    VlAvatar: typeof VlAvatar
    VlKbd: typeof VlKbd
    VlShape: typeof VlShape
    VlMotionOverlay: typeof VlMotionOverlay
    VlElasticPress: typeof VlElasticPress
    VlFocusable: typeof VlFocusable
    VlInput: typeof VlInput
    VlTextarea: typeof VlTextarea
    VlSelect: typeof VlSelect
    VlSwitch: typeof VlSwitch
    VlCheckbox: typeof VlCheckbox
    VlRadioGroup: typeof VlRadioGroup
    VlSlider: typeof VlSlider
    VlStepper: typeof VlStepper
    VlSegmentedControl: typeof VlSegmentedControl
    VlPalettePicker: typeof VlPalettePicker
    VlCalendar: typeof VlCalendar
    VlDatePicker: typeof VlDatePicker
    VlTimePicker: typeof VlTimePicker
    VlDateTimePicker: typeof VlDateTimePicker
    VlTagInput: typeof VlTagInput
    VlFileDropzone: typeof VlFileDropzone
    VlTitleBar: typeof VlTitleBar
    VlActivityBar: typeof VlActivityBar
    VlSideNav: typeof VlSideNav
    VlNavRail: typeof VlNavRail
    VlBottomDock: typeof VlBottomDock
    VlTabBar: typeof VlTabBar
    VlTabs: typeof VlTabs
    VlBreadcrumb: typeof VlBreadcrumb
    VlPagination: typeof VlPagination
    VlStatusBar: typeof VlStatusBar
    VlSteps: typeof VlSteps
    VlBackTop: typeof VlBackTop
    VlWindowControls: typeof VlWindowControls
    VlCollapsibleMobileBar: typeof VlCollapsibleMobileBar
    VlBlurredEdgeScrim: typeof VlBlurredEdgeScrim
    VlTitleToggleButton: typeof VlTitleToggleButton
    VlScrollArea: typeof VlScrollArea
    VlSplitPane: typeof VlSplitPane
    VlPushDrawer: typeof VlPushDrawer
    VlPanel: typeof VlPanel
    VlCard: typeof VlCard
    VlAccordion: typeof VlAccordion
    VlPullRefresh: typeof VlPullRefresh
    VlWorkbenchShell: typeof VlWorkbenchShell
    VlSnapPager: typeof VlSnapPager
    VlCollapse: typeof VlCollapse
    VlTransitionSwitcher: typeof VlTransitionSwitcher
    VlFlipListScope: typeof VlFlipListScope
    VlFlipListTile: typeof VlFlipListTile
    VlGestureIgnoreZone: typeof VlGestureIgnoreZone
    VlHeaderDragIgnoreZone: typeof VlHeaderDragIgnoreZone
    VlMasonryGrid: typeof VlMasonryGrid
    VlMasonryItem: typeof VlMasonryItem
    VlDashboardCardFrame: typeof VlDashboardCardFrame
    VlEmptyCardPlaceholder: typeof VlEmptyCardPlaceholder
    VlDashboardEditBar: typeof VlDashboardEditBar
    VlEditableDashboardTile: typeof VlEditableDashboardTile
    VlPanelHeader: typeof VlPanelHeader
    VlSectionHeader: typeof VlSectionHeader
    VlSubHeader: typeof VlSubHeader
    VlSectionDivider: typeof VlSectionDivider
    VlWorkspaceHeader: typeof VlWorkspaceHeader
    VlGroupSectionBar: typeof VlGroupSectionBar
    VlContextBar: typeof VlContextBar
    VlFieldLabel: typeof VlFieldLabel
    VlPillBadge: typeof VlPillBadge
    VlSeverityDots: typeof VlSeverityDots
    VlTimelineDateRow: typeof VlTimelineDateRow
    VlTimelineEntryRow: typeof VlTimelineEntryRow
    VlFolderRow: typeof VlFolderRow
    VlFolderSection: typeof VlFolderSection
    VlTreeFileRow: typeof VlTreeFileRow
    VlDockSheet: typeof VlDockSheet
    VlSheet: typeof VlSheet
    VlDialog: typeof VlDialog
    VlToast: typeof VlToast
    VlTooltip: typeof VlTooltip
    VlDropdown: typeof VlDropdown
    VlPopover: typeof VlPopover
    VlPopconfirm: typeof VlPopconfirm
    VlContextMenu: typeof VlContextMenu
    VlCommandPalette: typeof VlCommandPalette
    VlPushPage: typeof VlPushPage
    VlPushPageDelayedContent: typeof VlPushPageDelayedContent
    VlProgress: typeof VlProgress
    VlAlert: typeof VlAlert
    VlEmptyState: typeof VlEmptyState
    VlSkeleton: typeof VlSkeleton
    VlTable: typeof VlTable
    VlStatTile: typeof VlStatTile
    VlColorSwatch: typeof VlColorSwatch
    VlLineChart: typeof VlLineChart
    VlTimeline: typeof VlTimeline
    VlAnimatedRowRemoval: typeof VlAnimatedRowRemoval
    VlDayTimelineGroup: typeof VlDayTimelineGroup
    VlMetricGrid: typeof VlMetricGrid
    VlStripeMetricTile: typeof VlStripeMetricTile
    VlCalloutBanner: typeof VlCalloutBanner
    VlChartCompactHeader: typeof VlChartCompactHeader
    VlChartToolbarBar: typeof VlChartToolbarBar
    VlChartInteractiveStage: typeof VlChartInteractiveStage
    VlChartOverviewScrubber: typeof VlChartOverviewScrubber
    VlChartHoverCrosshair: typeof VlChartHoverCrosshair
    VlChartTooltipShell: typeof VlChartTooltipShell
    VlChartTooltipDot: typeof VlChartTooltipDot
    VlQuadrantCanvas: typeof VlQuadrantCanvas
  }
}

export default ValanceUI
