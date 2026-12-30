export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

const COMPACT_WIDTH_THRESHOLD = 304

let scriptLoadPromise = null

export function resolveTurnstileSiteKey(explicitSiteKey, env = import.meta.env) {
  const candidate =
    explicitSiteKey ||
    env?.QCLI_TURNSTILE_SITE_KEY ||
    env?.VITE_TURNSTILE_SITE_KEY ||
    ''

  return typeof candidate === 'string' ? candidate.trim() : ''
}

export function resolveTurnstileWidgetSize(containerWidth) {
  if (
    typeof containerWidth === 'number' &&
    Number.isFinite(containerWidth) &&
    containerWidth > 0 &&
    containerWidth < COMPACT_WIDTH_THRESHOLD
  ) {
    return 'compact'
  }

  return 'flexible'
}

export function resetTurnstileScriptLoader() {
  scriptLoadPromise = null
}

export function loadTurnstileScript() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new Error('Cloudflare Turnstile hanya dapat dimuat di browser.')
    )
  }

  if (window.turnstile && typeof window.turnstile.render === 'function') {
    return Promise.resolve(window.turnstile)
  }

  if (scriptLoadPromise) {
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[data-cf-turnstile="true"]'
    )

    if (existingScript) {
      existingScript.remove()
    }

    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT_URL
    script.async = true
    script.defer = true
    script.dataset.cfTurnstile = 'true'

    script.addEventListener('load', () => {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        resolve(window.turnstile)
        return
      }
      scriptLoadPromise = null
      reject(
        new Error('Script Cloudflare Turnstile dimuat tetapi API tidak tersedia.')
      )
    })

    script.addEventListener('error', () => {
      scriptLoadPromise = null
      script.remove()
      reject(
        new Error(
          'Gagal memuat verifikasi keamanan. Periksa koneksi internet Anda.'
        )
      )
    })

    document.head.appendChild(script)
  })

  return scriptLoadPromise
}
