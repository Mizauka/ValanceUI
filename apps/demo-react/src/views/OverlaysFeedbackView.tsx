import './OverlaysFeedbackView.css'
import { useMemo, useState } from 'react'
import {
  VlAlert,
  VlButton,
  VlCard,
  VlCommandPalette,
  VlContextMenu,
  VlDialog,
  VlDropdown,
  VlEmptyState,
  VlInput,
  VlPopconfirm,
  VlPopover,
  VlProgress,
  VlSheet,
  VlSkeleton,
  VlSlider,
  VlTooltip,
  useToast,
  type CommandPaletteItem,
  type DropdownItem,
  type M3ShapeName,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

const EMPTY_MORPH_SHAPES: M3ShapeName[] = ['clover-4', 'cookie-7', 'flower', 'puffy']

export default function OverlaysFeedbackView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [bottomSheetOpen, setBottomSheetOpen] = useState(false)
  const [sideSheetOpen, setSideSheetOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dangerDialogOpen, setDangerDialogOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [progressVal, setProgressVal] = useState(68)
  const [noteInput, setNoteInput] = useState('')

  const paletteItems = useMemo<CommandPaletteItem[]>(
    () => [
      {
        id: 'overview',
        label: t.overlays.paletteItems.overview.label,
        excerpt: t.overlays.paletteItems.overview.excerpt,
        group: t.overlays.paletteItems.overview.group,
        badge: 'SPEC',
      },
      {
        id: 'shapes',
        label: t.overlays.paletteItems.shapes.label,
        excerpt: t.overlays.paletteItems.shapes.excerpt,
        group: t.overlays.paletteItems.shapes.group,
        badge: '35',
      },
      {
        id: 'forms',
        label: t.overlays.paletteItems.forms.label,
        excerpt: t.overlays.paletteItems.forms.excerpt,
        group: t.overlays.paletteItems.forms.group,
        shortcut: 'G F',
      },
      {
        id: 'data',
        label: t.overlays.paletteItems.data.label,
        excerpt: t.overlays.paletteItems.data.excerpt,
        group: t.overlays.paletteItems.data.group,
        badge: 'CHART',
      },
    ],
    [t],
  )

  const menuItems = useMemo<DropdownItem[]>(
    () => [
      { id: 'edit', label: t.overlays.menuItems.edit, icon: 'edit', shortcut: 'E' },
      { id: 'copy', label: t.overlays.menuItems.copy, icon: 'copy', shortcut: '⌘C' },
      { id: 'share', label: t.overlays.menuItems.share, icon: 'share' },
      { id: 'div', label: '', divider: true },
      { id: 'delete', label: t.overlays.menuItems.delete, icon: 'trash', danger: true },
    ],
    [t],
  )

  const onDropdownSelect = (_id: string, item: DropdownItem) => {
    if (item.danger) toast.error(t.overlays.toasts.dangerMenu(item.label))
    else toast.success(t.overlays.toasts.menuAction(item.label))
  }

  return (
    <div className="v-overlays">
      <div className="two-col">
        {/* Sheets & Dialogs */}
        <VlCard
          title={t.overlays.sheetDialogCardTitle}
          subtitle={t.overlays.sheetDialogCardSubtitle}
          accentSide="left"
          accentTone="primary"
        >
          <div className="btn-wrap">
            <VlButton variant="primary" icon="arrow-up" onClick={() => setBottomSheetOpen(true)}>
              {t.overlays.openBottomSheet}
            </VlButton>
            <VlButton variant="secondary" icon="panel-right" onClick={() => setSideSheetOpen(true)}>
              {t.overlays.openRightSheet}
            </VlButton>
            <VlButton variant="outline" icon="layers" onClick={() => setDialogOpen(true)}>
              {t.overlays.openStdDialog}
            </VlButton>
            <VlButton variant="danger" icon="trash" onClick={() => setDangerDialogOpen(true)}>
              {t.overlays.openDangerDialog}
            </VlButton>
          </div>
        </VlCard>

        {/* Toast, Tooltip, Dropdown */}
        <VlCard title={t.overlays.toastCardTitle} accentSide="left" accentTone="secondary">
          <div className="btn-wrap">
            <VlButton
              variant="primary"
              size="sm"
              onClick={() => toast.info(t.overlays.toasts.toastInfo)}
            >
              {t.overlays.toastInfoBtn}
            </VlButton>
            <VlButton
              variant="secondary"
              size="sm"
              onClick={() => toast.success(t.overlays.toasts.toastSuccess)}
            >
              {t.overlays.toastSuccessBtn}
            </VlButton>
            <VlButton
              variant="neutral"
              size="sm"
              onClick={() => toast.warning(t.overlays.toasts.toastWarning)}
            >
              {t.overlays.toastWarningBtn}
            </VlButton>
            <VlButton
              variant="danger"
              size="sm"
              onClick={() => toast.error(t.overlays.toasts.toastError)}
            >
              {t.overlays.toastErrorBtn}
            </VlButton>
          </div>

          <div className="btn-wrap" style={{ marginTop: 12 }}>
            <VlTooltip text={t.overlays.topTooltipText} placement="top">
              <VlButton size="sm" variant="outline">
                Top Tooltip
              </VlButton>
            </VlTooltip>
            <VlTooltip text={t.overlays.bottomTooltipText} placement="bottom" shape="rect">
              <VlButton size="sm" variant="outline">
                Bottom Rect
              </VlButton>
            </VlTooltip>
            <VlTooltip text={t.overlays.rightTooltipText} placement="right">
              <VlButton size="sm" variant="outline">
                Right Tooltip
              </VlButton>
            </VlTooltip>

            <VlDropdown
              items={menuItems}
              onSelect={onDropdownSelect}
              trigger={
                <VlButton size="sm" variant="primary" icon="more-horizontal">
                  {t.overlays.dropdownBtn}
                </VlButton>
              }
            />
          </div>
        </VlCard>
      </div>

      {/* Alerts */}
      <VlCard title={t.overlays.alertCardTitle} surface="surface">
        <div className="alert-stack">
          <VlAlert tone="info" title={t.overlays.alerts.infoTitle}>
            {t.overlays.alerts.infoBody}
          </VlAlert>
          <VlAlert tone="tip" title={t.overlays.alerts.tipTitle}>
            {t.overlays.alerts.tipBody}
          </VlAlert>
          <VlAlert tone="warning" title={t.overlays.alerts.warningTitle}>
            {t.overlays.alerts.warningBody}
          </VlAlert>
          <VlAlert tone="danger" title={t.overlays.alerts.dangerTitle}>
            {t.overlays.alerts.dangerBody}
          </VlAlert>
        </div>
      </VlCard>

      {/* Progress, Skeleton, EmptyState */}
      <div className="two-col">
        <VlCard title={t.overlays.progressCardTitle} accentSide="top" accentTone="primary">
          <div className="prog-stack">
            <VlSlider
              value={progressVal}
              onChange={setProgressVal}
              min={0}
              max={100}
              label={t.overlays.progressLabel}
              unit="%"
            />
            <VlProgress value={progressVal} showLabel height={6} />
            <VlProgress value={progressVal} tone="secondary" showLabel height={4} />
            <VlProgress indeterminate tone="primary" height={3} />
            <div className="rings-row">
              <VlProgress variant="ring" value={progressVal} showLabel ringSize={52} />
              <VlProgress variant="ring" value={88} tone="secondary" showLabel ringSize={52} />
              <VlProgress variant="morph" indeterminate tone="primary" ringSize={56} />
              <VlProgress
                variant="morph"
                value={progressVal}
                tone="secondary"
                showLabel
                ringSize={56}
              />
            </div>

            <div className="skel-demo">
              <VlSkeleton shape="m3" m3Shape="clover-4" width="42px" height="42px" />
              <div style={{ flex: 1 }}>
                <VlSkeleton lines={3} height="12px" />
              </div>
            </div>
          </div>
        </VlCard>

        <VlCard title={t.overlays.emptyCardTitle} accentSide="top" accentTone="secondary">
          <VlEmptyState
            compact
            shape="clover-4"
            morphShapes={EMPTY_MORPH_SHAPES}
            title={t.overlays.emptyTitle}
            description={t.overlays.emptyDesc}
            ctaLabel={t.overlays.emptyCta}
            ctaIcon="arrow-right"
            onAction={() => toast.success(t.overlays.toasts.emptyCta)}
          />
        </VlCard>
      </div>

      {/* Portaled Overlays */}
      <VlCard
        title={t.overlays.popoverCardTitle}
        subtitle={t.overlays.popoverCardSubtitle}
        accentSide="left"
        accentTone="primary"
      >
        <div className="btn-wrap">
          <VlPopover
            title={t.overlays.popoverTitle}
            closable
            trigger={
              <VlButton variant="outline" size="sm" icon="info">
                {t.overlays.popoverTrigger}
              </VlButton>
            }
          >
            <p style={{ margin: 0 }}>{t.overlays.popoverBody}</p>
          </VlPopover>

          <VlPopconfirm
            title={t.overlays.popconfirmTitle}
            description={t.overlays.popconfirmDesc}
            tone="danger"
            onConfirm={() => toast.error(t.overlays.toasts.popConfirm)}
            onCancel={() => toast.info(t.overlays.toasts.popCancel)}
          >
            <VlButton variant="danger" size="sm" icon="trash">
              {t.overlays.popconfirmTrigger}
            </VlButton>
          </VlPopconfirm>

          <VlContextMenu items={menuItems} onSelect={onDropdownSelect}>
            <div className="ctx-area shape-rect">{t.overlays.contextArea}</div>
          </VlContextMenu>

          <VlButton variant="primary" size="sm" icon="search" onClick={() => setPaletteOpen(true)}>
            {t.overlays.openCommandBtn}
          </VlButton>
        </div>
      </VlCard>

      <VlCommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        items={paletteItems}
        onSelect={(it) => toast.success(t.overlays.toasts.commandJump(it.label))}
      />

      <VlSheet
        open={bottomSheetOpen}
        onOpenChange={setBottomSheetOpen}
        title={t.overlays.bottomSheetTitle}
        footer={
          <>
            <VlButton variant="neutral" onClick={() => setBottomSheetOpen(false)}>
              {t.overlays.cancel}
            </VlButton>
            <VlButton
              variant="primary"
              icon="check"
              onClick={() => {
                setBottomSheetOpen(false)
                toast.success(t.overlays.toasts.sheetSaved)
              }}
            >
              {t.overlays.save}
            </VlButton>
          </>
        }
      >
        <div className="sheet-demo-body">
          <p>{t.overlays.bottomSheetDesc}</p>
          <VlInput
            value={noteInput}
            onChange={setNoteInput}
            label={t.overlays.bottomSheetInputLabel}
            placeholder={t.overlays.bottomSheetInputPlaceholder}
            clearable
          />
        </div>
      </VlSheet>

      <VlSheet
        open={sideSheetOpen}
        onOpenChange={setSideSheetOpen}
        placement="right"
        accentTone="secondary"
        title={t.overlays.sideSheetTitle}
      >
        <p
          style={{
            margin: 0,
            fontSize: 'var(--ui-font-md)',
            color: 'var(--text-secondary)',
            lineHeight: 1.7,
          }}
        >
          {t.overlays.sideSheetDesc}
        </p>
      </VlSheet>

      <VlDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={t.overlays.dialogTitle}
        description={t.overlays.dialogDesc}
        footer={
          <>
            <VlButton variant="neutral" onClick={() => setDialogOpen(false)}>
              {t.overlays.close}
            </VlButton>
            <VlButton
              variant="primary"
              onClick={() => {
                setDialogOpen(false)
                toast.info(t.overlays.toasts.dialogConfirmed)
              }}
            >
              {t.overlays.confirm}
            </VlButton>
          </>
        }
      >
        {t.overlays.dialogBody}
      </VlDialog>

      <VlDialog
        open={dangerDialogOpen}
        onOpenChange={setDangerDialogOpen}
        tone="danger"
        title={t.overlays.dangerDialogTitle}
        description={t.overlays.dangerDialogDesc}
        footer={
          <>
            <VlButton variant="neutral" onClick={() => setDangerDialogOpen(false)}>
              {t.overlays.cancel}
            </VlButton>
            <VlButton
              variant="danger"
              icon="trash"
              onClick={() => {
                setDangerDialogOpen(false)
                toast.error(t.overlays.toasts.dangerConfirmed)
              }}
            >
              {t.overlays.confirmDelete}
            </VlButton>
          </>
        }
      >
        {t.overlays.dangerDialogBody}
      </VlDialog>
    </div>
  )
}
