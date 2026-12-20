/**
 * @mizauka/valance-ui/react — Native React 18/19 Subpath Entry
 * Compiles the single canonical Valance UI component specifications into native React
 * `forwardRef` components via `adaptToReact`, and exports all React hooks & providers.
 */

import './styles/style.css'
import { installTouchFeedback } from './styles/touchFeedback'
import { adaptToReact } from './adapters/react'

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

export const VlIcon = adaptToReact(RawVlIcon)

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

export const VlButton = adaptToReact(RawVlButton)
export const VlIconButton = adaptToReact(RawVlIconButton)
export const VlBadge = adaptToReact(RawVlBadge)
export const VlTag = adaptToReact(RawVlTag)
export const VlDivider = adaptToReact(RawVlDivider)
export const VlAvatar = adaptToReact(RawVlAvatar)
export const VlKbd = adaptToReact(RawVlKbd)
export const VlShape = adaptToReact(RawVlShape)
export const VlMotionOverlay = adaptToReact(RawVlMotionOverlay)
export const VlElasticPress = adaptToReact(RawVlElasticPress)
export const VlFocusable = adaptToReact(RawVlFocusable)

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

export const VlInput = adaptToReact(RawVlInput)
export const VlTextarea = adaptToReact(RawVlTextarea)
export const VlSelect = adaptToReact(RawVlSelect)
export const VlSwitch = adaptToReact(RawVlSwitch)
export const VlCheckbox = adaptToReact(RawVlCheckbox)
export const VlRadioGroup = adaptToReact(RawVlRadioGroup)
export const VlSlider = adaptToReact(RawVlSlider)
export const VlStepper = adaptToReact(RawVlStepper)
export const VlSegmentedControl = adaptToReact(RawVlSegmentedControl)
export const VlPalettePicker = adaptToReact(RawVlPalettePicker)
export const VlCalendar = adaptToReact(RawVlCalendar)
export const VlDatePicker = adaptToReact(RawVlDatePicker)
export const VlTimePicker = adaptToReact(RawVlTimePicker)
export const VlDateTimePicker = adaptToReact(RawVlDateTimePicker)
export const VlTagInput = adaptToReact(RawVlTagInput)
export const VlFileDropzone = adaptToReact(RawVlFileDropzone)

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

export const VlTitleBar = adaptToReact(RawVlTitleBar)
export const VlWindowControls = adaptToReact(RawVlWindowControls)
export const VlActivityBar = adaptToReact(RawVlActivityBar)
export const VlSideNav = adaptToReact(RawVlSideNav)
export const VlNavRail = adaptToReact(RawVlNavRail)
export const VlBottomDock = adaptToReact(RawVlBottomDock)
export const VlTabBar = adaptToReact(RawVlTabBar)
export const VlTabs = adaptToReact(RawVlTabs)
export const VlBreadcrumb = adaptToReact(RawVlBreadcrumb)
export const VlPagination = adaptToReact(RawVlPagination)
export const VlStatusBar = adaptToReact(RawVlStatusBar)
export const VlSteps = adaptToReact(RawVlSteps)
export const VlBackTop = adaptToReact(RawVlBackTop)
export const VlBlurredEdgeScrim = adaptToReact(RawVlBlurredEdgeScrim)
export const VlCollapsibleMobileBar = adaptToReact(RawVlCollapsibleMobileBar)
export const VlTitleToggleButton = adaptToReact(RawVlTitleToggleButton)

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
  type VlCardProps,
  type VlPanelProps,
  type VlPullRefreshProps,
  type VlSnapPagerProps,
  type VlTransitionVariant,
  type VlFlipScopeContext,
  type VlMasonryItemEntry,
  type VlMasonryGridContext,
} from './components/layout'

export const VlScrollArea = adaptToReact(RawVlScrollArea)
export const VlSplitPane = adaptToReact(RawVlSplitPane)
export const VlPushDrawer = adaptToReact(RawVlPushDrawer)
export const VlPanel = adaptToReact(RawVlPanel)
export const VlCard = adaptToReact(RawVlCard)
export const VlAccordion = adaptToReact(RawVlAccordion)
export const VlPullRefresh = adaptToReact(RawVlPullRefresh)
export const VlWorkbenchShell = adaptToReact(RawVlWorkbenchShell)
export const VlSnapPager = adaptToReact(RawVlSnapPager)
export const VlCollapse = adaptToReact(RawVlCollapse)
export const VlTransitionSwitcher = adaptToReact(RawVlTransitionSwitcher)
export const VlFlipListScope = adaptToReact(RawVlFlipListScope)
export const VlFlipListTile = adaptToReact(RawVlFlipListTile)
export const VlGestureIgnoreZone = adaptToReact(RawVlGestureIgnoreZone)
export const VlHeaderDragIgnoreZone = adaptToReact(RawVlHeaderDragIgnoreZone)
export const VlMasonryGrid = adaptToReact(RawVlMasonryGrid)
export const VlMasonryItem = adaptToReact(RawVlMasonryItem)
export const VlDashboardCardFrame = adaptToReact(RawVlDashboardCardFrame)
export const VlEmptyCardPlaceholder = adaptToReact(RawVlEmptyCardPlaceholder)
export const VlDashboardEditBar = adaptToReact(RawVlDashboardEditBar)
export const VlEditableDashboardTile = adaptToReact(RawVlEditableDashboardTile)
export const VlPanelHeader = adaptToReact(RawVlPanelHeader)
export const VlSectionHeader = adaptToReact(RawVlSectionHeader)
export const VlSubHeader = adaptToReact(RawVlSubHeader)
export const VlSectionDivider = adaptToReact(RawVlSectionDivider)
export const VlWorkspaceHeader = adaptToReact(RawVlWorkspaceHeader)
export const VlGroupSectionBar = adaptToReact(RawVlGroupSectionBar)
export const VlContextBar = adaptToReact(RawVlContextBar)
export const VlFieldLabel = adaptToReact(RawVlFieldLabel)
export const VlPillBadge = adaptToReact(RawVlPillBadge)
export const VlSeverityDots = adaptToReact(RawVlSeverityDots)
export const VlTimelineDateRow = adaptToReact(RawVlTimelineDateRow)
export const VlTimelineEntryRow = adaptToReact(RawVlTimelineEntryRow)
export const VlFolderRow = adaptToReact(RawVlFolderRow)
export const VlFolderSection = adaptToReact(RawVlFolderSection)
export const VlTreeFileRow = adaptToReact(RawVlTreeFileRow)

export { VL_FLIP_SCOPE_KEY, VL_MASONRY_KEY }
export type {
  VlScrollAreaHandle,
  VlScrollAreaProps,
  VlSplitPaneProps,
  VlPushDrawerProps,
  VlWorkbenchShellProps,
  VlAccordionProps,
  VlCardProps,
  VlPanelProps,
  VlPullRefreshProps,
  VlSnapPagerProps,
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

export const VlDockSheet = adaptToReact(RawVlDockSheet)
export const VlSheet = adaptToReact(RawVlSheet)
export const VlDialog = adaptToReact(RawVlDialog)
export const VlToast = adaptToReact(RawVlToast)
export const VlTooltip = adaptToReact(RawVlTooltip)
export const VlDropdown = adaptToReact(RawVlDropdown)
export const VlPopover = adaptToReact(RawVlPopover)
export const VlPopconfirm = adaptToReact(RawVlPopconfirm)
export const VlContextMenu = adaptToReact(RawVlContextMenu)
export const VlCommandPalette = adaptToReact(RawVlCommandPalette)
export const VlPushPage = adaptToReact(RawVlPushPage)
export const VlPushPageDelayedContent = adaptToReact(RawVlPushPageDelayedContent)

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
  type VlLineChartProps,
  type TableColumn,
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
  type TimelineItem,
  type TimelineGroup,
  type VlDayTimelineEntry,
} from './components/data'

export const VlProgress = adaptToReact(RawVlProgress)
export const VlAlert = adaptToReact(RawVlAlert)
export const VlEmptyState = adaptToReact(RawVlEmptyState)
export const VlSkeleton = adaptToReact(RawVlSkeleton)
export const VlTable = adaptToReact(RawVlTable)
export const VlStatTile = adaptToReact(RawVlStatTile)
export const VlColorSwatch = adaptToReact(RawVlColorSwatch)
export const VlLineChart = adaptToReact(RawVlLineChart)
export const VlTimeline = adaptToReact(RawVlTimeline)
export const VlAnimatedRowRemoval = adaptToReact(RawVlAnimatedRowRemoval)
export const VlDayTimelineGroup = adaptToReact(RawVlDayTimelineGroup)
export const VlMetricGrid = adaptToReact(RawVlMetricGrid)
export const VlStripeMetricTile = adaptToReact(RawVlStripeMetricTile)
export const VlCalloutBanner = adaptToReact(RawVlCalloutBanner)

export type {
  VlLineChartProps,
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

export const VlChartCompactHeader = adaptToReact(RawVlChartCompactHeader)
export const VlChartToolbarBar = adaptToReact(RawVlChartToolbarBar)
export const VlChartInteractiveStage = adaptToReact(RawVlChartInteractiveStage)
export const VlChartOverviewScrubber = adaptToReact(RawVlChartOverviewScrubber)
export const VlChartHoverCrosshair = adaptToReact(RawVlChartHoverCrosshair)
export const VlChartTooltipShell = adaptToReact(RawVlChartTooltipShell)
export const VlChartTooltipDot = adaptToReact(RawVlChartTooltipDot)
export const VlQuadrantCanvas = adaptToReact(RawVlQuadrantCanvas)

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

// ─── React 18/19 Adapter, Providers & Hooks ──────────────────────────
export {
  adaptToReact,
  type AdaptedReactProps,
  useVlSignal,
  ValanceProvider,
  MotionOverlayProvider,
  useMotionOverlay,
  VlDockStyleProvider,
  useDockStyle,
  useFocusMemory,
  useThemeMode,
  configureThemeMode,
  createThemeInitScript,
  runRipple,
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
  type ValanceProviderProps,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type ThemeModeOptions,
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
} from './adapters/react'

export type { VlMotionOverlayContext } from './controllers/motionOverlayController'
