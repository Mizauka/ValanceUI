import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'

// Zero-delay mobile touch feedback
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  let activeTouchEl: HTMLElement | null = null
  let activePointerId: number | null = null
  let startX = 0
  let startY = 0

  const clear = () => {
    if (activeTouchEl) activeTouchEl.classList.remove('is-touch-active')
    activeTouchEl = null
    activePointerId = null
  }

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('button, a, [role="button"]')
      if (!target || target.hasAttribute('disabled')) return
      clear()
      activeTouchEl = target
      activePointerId = e.pointerId
      startX = e.clientX
      startY = e.clientY
      target.classList.add('is-touch-active')
    },
    { passive: true },
  )
  document.addEventListener(
    'pointermove',
    (e) => {
      if (activePointerId !== null && e.pointerId === activePointerId) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) clear()
      }
    },
    { passive: true },
  )
  document.addEventListener('pointerup', clear, { passive: true })
  document.addEventListener('pointercancel', clear, { passive: true })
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

// ─── Primitives & Expressive Shapes ──────────────────────────────────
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
export {
  VlTitleBar,
  VlWindowControls,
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
  VlBlurredEdgeScrim,
  VlCollapsibleMobileBar,
  VlTitleToggleButton,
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

// ─── Layout, Transitions, Masonry & Flat Blocks ──────────────────────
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
  type VlSplitPaneProps,
  type VlPushDrawerProps,
  type VlWorkbenchShellProps,
  type VlAccordionProps,
  type VlTransitionVariant,
  type VlFlipScopeContext,
  type VlMasonryItemEntry,
  type VlMasonryGridContext,
} from './components/layout'

// ─── Overlays & Feedback ─────────────────────────────────────────────
export {
  VL_DOCK_METRICS,
  vlConcentricFloatingTopRadius,
  VlDockStyleProvider,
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

// ─── Data Display ────────────────────────────────────────────────────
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
  type TableColumn,
  type ChartPoint,
  type ChartMarkerPoint,
  type ChartSeriesInput,
  type ChartReferenceLine,
  type TimelineItem,
  type TimelineGroup,
  type VlDayTimelineEntry,
} from './components/data'

// ─── Modular Charts & Quadrant Canvas ────────────────────────────────
export {
  VlChartCompactHeader,
  VlChartToolbarBar,
  VlChartInteractiveStage,
  VlChartOverviewScrubber,
  VlChartHoverCrosshair,
  VlChartTooltipShell,
  VlChartTooltipDot,
  VlQuadrantCanvas,
  type VlChartHoverDot,
  type VlQuadrantCanvasProps,
} from './components/charts'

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

// ─── React Hooks & Provider ──────────────────────────────────────────
export { ValanceProvider, type ValanceProviderProps } from './hooks/ValanceProvider'

export {
  useThemeMode,
  configureThemeMode,
  createThemeInitScript,
  runRipple,
  type ThemePreference,
  type ResolvedTheme,
  type AccentScheme,
  type ThemeModeOptions,
} from './hooks/useThemeMode'

export {
  MotionOverlayProvider,
  useMotionOverlay,
  type VlMotionOverlayContext,
} from './hooks/useMotionOverlay'

export {
  useElasticPress,
  type VlElasticMotion,
  type UseElasticPressOptions,
} from './hooks/useElasticPress'

export {
  useExpandableHeader,
  type ExpandableHeaderController,
} from './hooks/useExpandableHeader'

export { useSplitResize, type SplitResizeOptions } from './hooks/useSplitResize'

export {
  usePushDrawerGesture,
  type PushDrawerGestureOptions,
} from './hooks/usePushDrawerGesture'

export {
  useNavScrubGesture,
  type NavScrubGestureOptions,
  type NavScrubItemMetric,
  type NavContainerFollowConfig,
} from './hooks/useNavScrubGesture'

export {
  useViewportTier,
  useViewportTier as useViewportTierState,
  type ViewportTier,
  type ViewportTierOptions,
} from './hooks/useViewportTier'

export {
  useToast,
  showToast,
  dismissToast,
  type ToastTone,
  type ToastMessage,
  type ToastActionOptions,
} from './hooks/useToast'

export {
  useBackNavigation,
  useBackHandler,
  registerBackHandler,
  dispatchBack,
  clearBackHandlers,
  type BackHandlerEntry,
} from './hooks/useBackNavigation'

export { useWidthTransition, type WidthTransitionOptions } from './hooks/useWidthTransition'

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
} from './hooks/useLocale'
