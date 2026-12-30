import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  TURNSTILE_SCRIPT_URL,
  resolveTurnstileSiteKey,
  resolveTurnstileWidgetSize,
  loadTurnstileScript,
  resetTurnstileScriptLoader
} from '../src/services/turnstile.js'

describe('Cloudflare Turnstile frontend utilities', () => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document

  beforeEach(() => {
    resetTurnstileScriptLoader()
  })

  afterEach(() => {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
    resetTurnstileScriptLoader()
  })

  it('resolves site key from explicit prop or QCLI/VITE env variables', () => {
    assert.equal(
      resolveTurnstileSiteKey('  explicit-site-key  ', {
        QCLI_TURNSTILE_SITE_KEY: 'qcli-key'
      }),
      'explicit-site-key'
    )
    assert.equal(
      resolveTurnstileSiteKey('', {
        QCLI_TURNSTILE_SITE_KEY: '  qcli-site-key  '
      }),
      'qcli-site-key'
    )
    assert.equal(
      resolveTurnstileSiteKey('', {
        VITE_TURNSTILE_SITE_KEY: 'vite-site-key'
      }),
      'vite-site-key'
    )
    assert.equal(resolveTurnstileSiteKey('', {}), '')
  })

  it('selects compact widget size on narrow mobile containers and flexible otherwise', () => {
    assert.equal(resolveTurnstileWidgetSize(280), 'compact')
    assert.equal(resolveTurnstileWidgetSize(303), 'compact')
    assert.equal(resolveTurnstileWidgetSize(304), 'flexible')
    assert.equal(resolveTurnstileWidgetSize(412), 'flexible')
    assert.equal(resolveTurnstileWidgetSize(0), 'flexible')
    assert.equal(resolveTurnstileWidgetSize(undefined), 'flexible')
  })

  it('returns existing window.turnstile without injecting duplicate script tags', async () => {
    const fakeTurnstile = { render: () => 'widget-1', reset: () => {} }
    let appended = false

    globalThis.window = { turnstile: fakeTurnstile }
    globalThis.document = {
      querySelector: () => null,
      head: {
        appendChild: () => {
          appended = true
        }
      }
    }

    const api = await loadTurnstileScript()
    assert.equal(api, fakeTurnstile)
    assert.equal(appended, false)
  })

  it('injects explicit-render Turnstile script and allows retry after load error', async () => {
    const scripts = []
    const listeners = new Map()
    const fakeTurnstile = { render: () => 'widget-2', reset: () => {} }

    globalThis.window = {}
    globalThis.document = {
      querySelector: () => scripts.at(-1) || null,
      createElement: () => {
        const el = {
          src: '',
          async: false,
          defer: false,
          dataset: {},
          addEventListener: (event, handler) => {
            listeners.set(event, handler)
          },
          remove: () => {}
        }
        return el
      },
      head: {
        appendChild: el => {
          scripts.push(el)
        }
      }
    }

    const failedPromise = loadTurnstileScript()
    assert.equal(scripts.length, 1)
    assert.equal(scripts[0].src, TURNSTILE_SCRIPT_URL)
    assert.equal(scripts[0].async, true)
    assert.equal(scripts[0].defer, true)

    listeners.get('error')()
    await assert.rejects(failedPromise, /Gagal memuat verifikasi keamanan/)

    const retryPromise = loadTurnstileScript()
    assert.equal(scripts.length, 2)
    globalThis.window.turnstile = fakeTurnstile
    listeners.get('load')()

    const api = await retryPromise
    assert.equal(api, fakeTurnstile)
  })
})
