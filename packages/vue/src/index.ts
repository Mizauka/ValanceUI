import type { App, Plugin } from 'vue'
import './styles/tokens.css'
import './styles/base.css'

// Zero-delay mobile touch feedback: bypasses the 100-300ms browser :active delay on touchscreens
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let activeTouchEl: HTMLElement | null = null
  let activePointerId: number | null = null
  let startX = 0
  let startY = 0
  let downAt = 0
  let releaseTimer: ReturnType<typeof setTimeout> | null = null

  const clearTouchActive = (immediate = false) => {
    const el = activeTouchEl
    activeTouchEl = null
    activePointerId = null
    if (releaseTimer !== null) {
      clearTimeout(releaseTimer)
      releaseTimer = null
    }
    if (!el) return
    const elapsed = Date.now() - downAt
    if (immediate || elapsed >= 110) {
      el.classList.remove('is-touch-active')
    } else {
      releaseTimer = setTimeout(() => {
        el.classList.remove('is-touch-active')
        releaseTimer = null
      }, 110 - elapsed)
    }
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('button, a, [role="button"]')
      if (!target || target.hasAttribute('disabled')) return
      clearTouchActive(true)
      activeTouchEl = target
      activePointerId = e.pointerId
      startX = e.clientX
      startY = e.clientY
      downAt = Date.now()
      target.classList.add('is-touch-active')
    },
    { passive: true },
  )

  document.addEventListener(
    'pointermove',
    (e) => {
      if (activePointerId === null || e.pointerId !== activePointerId) return
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
        clearTouchActive(true)
      }
    },
    { passive: true },
  )

  document.addEventListener(
    'pointerup',
    (e) => {
      if (activePointerId !== null && e.pointerId === activePointerId) clearTouchActive(false)
    },
    { passive: true },
  )

  document.addEventListener(
    'pointercancel',
    (e) => {
      if (activePointerId !== null && e.pointerId === activePointerId) clearTouchActive(true)
    },
    { passive: true },
  )
}

// ─── Motion & Spring Physics ─────────────────────────────────────────
export {
  VL_MOTION,
  prefersReducedMotion,
  isDesktopViewport,
  scaledDuration,
  VlFocusMemory,
  useFocusMemory,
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

// ─── Icons ───────────────────────────────────────────────────────────
import VlIcon from './components/icons/VlIcon.vue'
import {
  ICON_REGISTRY,
  ICON_CATEGORIES,
  registerIcons,
  getAllIconNames,
  type IconName,
  type BuiltinIconName,
  type IconNode,
  type IconCategory,
} from './components/icons/iconRegistry'

export { VlIcon }
export {
  ICON_REGISTRY,
  ICON_CATEGORIES,
  registerIcons,
  getAllIconNames,
  type IconName,
  type BuiltinIconName,
  type IconNode,
  type IconCategory,
}

// ─── Primitives & Expressive Shapes ──────────────────────────────────
import VlButton from './components/primitives/VlButton.vue'
import VlIconButton, { type VlHitPadding } from './components/primitives/VlIconButton.vue'
import VlBadge from './components/primitives/VlBadge.vue'
import VlTag from './components/primitives/VlTag.vue'
import VlDivider from './components/primitives/VlDivider.vue'
import VlAvatar from './components/primitives/VlAvatar.vue'
import VlKbd from './components/primitives/VlKbd.vue'
import VlShape from './components/primitives/VlShape.vue'
import VlMotionOverlay from './components/primitives/VlMotionOverlay.vue'
import VlElasticPress from './components/primitives/VlElasticPress.vue'
import VlFocusable from './components/primitives/VlFocusable.vue'

export {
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
}
export type { VlHitPadding }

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

// ─── Forms & Pickers ─────────────────────────────────────────────────
import VlInput from './components/forms/VlInput.vue'
import VlTextarea from './components/forms/VlTextarea.vue'
import VlSelect, { type SelectOption } from './components/forms/VlSelect.vue'
import VlSwitch from './components/forms/VlSwitch.vue'
import VlCheckbox from './components/forms/VlCheckbox.vue'
import VlRadioGroup, { type RadioOption } from './components/forms/VlRadioGroup.vue'
import VlSlider from './components/forms/VlSlider.vue'
import VlStepper from './components/forms/VlStepper.vue'
import VlSegmentedControl, { type SegmentOption } from './components/forms/VlSegmentedControl.vue'
import VlPalettePicker from './components/forms/VlPalettePicker.vue'
import VlCalendar from './components/forms/VlCalendar.vue'
import VlDatePicker from './components/forms/VlDatePicker.vue'
import VlTimePicker from './components/forms/VlTimePicker.vue'
import VlDateTimePicker from './components/forms/VlDateTimePicker.vue'
import VlTagInput from './components/forms/VlTagInput.vue'
import VlFileDropzone, { type DroppedFileItem } from './components/forms/VlFileDropzone.vue'

export {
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
}
export type { SelectOption, RadioOption, SegmentOption, DroppedFileItem }

// ─── Color Engine ────────────────────────────────────────────────────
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

// ─── Navigation ──────────────────────────────────────────────────────
import VlTitleBar from './components/navigation/VlTitleBar.vue'
import VlActivityBar, {
  type ActivityBarItem,
  type ActivityBarGroup,
  type ActivityBarGroupAlign,
} from './components/navigation/VlActivityBar.vue'
import VlSideNav, { type SideNavGroup, type SideNavItem } from './components/navigation/VlSideNav.vue'
import VlNavRail, { type NavRailItem } from './components/navigation/VlNavRail.vue'
import VlBottomDock, { type BottomDockItem } from './components/navigation/VlBottomDock.vue'
import VlTabBar, { type TabBarItem } from './components/navigation/VlTabBar.vue'
import VlTabs, { type TabOption } from './components/navigation/VlTabs.vue'
import VlBreadcrumb, { type BreadcrumbItem } from './components/navigation/VlBreadcrumb.vue'
import VlPagination from './components/navigation/VlPagination.vue'
import VlStatusBar from './components/navigation/VlStatusBar.vue'
import VlSteps, { type StepItem } from './components/navigation/VlSteps.vue'
import VlBackTop from './components/navigation/VlBackTop.vue'
import VlWindowControls from './components/navigation/VlWindowControls.vue'
import VlCollapsibleMobileBar from './components/navigation/VlCollapsibleMobileBar.vue'
import VlBlurredEdgeScrim from './components/navigation/VlBlurredEdgeScrim.vue'
import VlTitleToggleButton from './components/navigation/VlTitleToggleButton.vue'

export {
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
}
export type {
  ActivityBarItem,
  ActivityBarGroup,
  ActivityBarGroupAlign,
  SideNavGroup,
  SideNavItem,
  NavRailItem,
  BottomDockItem,
  TabBarItem,
  TabOption,
  BreadcrumbItem,
  StepItem,
}

// ─── Layout, Transitions, Masonry & Flat Blocks ──────────────────────
import VlScrollArea from './components/layout/VlScrollArea.vue'
import VlSplitPane from './components/layout/VlSplitPane.vue'
import VlPushDrawer from './components/layout/VlPushDrawer.vue'
import VlPanel from './components/layout/VlPanel.vue'
import VlCard from './components/layout/VlCard.vue'
import VlAccordion from './components/layout/VlAccordion.vue'
import VlWorkbenchShell from './components/layout/VlWorkbenchShell.vue'
import VlPullRefresh from './components/layout/VlPullRefresh.vue'
import VlSnapPager from './components/layout/VlSnapPager.vue'
import VlCollapse from './components/layout/VlCollapse.vue'
import VlTransitionSwitcher, {
  type VlTransitionVariant,
} from './components/layout/VlTransitionSwitcher.vue'
import VlFlipListScope, {
  VL_FLIP_SCOPE_KEY,
  type VlFlipScopeContext,
} from './components/layout/VlFlipListScope.vue'
import VlFlipListTile from './components/layout/VlFlipListTile.vue'
import VlGestureIgnoreZone from './components/layout/VlGestureIgnoreZone.vue'
import VlHeaderDragIgnoreZone from './components/layout/VlHeaderDragIgnoreZone.vue'
import VlMasonryGrid, {
  VL_MASONRY_KEY,
  type VlMasonryItemEntry,
  type VlMasonryGridContext,
} from './components/layout/VlMasonryGrid.vue'
import VlMasonryItem from './components/layout/VlMasonryItem.vue'
import VlDashboardCardFrame from './components/layout/VlDashboardCardFrame.vue'
import VlEmptyCardPlaceholder from './components/layout/VlEmptyCardPlaceholder.vue'
import VlDashboardEditBar from './components/layout/VlDashboardEditBar.vue'
import VlEditableDashboardTile from './components/layout/VlEditableDashboardTile.vue'
import VlPanelHeader from './components/layout/VlPanelHeader.vue'
import VlSectionHeader from './components/layout/VlSectionHeader.vue'
import VlSubHeader from './components/layout/VlSubHeader.vue'
import VlSectionDivider from './components/layout/VlSectionDivider.vue'
import VlWorkspaceHeader from './components/layout/VlWorkspaceHeader.vue'
import VlGroupSectionBar from './components/layout/VlGroupSectionBar.vue'
import VlContextBar from './components/layout/VlContextBar.vue'
import VlFieldLabel from './components/layout/VlFieldLabel.vue'
import VlPillBadge from './components/layout/VlPillBadge.vue'
import VlSeverityDots from './components/layout/VlSeverityDots.vue'
import VlTimelineDateRow from './components/layout/VlTimelineDateRow.vue'
import VlTimelineEntryRow from './components/layout/VlTimelineEntryRow.vue'
import VlFolderRow from './components/layout/VlFolderRow.vue'
import VlFolderSection from './components/layout/VlFolderSection.vue'
import VlTreeFileRow from './components/layout/VlTreeFileRow.vue'

export {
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
  VL_FLIP_SCOPE_KEY,
  VlFlipListTile,
  VlGestureIgnoreZone,
  VlHeaderDragIgnoreZone,
  VlMasonryGrid,
  VL_MASONRY_KEY,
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
}
export type {
  VlTransitionVariant,
  VlFlipScopeContext,
  VlMasonryItemEntry,
  VlMasonryGridContext,
}

// ─── Overlays & Feedback ─────────────────────────────────────────────
import VlDockSheet, {
  type DockSheetDetent,
  type DockSheetMorphState,
} from './components/overlays/VlDockSheet.vue'
import VlSheet from './components/overlays/VlSheet.vue'
import VlDialog from './components/overlays/VlDialog.vue'
import VlToast from './components/overlays/VlToast.vue'
import VlTooltip from './components/overlays/VlTooltip.vue'
import VlDropdown, { type DropdownItem } from './components/overlays/VlDropdown.vue'
import VlPopover from './components/overlays/VlPopover.vue'
import VlPopconfirm from './components/overlays/VlPopconfirm.vue'
import VlContextMenu from './components/overlays/VlContextMenu.vue'
import VlCommandPalette, { type CommandPaletteItem } from './components/overlays/VlCommandPalette.vue'
import VlPushPage, { type VlSourceRect } from './components/overlays/VlPushPage.vue'
import VlPushPageDelayedContent from './components/overlays/VlPushPageDelayedContent.vue'
export {
  VL_DOCK_METRICS,
  vlConcentricFloatingTopRadius,
  provideDockStyle,
  useDockStyle,
  type VlDockStyle,
} from './components/overlays/vlDockSheetMetrics'

export {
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
}
export type {
  DockSheetDetent,
  DockSheetMorphState,
  DropdownItem,
  CommandPaletteItem,
  VlSourceRect,
}

// ─── Data Display ────────────────────────────────────────────────────
import VlProgress from './components/data/VlProgress.vue'
import VlAlert from './components/data/VlAlert.vue'
import VlEmptyState from './components/data/VlEmptyState.vue'
import VlSkeleton from './components/data/VlSkeleton.vue'
import VlTable, { type TableColumn } from './components/data/VlTable.vue'
import VlStatTile from './components/data/VlStatTile.vue'
import VlColorSwatch from './components/data/VlColorSwatch.vue'
import VlLineChart, {
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
} from './components/data/VlLineChart.vue'
import VlTimeline, {
  type TimelineItem,
  type TimelineGroup,
} from './components/data/VlTimeline.vue'
import VlAnimatedRowRemoval from './components/data/VlAnimatedRowRemoval.vue'
import VlDayTimelineGroup, {
  type VlDayTimelineEntry,
} from './components/data/VlDayTimelineGroup.vue'
import VlMetricGrid from './components/data/VlMetricGrid.vue'
import VlStripeMetricTile from './components/data/VlStripeMetricTile.vue'
import VlCalloutBanner from './components/data/VlCalloutBanner.vue'

export {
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
}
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
import VlChartCompactHeader from './components/charts/VlChartCompactHeader.vue'
import VlChartToolbarBar from './components/charts/VlChartToolbarBar.vue'
import VlChartInteractiveStage from './components/charts/VlChartInteractiveStage.vue'
import VlChartOverviewScrubber from './components/charts/VlChartOverviewScrubber.vue'
import VlChartHoverCrosshair, {
  type VlChartHoverDot,
} from './components/charts/VlChartHoverCrosshair.vue'
import VlChartTooltipShell from './components/charts/VlChartTooltipShell.vue'
import VlChartTooltipDot from './components/charts/VlChartTooltipDot.vue'
import VlQuadrantCanvas from './components/charts/VlQuadrantCanvas.vue'

export {
  VlChartCompactHeader,
  VlChartToolbarBar,
  VlChartInteractiveStage,
  VlChartOverviewScrubber,
  VlChartHoverCrosshair,
  VlChartTooltipShell,
  VlChartTooltipDot,
  VlQuadrantCanvas,
}
export type { VlChartHoverDot }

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

// ─── Composables ─────────────────────────────────────────────────────
export {
  useThemeMode,
  configureThemeMode,
  createThemeInitScript,
  runRipple,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type ThemeModeOptions,
} from './composables/useThemeMode'

export {
  provideMotionOverlay,
  useMotionOverlay,
  type VlMotionOverlayContext,
} from './composables/useMotionOverlay'

export {
  useElasticPress,
  type VlElasticMotion,
  type UseElasticPressOptions,
} from './composables/useElasticPress'

export {
  useExpandableHeader,
  type ExpandableHeaderController,
} from './composables/useExpandableHeader'

export { useSplitResize, type SplitResizeOptions } from './composables/useSplitResize'

export {
  usePushDrawerGesture,
  type PushDrawerGestureOptions,
} from './composables/usePushDrawerGesture'

export {
  useNavScrubGesture,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
} from './composables/useNavScrubGesture'

export {
  useViewportTier,
  useViewportTier as useViewportTierState,
  type ViewportTier,
  type ViewportTierOptions,
} from './composables/useViewportTier'

export {
  useToast,
  type ToastTone,
  type ToastMessage,
  type ToastActionOptions,
} from './composables/useToast'

export {
  useBackNavigation,
  useBackHandler,
  registerBackHandler,
  dispatchBack,
  clearBackHandlers,
  type BackHandlerEntry,
} from './composables/useBackNavigation'

export { useWidthTransition, type WidthTransitionOptions } from './composables/useWidthTransition'

export {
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
  type ValanceLocale,
  type LocalePreference,
  type LocaleConfigOptions,
  type LocaleSelectOption,
  type VlLocaleMessages,
} from './composables/useLocale'

// ─── Plugin Registration ─────────────────────────────────────────────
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
      app.component(name, comp)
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
