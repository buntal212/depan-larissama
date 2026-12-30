<template>
  <div
    ref="wrapperRef"
    class="turnstile-captcha"
    :class="{ 'turnstile-captcha--disabled': disabled }"
  >
    <div v-if="!resolvedSiteKey" class="turnstile-feedback text-negative">
      <q-icon name="error_outline" size="18px" class="q-mr-xs" />
      <span>Verifikasi keamanan belum dikonfigurasi.</span>
    </div>

    <template v-else>
      <div
        v-show="!loadError"
        ref="widgetContainerRef"
        class="turnstile-widget-slot"
        :class="{ 'turnstile-widget-slot--loading': loading }"
      >
        <div
          v-if="loading"
          class="turnstile-loading row items-center justify-center q-gutter-xs text-grey-7"
        >
          <q-spinner size="18px" color="primary" />
          <span class="text-caption">Memuat verifikasi keamanan...</span>
        </div>
      </div>

      <div
        v-if="loadError"
        class="turnstile-error-box column items-center q-gutter-xs"
      >
        <div class="text-caption text-negative text-center">
          {{ loadError }}
        </div>
        <q-btn
          flat
          dense
          no-caps
          size="sm"
          color="primary"
          icon="refresh"
          label="Muat ulang verifikasi"
          :disable="disabled"
          @click="reload"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  loadTurnstileScript,
  resolveTurnstileSiteKey,
  resolveTurnstileWidgetSize
} from '@/services/turnstile.js'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  siteKey: {
    type: String,
    default: ''
  },
  action: {
    type: String,
    default: 'login'
  },
  theme: {
    type: String,
    default: 'light'
  },
  appearance: {
    type: String,
    default: 'always'
  },
  language: {
    type: String,
    default: 'id'
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'verified',
  'expired',
  'error',
  'timeout'
])

const wrapperRef = ref(null)
const widgetContainerRef = ref(null)
const loading = ref(false)
const loadError = ref('')
const widgetId = ref(null)
let isUnmounted = false

const resolvedSiteKey = computed(() => resolveTurnstileSiteKey(props.siteKey))

function clearToken() {
  if (props.modelValue !== '') {
    emit('update:modelValue', '')
  }
}

function removeWidget() {
  if (
    widgetId.value !== null &&
    typeof window !== 'undefined' &&
    window.turnstile &&
    typeof window.turnstile.remove === 'function'
  ) {
    try {
      window.turnstile.remove(widgetId.value)
    } catch {
      // Abaikan jika widget sudah terhapus oleh DOM unmount.
    }
  }
  widgetId.value = null
}

async function renderWidget() {
  if (isUnmounted || !resolvedSiteKey.value || !widgetContainerRef.value) {
    return
  }

  loading.value = true
  loadError.value = ''
  clearToken()
  removeWidget()

  try {
    const turnstile = await loadTurnstileScript()
    if (isUnmounted || !widgetContainerRef.value) {
      return
    }

    const containerWidth =
      wrapperRef.value?.getBoundingClientRect?.().width ??
      window.innerWidth ??
      360
    const size = resolveTurnstileWidgetSize(containerWidth)

    widgetId.value = turnstile.render(widgetContainerRef.value, {
      sitekey: resolvedSiteKey.value,
      action: props.action,
      theme: props.theme,
      appearance: props.appearance,
      language: props.language,
      size,
      'refresh-expired': 'manual',
      callback: token => {
        if (isUnmounted) return
        loadError.value = ''
        emit('update:modelValue', token)
        emit('verified', token)
      },
      'expired-callback': () => {
        if (isUnmounted) return
        clearToken()
        emit('expired')
      },
      'timeout-callback': () => {
        if (isUnmounted) return
        clearToken()
        emit('timeout')
        emit('expired')
      },
      'error-callback': errorCode => {
        if (isUnmounted) return
        clearToken()
        loadError.value =
          'Verifikasi keamanan gagal dimuat. Coba muat ulang verifikasi.'
        emit('error', errorCode)
      },
      'unsupported-callback': () => {
        if (isUnmounted) return
        clearToken()
        loadError.value =
          'Browser tidak mendukung verifikasi keamanan Cloudflare Turnstile.'
        emit('error', 'unsupported')
      }
    })
  } catch (error) {
    if (isUnmounted) return
    clearToken()
    loadError.value =
      error instanceof Error
        ? error.message
        : 'Gagal memuat verifikasi keamanan. Periksa koneksi internet Anda.'
    emit('error', error)
  } finally {
    if (!isUnmounted) {
      loading.value = false
    }
  }
}

function reset() {
  clearToken()
  loadError.value = ''

  if (
    widgetId.value !== null &&
    typeof window !== 'undefined' &&
    window.turnstile &&
    typeof window.turnstile.reset === 'function'
  ) {
    try {
      window.turnstile.reset(widgetId.value)
      return
    } catch {
      // Fallback render ulang jika reset gagal.
    }
  }

  void renderWidget()
}

function reload() {
  void renderWidget()
}

function handleOnline() {
  if (loadError.value) {
    void renderWidget()
  }
}

watch(resolvedSiteKey, () => {
  void renderWidget()
})

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline)
  }
  void renderWidget()
})

onBeforeUnmount(() => {
  isUnmounted = true
  if (typeof window !== 'undefined') {
    window.removeEventListener('online', handleOnline)
  }
  removeWidget()
})

defineExpose({
  reset,
  reload
})
</script>

<style scoped>
.turnstile-captcha {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: visible;
}

.turnstile-captcha--disabled {
  pointer-events: none;
  opacity: 0.72;
}

.turnstile-widget-slot {
  width: 100%;
  min-height: 65px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
}

.turnstile-widget-slot :deep(iframe) {
  max-width: 100%;
}

.turnstile-loading {
  width: 100%;
  min-height: 65px;
  padding: 12px;
  border: 1px solid #d9e2dc;
  border-radius: 8px;
  background: #f9fbf9;
}

.turnstile-error-box {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #f5c2c7;
  border-radius: 8px;
  background: #fff5f5;
}

.turnstile-feedback {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 10px 12px;
  border: 1px solid #f5c2c7;
  border-radius: 8px;
  background: #fff5f5;
  font-size: 12px;
}
</style>
