<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from 'vue'
import { Content } from 'vitepress'
import {
  VlActivityBar,
  VlBackTop,
  VlBadge,
  VlBreadcrumb,
  VlButton,
  VlCommandPalette,
  VlIcon,
  VlIconButton,
  VlProgress,
  VlPushDrawer,
  VlScrollArea,
  VlSegmentedControl,
  VlSplitPane,
  VlStatusBar,
  VlTabBar,
  VlTitleBar,
  VlToast,
  useThemeMode,
  useWidthTransition,
  type ActivityBarItem,
  type CommandPaletteItem,
  type SegmentOption,
} from '@mizauka/valance-ui-vue'
import VpSidebarPanel from './VpSidebarPanel.vue'
import VpRightOutline from './VpRightOutline.vue'
import VpBlogHome from './VpBlogHome.vue'
import VpBlogArchive from './VpBlogArchive.vue'
import VpBlogPostHeader from './VpBlogPostHeader.vue'
import VpNotFound from './VpNotFound.vue'
import {
  useBlogState,
  normalizeBlogPath,
  BLOG_WIDTH_PX,
  type BlogActivitySection,
  type BlogWidthPreset,
} from '../composables/useBlogState'

const {
  site,
  page,
  themeCfg,
  posts,
  currentPath,
  currentPost,
  layoutKind,
  adjacentPosts,
  openTabs,
  isPhone,
  isDual,
  activitySection,
  leftWidth,
  rightWidth,
  leftShown,
  rightShown,
  dualSideRatio,
  fontSize,
  lineHeight,
  fontFamily,
  widthPreset,
  mobileDrawerOpen,
  mobileRightDrawerOpen,
  readingProgress,
  headings,
  activeHeadingId,
  ensureHydrated,
  openPath,
  closeTab,
  closeOtherTabs,
  setActivitySection,
  toggleLeftPanel,
  toggleRightPanel,
  setLeftWidth,
  setRightWidth,
  setDualSideRatio,
  setWidthPreset,
  saveScroll,
  getScroll,
} = useBlogState()

const {
  resolvedTheme,
  accentScheme,
  activePalette,
  activeLightBgHex,
  activeDarkBgHex,
  toggleTheme,
  toggleAccent,
} = useThemeMode()
const { isWidthMorphing, runWidthTransition } = useWidthTransition()

const scrollRef = ref<InstanceType<typeof VlScrollArea> | null>(null)
const mobileScrollRef = ref<InstanceType<typeof VlScrollArea> | null>(null)
const desktopVp = ref<HTMLElement | null>(null)
const cmdPaletteOpen = ref(false)

function getActiveScrollArea(): InstanceType<typeof VlScrollArea> | null {
  return isPhone.value ? mobileScrollRef.value : scrollRef.value
}

function getActiveViewport(): HTMLElement | null {
  return getActiveScrollArea()?.getViewport() ?? null
}

const topActivityItems = computed<ActivityBarItem[]>(() => [
  { id: 'explorer', icon: 'files', label: '内容目录' },
  { id: 'search', icon: 'search', label: '搜索文章' },
  { id: 'archive', icon: 'tag', label: '分类与标签' },
])

const bottomActivityItems = computed<ActivityBarItem[]>(() => {
  const list: ActivityBarItem[] = []
  if (!isPhone.value) {
    list.push({
      id: 'right-outline',
      icon: 'panel-right',
      label: '大纲与信息',
      tone: 'secondary',
      active: rightShown.value,
    })
  }
  list.push({ id: 'settings', icon: 'settings', label: '外观与阅读设置' })
  return list
})

const widthOptions: SegmentOption<BlogWidthPreset>[] = [
  { value: 'narrow', label: '窄' },
  { value: 'standard', label: '标准' },
  { value: 'wide', label: '宽' },
]

const commandItems = computed<CommandPaletteItem[]>(() => {
  const items: CommandPaletteItem[] = [
    { id: '/', label: '首页文章', subtitle: '全部文章与筛选看板', group: '站点导航', icon: 'home', badge: `${posts.value.length} 篇` },
    { id: '/archive', label: '时间线归档', subtitle: '按年份与标签索引浏览', group: '站点导航', icon: 'archive' },
    { id: '/about', label: '关于模板', subtitle: '主题架构、配置与使用指南', group: '站点导航', icon: 'user' },
    ...posts.value.map((post) => ({
      id: normalizeBlogPath(post.url),
      label: post.title,
      subtitle: `${post.category ?? '随笔'} · ${post.dateText ?? post.date}`,
      excerpt: post.excerpt,
      group: '文章目录',
      icon: 'doc' as const,
      badge: post.readingMinutes ? `${post.readingMinutes}m` : undefined,
      keywords: [...(post.tags ?? []), post.category ?? '', post.plainText?.slice(0, 180) ?? ''],
    })),
    {
      id: 'action:theme',
      label: resolvedTheme.value === 'dark' ? '切换为亮色暖纸 (#FDFCF9)' : '切换为暗色炭岩 (#273033)',
      subtitle: '圆形扩散明暗切换',
      group: '快捷指令',
      icon: resolvedTheme.value === 'dark' ? 'sun' : 'moon',
    },
    {
      id: 'action:accent',
      label: accentScheme.value === 'default' ? '对调主辅主题色（主青辅橘）' : '恢复默认主题色（主橘辅青）',
      subtitle: `当前调色板：${activePalette.value.name}`,
      group: '快捷指令',
      icon: 'palette',
    },
  ]
  if (!isPhone.value) {
    items.push(
      {
        id: 'action:toggle-left',
        label: leftShown.value ? '收起左侧目录面板' : '展开左侧目录面板',
        group: '快捷指令',
        icon: 'panel-left',
        shortcut: 'Ctrl+B',
      },
      {
        id: 'action:toggle-right',
        label: rightShown.value ? '收起右侧大纲面板' : '展开右侧大纲面板',
        group: '快捷指令',
        icon: 'panel-right',
        shortcut: 'Ctrl+Shift+B',
      },
    )
  }
  return items
})

function onCommandSelect(item: CommandPaletteItem) {
  if (item.id === 'action:theme') {
    toggleTheme()
    return
  }
  if (item.id === 'action:accent') {
    toggleAccent()
    return
  }
  if (item.id === 'action:toggle-left') {
    toggleLeftPanel()
    return
  }
  if (item.id === 'action:toggle-right') {
    toggleRightPanel()
    return
  }
  openPath(item.id)
}

const breadcrumbItems = computed(() => {
  const items: { label: string; to?: string; active?: boolean }[] = [
    { label: themeCfg.value.brandTitle ?? site.value.title, to: '/' },
  ]
  if (layoutKind.value === 'archive') {
    items.push({ label: '时间线归档', active: true })
  } else if (layoutKind.value === 'doc') {
    if (currentPost.value?.category) {
      items.push({ label: currentPost.value.category, to: '/archive' })
    }
    items.push({ label: currentPost.value?.title ?? page.value.title ?? currentPath.value, active: true })
  } else if (layoutKind.value === '404') {
    items.push({ label: '404', active: true })
  } else {
    items.push({ label: '全部文章', active: true })
  }
  return items
})

const centerPillText = computed(() => {
  if (currentPost.value) return `${currentPost.value.category ?? 'POST'} / ${currentPost.value.title}`
  if (layoutKind.value === 'archive') return `归档 · ${posts.value.length} 篇文章`
  return `${themeCfg.value.brandTitle ?? site.value.title} · ${posts.value.length} 篇`
})

const canvasMaxWidth = computed(() => {
  if (layoutKind.value === 'home' || layoutKind.value === 'archive') return '1040px'
  return `${BLOG_WIDTH_PX[widthPreset.value]}px`
})

function onActivitySelect(item: ActivityBarItem) {
  if (item.id === 'right-outline') {
    toggleRightPanel()
    return
  }
  setActivitySection(item.id as BlogActivitySection)
}

function collectHeadings() {
  const vp = getActiveViewport()
  if (!vp) {
    headings.value = []
    return
  }
  const els = Array.from(vp.querySelectorAll<HTMLElement>('.vp-doc h2, .vp-doc h3'))
  headings.value = els
    .filter((el) => Boolean(el.id))
    .map((el) => ({
      id: el.id,
      title: (el.textContent || '').replace(/^\s*#\s*/, '').trim(),
      level: Number(el.tagName.slice(1)) || 2,
    }))
  activeHeadingId.value = headings.value[0]?.id ?? ''
}

function handleCanvasScroll(vp: HTMLElement) {
  saveScroll(currentPath.value, vp.scrollTop)
  const maxScroll = vp.scrollHeight - vp.clientHeight
  readingProgress.value =
    maxScroll <= 1 ? (vp.scrollTop > 0 ? 100 : 0) : Math.min(100, Math.max(0, (vp.scrollTop / maxScroll) * 100))

  if (headings.value.length > 0) {
    const vpTop = vp.getBoundingClientRect().top
    let current = headings.value[0]?.id ?? ''
    for (const h of headings.value) {
      const el = vp.querySelector<HTMLElement>(`#${CSS.escape(h.id)}`)
      if (el && el.getBoundingClientRect().top - vpTop <= 96) {
        current = h.id
      }
    }
    activeHeadingId.value = current
  }
}

function jumpToHeading(id: string) {
  const vp = getActiveViewport()
  if (!vp) return
  const target = vp.querySelector<HTMLElement>(`#${CSS.escape(id)}`)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  if (isPhone.value) {
    mobileDrawerOpen.value = false
    mobileRightDrawerOpen.value = false
  }
}

function changeWidthPreset(next: BlogWidthPreset) {
  if (next === widthPreset.value) return
  runWidthTransition(() => setWidthPreset(next), {
    getScroller: () => scrollRef.value?.getViewport() ?? null,
    getWidthPx: () => BLOG_WIDTH_PX[widthPreset.value],
    getNextWidthPx: () => BLOG_WIDTH_PX[next],
    paragraphSelector: '.vp-doc p',
  })
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
    e.preventDefault()
    if (e.shiftKey) toggleRightPanel()
    else toggleLeftPanel()
  }
}

watch(currentPath, async (next, prev) => {
  const prevVp = getActiveViewport()
  if (prevVp && prev) saveScroll(prev, prevVp.scrollTop)
  await nextTick()
  const activeArea = getActiveScrollArea()
  const newVp = activeArea?.getViewport() ?? null
  if (newVp) {
    newVp.scrollTop = getScroll(next)
    handleCanvasScroll(newVp)
  }
  if (!isPhone.value) {
    desktopVp.value = newVp
  }
  collectHeadings()
  activeArea?.syncMetrics()
})

watch(isPhone, async () => {
  await nextTick()
  desktopVp.value = isPhone.value ? null : (scrollRef.value?.getViewport() ?? null)
  collectHeadings()
})

onMounted(async () => {
  ensureHydrated()
  await nextTick()
  const activeArea = getActiveScrollArea()
  const vp = activeArea?.getViewport() ?? null
  if (!isPhone.value) {
    desktopVp.value = vp
  }
  collectHeadings()
  if (vp) handleCanvasScroll(vp)
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeydown)
  }
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <!-- ==================== MOBILE PUSH-DRAWER + TOPBAR + SIDEBAR NAVIGATION ==================== -->
  <VlPushDrawer
    v-if="isPhone"
    :open="mobileDrawerOpen"
    :right-open="mobileRightDrawerOpen"
    @update:open="mobileDrawerOpen = $event"
    @update:right-open="mobileRightDrawerOpen = $event"
  >
    <template #drawer>
      <VlActivityBar
        :items="topActivityItems"
        :bottom-items="bottomActivityItems"
        :model-value="activitySection"
        mobile
        @select="onActivitySelect"
      />
      <div class="mobile-drawer-panel">
        <VpSidebarPanel />
      </div>
    </template>

    <template #right-drawer>
      <div class="mobile-drawer-panel">
        <VpRightOutline @jump-heading="jumpToHeading">
          <template #right-panel-after>
            <slot name="right-panel-after" />
          </template>
        </VpRightOutline>
      </div>
    </template>

    <VlTitleBar
      mode="mobile"
      :brand-name="themeCfg.brandTitle ?? site.title"
      :center-text="centerPillText"
      center-active
      :left-active="mobileDrawerOpen"
      :right-active="mobileRightDrawerOpen"
      @toggle-left="toggleLeftPanel"
      @toggle-right="toggleRightPanel"
    >
      <template #right>
        <div class="mobile-tb-actions">
          <VlIconButton
            icon="search"
            size="sm"
            morph-on-hover
            title="快速搜索文章 (Ctrl+K)"
            @click="cmdPaletteOpen = true"
          />
          <VlIconButton
            :icon="resolvedTheme === 'dark' ? 'sun' : 'moon'"
            size="sm"
            morph-on-hover
            title="切换亮暗模式"
            @click="toggleTheme($event)"
          />
          <VlIconButton
            v-if="layoutKind === 'doc'"
            icon="panel-right"
            size="sm"
            tone="secondary"
            :active="mobileRightDrawerOpen"
            data-drawer-drag-handle="right"
            title="显示/隐藏右侧大纲"
            @click="toggleRightPanel"
          />
        </div>
      </template>
    </VlTitleBar>

    <div class="mobile-stage-host">
      <VlProgress v-if="layoutKind === 'doc'" :value="readingProgress" :height="3" />

      <VlScrollArea
        ref="mobileScrollRef"
        class="center-scroll"
        @scroll="handleCanvasScroll"
      >
        <div
          class="center-canvas mobile"
          :style="{
            maxWidth: '100%',
            '--reader-font-size': `${fontSize}px`,
            '--reader-line-height': `${lineHeight}`,
          }"
        >
          <VpBlogHome v-if="layoutKind === 'home'">
            <template #home-hero-after>
              <slot name="home-hero-after" />
            </template>
          </VpBlogHome>
          <VpBlogArchive v-else-if="layoutKind === 'archive'" />
          <VpNotFound v-else-if="layoutKind === '404'" />
          <article v-else class="blog-doc-article">
            <slot name="doc-before" />
            <VpBlogPostHeader />
            <div class="vp-doc vl-prose" :class="`font-${fontFamily}`">
              <Content />
            </div>
            <slot name="doc-after" />

            <nav
              v-if="adjacentPosts.prev || adjacentPosts.next"
              class="post-pager mobile shape-rect"
              aria-label="上下篇导航"
            >
              <button
                v-if="adjacentPosts.prev"
                type="button"
                class="pager-btn shape-pill"
                @click="openPath(adjacentPosts.prev.url)"
              >
                <VlIcon name="arrow-left" :size="14" />
                <span class="pager-text">
                  <small>上一篇</small>
                  <strong>{{ adjacentPosts.prev.title }}</strong>
                </span>
              </button>

              <button
                v-if="adjacentPosts.next"
                type="button"
                class="pager-btn shape-pill"
                @click="openPath(adjacentPosts.next.url)"
              >
                <span class="pager-text align-right">
                  <small>下一篇</small>
                  <strong>{{ adjacentPosts.next.title }}</strong>
                </span>
                <VlIcon name="arrow-right" :size="14" />
              </button>
            </nav>
          </article>
        </div>
      </VlScrollArea>
    </div>
  </VlPushDrawer>

  <!-- ==================== DESKTOP / DUAL-PANE 3-PANEL WORKBENCH ==================== -->
  <div v-else class="vp-workbench-shell shape-rect">
    <VlTitleBar
      :mode="isDual ? 'tablet' : 'desktop'"
      :brand-name="themeCfg.brandTitle ?? site.title"
      :brand-tag="themeCfg.brandTag ?? 'BLOG'"
      :center-text="centerPillText"
      :center-active="Boolean(currentPost)"
      :left-active="leftShown"
      :right-active="rightShown"
      @toggle-left="toggleLeftPanel"
      @toggle-right="toggleRightPanel"
    >
      <template #right>
        <slot name="titlebar-right" />
        <VlIconButton
          icon="search"
          size="sm"
          morph-on-hover
          title="全局搜索与快捷指令 (Ctrl+K)"
          @click="cmdPaletteOpen = true"
        />
        <VlIconButton
          :icon="resolvedTheme === 'dark' ? 'sun' : 'moon'"
          size="sm"
          tone="neutral"
          morph-on-hover
          title="切换亮色 / 暗色模式"
          @click="toggleTheme($event)"
        />
        <VlIconButton
          icon="palette"
          size="sm"
          :tone="accentScheme === 'swapped' ? 'secondary' : 'primary'"
          :active="accentScheme === 'swapped'"
          title="对调主辅主题色"
          @click="toggleAccent($event)"
        />
        <VlIconButton
          icon="panel-left"
          size="sm"
          tone="primary"
          :active="leftShown"
          title="显示/隐藏左侧面板 (Ctrl+B)"
          @click="toggleLeftPanel"
        />
        <VlIconButton
          icon="panel-right"
          size="sm"
          tone="secondary"
          :active="rightShown"
          title="显示/隐藏右侧大纲 (Ctrl+Shift+B)"
          @click="toggleRightPanel"
        />
      </template>
    </VlTitleBar>

    <VlSplitPane
      :left-visible="leftShown"
      :right-visible="rightShown"
      :left-width="leftWidth"
      :right-width="rightWidth"
      :dual-mode="isDual"
      :dual-side-ratio="dualSideRatio"
      @update:left-width="setLeftWidth"
      @update:right-width="setRightWidth"
      @update:dual-side-ratio="setDualSideRatio"
    >
      <template #activity>
        <VlActivityBar
          :items="topActivityItems"
          :bottom-items="bottomActivityItems"
          :model-value="activitySection"
          :active-visible="leftShown"
          @select="onActivitySelect"
        />
      </template>

      <template #left>
        <VpSidebarPanel />
      </template>

      <template #center>
        <VlTabBar
          v-if="themeCfg.enableTabs !== false"
          :tabs="openTabs"
          :active-id="currentPath"
          @select="openPath"
          @close="closeTab"
        >
          <template v-if="openTabs.length > 1" #actions>
            <VlButton size="xs" shape="pill" @click="closeOtherTabs(currentPath)">
              清理标签
            </VlButton>
          </template>
        </VlTabBar>

        <VlBreadcrumb
          :items="breadcrumbItems"
          @navigate="(item) => item.to && openPath(item.to)"
        >
          <template #trailing>
            <span v-if="currentPost?.wordCount" class="doc-stat">
              {{ currentPost.wordCount.toLocaleString() }} 字 · 约 {{ currentPost.readingMinutes ?? 3 }} 分钟
            </span>
            <VlSegmentedControl
              v-if="layoutKind === 'doc'"
              :model-value="widthPreset"
              :options="widthOptions"
              size="sm"
              surface="surface"
              aria-label="版心宽度"
              @update:model-value="changeWidthPreset"
            />
          </template>
        </VlBreadcrumb>

        <VlProgress v-if="layoutKind === 'doc'" :value="readingProgress" :height="3" />

        <VlScrollArea
          ref="scrollRef"
          class="center-scroll"
          :class="{ 'vt-width-target': isWidthMorphing }"
          @scroll="handleCanvasScroll"
        >
          <div
            class="center-canvas"
            :style="{
              maxWidth: canvasMaxWidth,
              '--reader-font-size': `${fontSize}px`,
              '--reader-line-height': `${lineHeight}`,
            }"
          >
            <VpBlogHome v-if="layoutKind === 'home'">
              <template #home-hero-after>
                <slot name="home-hero-after" />
              </template>
            </VpBlogHome>
            <VpBlogArchive v-else-if="layoutKind === 'archive'" />
            <VpNotFound v-else-if="layoutKind === '404'" />
            <article v-else class="blog-doc-article">
              <slot name="doc-before" />
              <VpBlogPostHeader />
              <div class="vp-doc vl-prose" :class="`font-${fontFamily}`">
                <Content />
              </div>
              <slot name="doc-after" />

              <!-- Prev / Next Post Pager -->
              <nav
                v-if="adjacentPosts.prev || adjacentPosts.next"
                class="post-pager shape-rect"
                aria-label="上下篇导航"
              >
                <button
                  v-if="adjacentPosts.prev"
                  type="button"
                  class="pager-btn shape-pill"
                  @click="openPath(adjacentPosts.prev.url)"
                >
                  <VlIcon name="arrow-left" :size="14" />
                  <span class="pager-text">
                    <small>上一篇</small>
                    <strong>{{ adjacentPosts.prev.title }}</strong>
                  </span>
                </button>
                <div v-else />

                <button
                  v-if="adjacentPosts.next"
                  type="button"
                  class="pager-btn shape-pill"
                  @click="openPath(adjacentPosts.next.url)"
                >
                  <span class="pager-text align-right">
                    <small>下一篇</small>
                    <strong>{{ adjacentPosts.next.title }}</strong>
                  </span>
                  <VlIcon name="arrow-right" :size="14" />
                </button>
              </nav>
            </article>
          </div>
        </VlScrollArea>
      </template>

      <template #right>
        <VpRightOutline @jump-heading="jumpToHeading">
          <template #right-panel-after>
            <slot name="right-panel-after" />
          </template>
        </VpRightOutline>
      </template>
    </VlSplitPane>

    <VlStatusBar :brand="themeCfg.brandTitle ?? site.title">
      <template #left>
        <VlBadge tone="secondary" size="xs">{{ posts.length }} 篇文章</VlBadge>
        <span class="status-mono">{{ currentPath }}</span>
        <span v-if="themeCfg.footerNote" class="status-muted">{{ themeCfg.footerNote }}</span>
      </template>
      <template #right>
        <VlBadge v-if="layoutKind === 'doc'" tone="primary" size="xs">
          进度 {{ Math.round(readingProgress) }}%
        </VlBadge>
        <span class="status-muted">{{ fontSize }}px</span>
        <span class="status-theme">
          <span class="status-dot shape-circle" />
          {{ resolvedTheme === 'light' ? `亮色 ${activeLightBgHex}` : `暗色 ${activeDarkBgHex}` }}
        </span>
      </template>
    </VlStatusBar>

    <VlBackTop v-if="desktopVp" :target="desktopVp" :bottom-offset="42" />
  </div>

  <VlCommandPalette
    v-model:open="cmdPaletteOpen"
    :items="commandItems"
    placeholder="搜索文章标题、标签、正文或切换主题 (支持正则)…"
    enable-hotkey
    @select="onCommandSelect"
  />
  <VlToast />
</template>

<style scoped>
.vp-workbench-shell {
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--bg-base);
}

.mobile-drawer-panel {
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.mobile-stage-host {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.mobile-tb-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.center-scroll {
  flex: 1;
  min-height: 0;
  background-color: var(--bg-base);
}

.center-scroll.vt-width-target {
  view-transition-name: reader-column;
}

.center-canvas {
  width: 100%;
  margin: 0 auto;
  padding: 28px 32px 84px 32px;
}

.center-canvas.mobile {
  padding: 16px 14px calc(48px + var(--vl-safe-bottom, env(safe-area-inset-bottom, 0px))) 14px;
}

.doc-stat {
  font-size: var(--ui-font-sm);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.post-pager {
  margin-top: 48px;
  padding-top: 24px;
  border-top: 1px solid var(--divider-hairline);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.post-pager.mobile {
  margin-top: 32px;
  padding-top: 18px;
  flex-direction: column;
  align-items: stretch;
}

.post-pager.mobile .pager-btn {
  max-width: 100%;
  justify-content: space-between;
}

.pager-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  background-color: var(--bg-surface);
  color: var(--text-primary);
  max-width: 48%;
  transition: background-color 0.2s var(--ease-nonlinear), color 0.2s var(--ease-nonlinear);
}

.pager-btn:hover {
  background-color: var(--accent-primary);
  color: var(--accent-primary-ink);
}

.pager-btn:hover small {
  color: var(--accent-primary-ink);
  opacity: 0.85;
}

.pager-text {
  display: flex;
  flex-direction: column;
  text-align: left;
  min-width: 0;
}

.pager-text.align-right {
  text-align: right;
}

.pager-text small {
  font-size: var(--ui-font-xs);
  color: var(--text-muted);
  font-weight: 700;
}

.pager-text strong {
  font-size: var(--ui-font-md);
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-mono {
  font-family: var(--font-mono);
  color: var(--text-secondary);
}

.status-muted {
  color: var(--text-muted);
}

.status-theme {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.status-dot {
  width: 7px;
  height: 7px;
  background-color: var(--accent-primary);
}
</style>
