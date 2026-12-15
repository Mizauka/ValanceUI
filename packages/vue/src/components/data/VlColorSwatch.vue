<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useThemeMode } from '../../composables/useThemeMode'
import { useToast } from '../../composables/useToast'
import { useLocale } from '../../composables/useLocale'
import { normalizeHex, pickInkForBackground } from '../../styles/colorEngine'

const props = defineProps<{
  name: string
  token?: string
  hex?: string
  description?: string
}>()

const emit = defineEmits<{
  (e: 'copied', payload: { token?: string; hex: string }): void
}>()

const { resolvedTheme, accentScheme } = useThemeMode()
const toast = useToast()
const { messages } = useLocale()

const swatchRef = ref<HTMLElement | null>(null)
const computedHex = ref('')

const resolvedHex = computed(() => {
  if (props.hex) return normalizeHex(props.hex)
  return computedHex.value
})

const blockStyle = computed(() => {
  if (props.hex) {
    const norm = normalizeHex(props.hex)
    return {
      backgroundColor: norm,
      color: pickInkForBackground(norm),
    }
  }
  return {
    backgroundColor: props.token ? `var(${props.token})` : 'var(--bg-chip)',
  }
})

function readColor() {
  if (props.hex) {
    computedHex.value = normalizeHex(props.hex)
    return
  }
  if (typeof window === 'undefined' || !swatchRef.value) return
  const rgb = window.getComputedStyle(swatchRef.value).backgroundColor
  const m = rgb.match(/\d+/g)
  if (m && m.length >= 3) {
    const r = Number(m[0]).toString(16).padStart(2, '0')
    const g = Number(m[1]).toString(16).padStart(2, '0')
    const b = Number(m[2]).toString(16).padStart(2, '0')
    computedHex.value = `#${r}${g}${b}`.toUpperCase()
  } else {
    computedHex.value = rgb
  }
}

async function copyToken() {
  const val = props.token ? `var(${props.token})` : resolvedHex.value
  try {
    await navigator.clipboard?.writeText(val)
    toast.success(messages.value.colorSwatch.copied(val, resolvedHex.value))
  } catch {
    toast.info(`${val} · ${resolvedHex.value}`)
  }
  emit('copied', { token: props.token, hex: resolvedHex.value })
}

onMounted(() => {
  readColor()
})

watch([resolvedTheme, accentScheme, () => props.hex, () => props.token], () => {
  setTimeout(readColor, 30)
})
</script>

<template>
  <button type="button" class="vl-swatch-card shape-rect" @click="copyToken">
    <span
      ref="swatchRef"
      class="vl-swatch-block shape-rect"
      :style="blockStyle"
    />
    <span class="vl-swatch-meta">
      <strong class="vl-swatch-name">{{ name }}</strong>
      <code v-if="token" class="vl-swatch-token">{{ token }}</code>
      <span class="vl-swatch-hex">{{ resolvedHex || '—' }}</span>
      <span v-if="description" class="vl-swatch-desc">{{ description }}</span>
    </span>
  </button>
</template>

<style scoped>
.vl-swatch-card {
  display: flex;
  flex-direction: column;
  text-align: left;
  background-color: var(--bg-surface);
  border: 1px solid var(--divider-hairline);
  overflow: hidden;
  transition: border-color 0.18s var(--ease-nonlinear), background-color 0.18s var(--ease-nonlinear);
}

.vl-swatch-card:hover {
  border-color: var(--accent-primary);
  background-color: var(--bg-elevated);
}

.vl-swatch-block {
  width: 100%;
  height: 52px;
  border-bottom: 1px solid var(--divider-hairline);
}

.vl-swatch-meta {
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.vl-swatch-name {
  font-size: var(--ui-font-md);
  font-weight: 800;
  color: var(--text-primary);
}

.vl-swatch-token {
  font-family: var(--font-mono);
  font-size: var(--ui-font-xs);
  color: var(--accent-primary-text);
}

.vl-swatch-hex {
  font-family: var(--font-mono);
  font-size: var(--ui-font-xs);
  font-weight: 700;
  color: var(--text-muted);
}

.vl-swatch-desc {
  font-size: var(--ui-font-xs);
  color: var(--text-secondary);
  margin-top: 2px;
}
</style>
