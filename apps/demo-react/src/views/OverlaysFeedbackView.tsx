import { useState } from 'react'
import {
  VlAlert,
  VlBadge,
  VlButton,
  VlCard,
  VlCommandPalette,
  VlContextMenu,
  VlDialog,
  VlDropdown,
  VlEmptyState,
  VlFieldLabel,
  VlInput,
  VlPopconfirm,
  VlPopover,
  VlProgress,
  VlPushPage,
  VlSheet,
  VlSkeleton,
  VlSlider,
  VlTooltip,
  useToast,
  type CommandPaletteItem,
  type DropdownItem,
} from '@mizauka/valance-ui-react'
import { useDemoI18n } from '../i18n'

export function OverlaysFeedbackView() {
  const { t } = useDemoI18n()
  const toast = useToast()

  const [bottomSheet, setBottomSheet] = useState(false)
  const [rightSheet, setRightSheet] = useState(false)
  const [stdDialog, setStdDialog] = useState(false)
  const [dangerDialog, setDangerDialog] = useState(false)
  const [pushOpen, setPushOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [sheetNote, setSheetNote] = useState('')
  const [progress, setProgress] = useState(68)

  const menuItems: DropdownItem[] = [
    { id: 'edit', label: t.overlays.menuItems.edit, icon: 'edit', shortcut: 'E' },
    { id: 'copy', label: t.overlays.menuItems.copy, icon: 'copy', shortcut: 'C' },
    { id: 'share', label: t.overlays.menuItems.share, icon: 'external-link' },
    { id: 'delete', label: t.overlays.menuItems.delete, icon: 'trash', danger: true },
  ]

  const paletteItems: CommandPaletteItem[] = [
    {
      id: 'overview',
      label: t.overlays.paletteItems.overview.label,
      excerpt: t.overlays.paletteItems.overview.excerpt,
      category: t.overlays.paletteItems.overview.group,
      icon: 'compass',
    },
    {
      id: 'shapes',
      label: t.overlays.paletteItems.shapes.label,
      excerpt: t.overlays.paletteItems.shapes.excerpt,
      category: t.overlays.paletteItems.shapes.group,
      icon: 'star',
    },
    {
      id: 'forms',
      label: t.overlays.paletteItems.forms.label,
      excerpt: t.overlays.paletteItems.forms.excerpt,
      category: t.overlays.paletteItems.forms.group,
      icon: 'sliders',
    },
    {
      id: 'data',
      label: t.overlays.paletteItems.data.label,
      excerpt: t.overlays.paletteItems.data.excerpt,
      category: t.overlays.paletteItems.data.group,
      icon: 'book',
    },
  ]

  return (
    <div className="demo-view">
      <VlCard>
        <div className="demo-section-title">
          <span>{t.overlays.sheetDialogCardTitle}</span>
          <VlBadge tone="primary">{t.overlays.sheetDialogCardSubtitle}</VlBadge>
        </div>
        <div className="demo-row">
          <VlButton variant="primary" icon="layers" onClick={() => setBottomSheet(true)}>
            {t.overlays.openBottomSheet}
          </VlButton>
          <VlButton variant="secondary" icon="panel-right" onClick={() => setRightSheet(true)}>
            {t.overlays.openRightSheet}
          </VlButton>
          <VlButton variant="neutral" onClick={() => setStdDialog(true)}>
            {t.overlays.openStdDialog}
          </VlButton>
          <VlButton variant="danger-soft" icon="trash" onClick={() => setDangerDialog(true)}>
            {t.overlays.openDangerDialog}
          </VlButton>
          <VlButton variant="outline" icon="chevron-right" onClick={() => setPushOpen(true)}>
            VlPushPage
          </VlButton>
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">{t.overlays.toastCardTitle}</div>
        <div className="demo-row">
          <VlButton variant="neutral" onClick={() => toast.info(t.overlays.toasts.toastInfo)}>
            {t.overlays.toastInfoBtn}
          </VlButton>
          <VlButton variant="primary-soft" onClick={() => toast.success(t.overlays.toasts.toastSuccess)}>
            {t.overlays.toastSuccessBtn}
          </VlButton>
          <VlButton variant="secondary" onClick={() => toast.warning(t.overlays.toasts.toastWarning)}>
            {t.overlays.toastWarningBtn}
          </VlButton>
          <VlButton variant="danger-soft" onClick={() => toast.error(t.overlays.toasts.toastError)}>
            {t.overlays.toastErrorBtn}
          </VlButton>
          <VlTooltip content={t.overlays.topTooltipText}>
            <VlButton variant="outline">Tooltip</VlButton>
          </VlTooltip>
          <VlDropdown
            trigger={<VlButton variant="neutral" iconRight="chevron-down">{t.overlays.dropdownBtn}</VlButton>}
            items={menuItems}
            onSelect={(id) => {
              const item = menuItems.find((m) => m.id === id)
              if (!item) return
              if (item.danger) toast.error(t.overlays.toasts.dangerMenu(item.label))
              else toast.info(t.overlays.toasts.menuAction(item.label))
            }}
          />
        </div>
      </VlCard>

      <VlCard>
        <div className="demo-section-title">
          <span>{t.overlays.popoverCardTitle}</span>
          <VlBadge tone="secondary">{t.overlays.popoverCardSubtitle}</VlBadge>
        </div>
        <div className="demo-row" style={{ marginBottom: 12 }}>
          <VlPopover
            trigger={<VlButton variant="neutral">{t.overlays.popoverTrigger}</VlButton>}
            content={
              <div style={{ maxWidth: 220 }}>
                <strong style={{ display: 'block', marginBottom: 4 }}>{t.overlays.popoverTitle}</strong>
                <span className="demo-muted">{t.overlays.popoverBody}</span>
              </div>
            }
          />
          <VlPopconfirm
            title={t.overlays.popconfirmTitle}
            confirmLabel={t.overlays.confirm}
            cancelLabel={t.overlays.cancel}
            onConfirm={() => toast.success(t.overlays.toasts.popConfirm)}
          >
            <VlButton variant="danger-soft">{t.overlays.popconfirmTrigger}</VlButton>
          </VlPopconfirm>
          <VlButton variant="primary-soft" icon="search" onClick={() => setCmdOpen(true)}>
            {t.overlays.openCommandBtn}
          </VlButton>
        </div>

        <VlContextMenu
          items={menuItems}
          onSelect={(id) => {
            const item = menuItems.find((m) => m.id === id)
            if (item) toast.info(t.overlays.toasts.menuAction(item.label))
          }}
        >
          <div
            style={{
              padding: 18,
              border: '1px dashed var(--divider-strong)',
              background: 'var(--bg-editor)',
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--text-secondary)',
            }}
          >
            {t.overlays.contextArea}
          </div>
        </VlContextMenu>
      </VlCard>

      <VlCard className="demo-col" style={{ gap: 10 }}>
        <div className="demo-section-title" style={{ marginBottom: 0 }}>
          {t.overlays.alertCardTitle}
        </div>
        <VlAlert tone="info" title={t.overlays.alerts.infoTitle}>{t.overlays.alerts.infoBody}</VlAlert>
        <VlAlert tone="success" title={t.overlays.alerts.tipTitle}>{t.overlays.alerts.tipBody}</VlAlert>
        <VlAlert tone="warning" title={t.overlays.alerts.warningTitle}>{t.overlays.alerts.warningBody}</VlAlert>
        <VlAlert tone="danger" title={t.overlays.alerts.dangerTitle}>{t.overlays.alerts.dangerBody}</VlAlert>
      </VlCard>

      <div className="demo-grid-2">
        <VlCard className="demo-col" style={{ gap: 12 }}>
          <div className="demo-section-title" style={{ marginBottom: 0 }}>
            {t.overlays.progressCardTitle}
          </div>
          <VlSlider label={t.overlays.progressLabel} value={progress} showValue unit="%" onChange={setProgress} />
          <VlProgress value={progress} showLabel />
          <VlProgress indeterminate tone="secondary" />
          <div className="demo-row" style={{ gap: 16 }}>
            <VlProgress variant="circular" value={progress} showLabel size={52} />
            <VlProgress variant="circular" value={85} tone="success" showLabel size={52} />
            <VlProgress variant="circular" indeterminate tone="secondary" size={44} />
          </div>
          <div className="demo-col" style={{ gap: 6 }}>
            <VlSkeleton height={14} width="65%" />
            <VlSkeleton height={12} width="90%" />
            <VlSkeleton height={12} width="45%" />
          </div>
        </VlCard>

        <VlCard>
          <div className="demo-section-title">{t.overlays.emptyCardTitle}</div>
          <VlEmptyState
            icon="inbox"
            title={t.overlays.emptyTitle}
            description={t.overlays.emptyDesc}
            action={
              <VlButton variant="primary" size="sm" onClick={() => toast.info(t.overlays.toasts.emptyCta)}>
                {t.overlays.emptyCta}
              </VlButton>
            }
          />
        </VlCard>
      </div>

      {/* Overlays */}
      <VlSheet
        open={bottomSheet}
        onClose={() => setBottomSheet(false)}
        title={t.overlays.bottomSheetTitle}
        footer={
          <>
            <VlButton variant="outline" onClick={() => setBottomSheet(false)}>{t.overlays.cancel}</VlButton>
            <VlButton
              variant="primary"
              onClick={() => {
                setBottomSheet(false)
                toast.success(t.overlays.toasts.sheetSaved)
              }}
            >
              {t.overlays.save}
            </VlButton>
          </>
        }
      >
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.overlays.bottomSheetDesc}</p>
        <VlFieldLabel label={t.overlays.bottomSheetInputLabel} />
        <VlInput
          value={sheetNote}
          onChange={setSheetNote}
          placeholder={t.overlays.bottomSheetInputPlaceholder}
        />
      </VlSheet>

      <VlSheet
        open={rightSheet}
        placement="right"
        onClose={() => setRightSheet(false)}
        title={t.overlays.sideSheetTitle}
      >
        <p className="demo-muted" style={{ marginTop: 0 }}>{t.overlays.sideSheetDesc}</p>
      </VlSheet>

      <VlDialog
        open={stdDialog}
        onClose={() => setStdDialog(false)}
        title={t.overlays.dialogTitle}
        subtitle={t.overlays.dialogDesc}
        footer={
          <>
            <VlButton variant="outline" onClick={() => setStdDialog(false)}>{t.overlays.close}</VlButton>
            <VlButton
              variant="primary"
              onClick={() => {
                setStdDialog(false)
                toast.success(t.overlays.toasts.dialogConfirmed)
              }}
            >
              {t.overlays.confirm}
            </VlButton>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.65 }}>{t.overlays.dialogBody}</p>
      </VlDialog>

      <VlDialog
        open={dangerDialog}
        onClose={() => setDangerDialog(false)}
        title={t.overlays.dangerDialogTitle}
        subtitle={t.overlays.dangerDialogDesc}
        footer={
          <>
            <VlButton variant="outline" onClick={() => setDangerDialog(false)}>{t.overlays.cancel}</VlButton>
            <VlButton
              variant="danger"
              onClick={() => {
                setDangerDialog(false)
                toast.error(t.overlays.toasts.dangerConfirmed)
              }}
            >
              {t.overlays.confirmDelete}
            </VlButton>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.65 }}>{t.overlays.dangerDialogBody}</p>
      </VlDialog>

      <VlPushPage
        open={pushOpen}
        title="VlPushPage Detail View"
        subtitle="Swipe from left edge or press Escape to pop"
        onClose={() => setPushOpen(false)}
      >
        <VlCard>
          <p className="demo-muted" style={{ margin: 0 }}>
            Full-screen push navigation surface with circular back affordance, Escape dismissal, and LIFO back-stack registration.
          </p>
        </VlCard>
      </VlPushPage>

      <VlCommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        items={paletteItems}
        onSelect={(item) => toast.info(t.overlays.toasts.commandJump(item.label))}
      />
    </div>
  )
}
