window.__ModuleLoader__.load({
  id: '@dradai/dsh-web-toolkit-close',
  factory() {
    const NS = 'dsh-web-toolkit-close'
    const STATUS_PATH = '/api/dsh-web-close/status'
    const CLOSE_PATH = '/api/dsh-web-close/close'
    const STYLE_ID = 'dsh-web-toolkit-close-style'
    const ITEM_ATTR = 'data-dsh-web-toolkit-close-item'
    const CONFIRM_ID = 'dsh-web-toolkit-close-confirm'
    const STATUS_ID = 'dsh-web-toolkit-close-status'
    const TOAST_ID = 'dsh-web-toolkit-close-toast'
    const CLOSE_TIMEOUT_MS = 15_000
    const dictionaries = {
      zh: {
        menuLabel: '关闭 DSH Web',
        confirmTitle: '关闭 DSH Web',
        confirmDescription: '将停止 DSH Web 服务并中断当前会话；关闭后需要手动重新启动才能再次访问。',
        confirmCancel: '取消',
        confirmOk: '关闭 DSH Web',
        closing: '正在关闭 DSH Web…',
        closed: 'DSH Web 已关闭，可以关闭此页面。',
        closeFailed: '关闭 DSH Web 失败，请稍后重试',
      },
      en: {
        menuLabel: 'Close DSH Web',
        confirmTitle: 'Close DSH Web',
        confirmDescription: 'This will stop the DSH Web service and interrupt active sessions. You will need to start DSH Web manually before visiting it again.',
        confirmCancel: 'Cancel',
        confirmOk: 'Close DSH Web',
        closing: 'Closing DSH Web…',
        closed: 'DSH Web is closed. You can close this page.',
        closeFailed: 'Close failed. Please try again.',
      },
    }
    const CSS = [
      ".dsh-web-toolkit-close-row { position: relative; }",
      ".dsh-web-toolkit-close-item { display: flex; align-items: center; gap: 6px; width: 100%; min-height: var(--dsh-menu-row-height, 34px); padding: 6px 8px; border: none; border-radius: var(--dsw-radius-md, 8px); background: transparent; cursor: pointer; font-family: inherit; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-primary, inherit); text-align: left; }",
      "@media (hover: hover) { .dsh-web-toolkit-close-item:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }",
      ".dsh-web-toolkit-close-item:focus-visible { background: var(--dsw-alias-interactive-bg-hover); outline: none; }",
      ".dsh-web-toolkit-close-item:disabled { opacity: 0.4; cursor: not-allowed; }",
      ".dsh-web-toolkit-close-icon { display: inline-flex; flex: none; width: 14px; height: 14px; align-items: center; justify-content: center; color: var(--dsw-alias-menu-icon, var(--dsw-alias-label-secondary, currentColor)); }",
      ".dsh-web-toolkit-close-icon svg { display: block; width: 14px; height: 14px; }",
      ".dsh-web-toolkit-close-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }",
      ".dsh-web-toolkit-close-overlay { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0, 0, 0, 0.45); }",
      ".dsh-web-toolkit-close-dialog { width: min(440px, 100%); box-sizing: border-box; padding: 20px 22px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-base, #fff); color: var(--dsw-alias-label-primary); box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25); }",
      ".dsh-web-toolkit-close-dialogTitle { margin: 0 0 10px; font-size: 16px; line-height: 24px; font-weight: 500; }",
      ".dsh-web-toolkit-close-dialogBody { margin: 0 0 18px; font-size: 13px; line-height: 22px; color: var(--dsw-alias-label-secondary); }",
      ".dsh-web-toolkit-close-dialogActions { display: flex; justify-content: flex-end; gap: 8px; }",
      ".dsh-web-toolkit-close-button { flex: none; height: 32px; padding: 0 14px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; line-height: 20px; cursor: pointer; }",
      ".dsh-web-toolkit-close-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }",
      ".dsh-web-toolkit-close-button:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }",
      ".dsh-web-toolkit-close-primary { border-color: transparent; background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); }",
      ".dsh-web-toolkit-close-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }",
      ".dsh-web-toolkit-close-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 2100; max-width: min(420px, calc(100vw - 32px)); box-sizing: border-box; padding: 10px 16px; border: 0.5px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.3)); border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-base, #fff); color: var(--dsw-alias-label-primary, inherit); box-shadow: var(--dsw-elevation-prominent, 0 4px 16px rgba(0,0,0,0.2)); font-size: 13px; line-height: 20px; text-align: center; pointer-events: none; }",
      ".dsh-web-toolkit-close-toast[data-tone=\"error\"] { color: var(--dsw-alias-state-error-primary, #d33); }",
    ].join('\n')
    const CLOSE_ICON = [
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '<path d="M8 2.2v5.2"/>',
      '<path d="M4.7 4.6a5.2 5.2 0 1 0 6.6 0"/>',
      '</svg>',
    ].join('')
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))
    const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()

    function ensureStyle() {
      if (document.getElementById(STYLE_ID)) return
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
    }

    return {
      inject: ['locale'],
      apply(ctx) {
        if (typeof window === 'undefined' || typeof document === 'undefined') return
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'dsh-web-toolkit-close: dictionaries')
        const t = ctx.locale.bind(NS)
        const accountT = ctx.locale.bind('settings.account')
        const label = (key) => {
          const value = t(key)
          if (value !== key) return value
          const fallback = dictionaries.zh[key]
          return fallback === undefined ? key : fallback
        }

        ctx.effect(() => {
          ensureStyle()
          let disposed = false
          let scanTimer = null
          let toastTimer = null
          let closing = false

          function removeToast() { document.getElementById(TOAST_ID)?.remove() }
          function removeConfirm() { document.getElementById(CONFIRM_ID)?.remove() }
          function removeStatus() { document.getElementById(STATUS_ID)?.remove() }
          function closeMenu() {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
          }
          function rowOf(button, menu) {
            let node = button
            while (node.parentElement && node.parentElement !== menu) {
              if (node.parentElement.getAttribute('role') === 'presentation') return node
              node = node.parentElement
            }
            return node
          }

          function showToast(message, error = false) {
            let toast = document.getElementById(TOAST_ID)
            if (!toast) {
              toast = document.createElement('div')
              toast.id = TOAST_ID
              toast.className = 'dsh-web-toolkit-close-toast'
              toast.setAttribute('role', 'status')
              toast.setAttribute('aria-live', 'polite')
              document.body.appendChild(toast)
            }
            toast.dataset.tone = error ? 'error' : 'info'
            toast.textContent = message
          }
          function showErrorToast(message) {
            showToast(message, true)
            clearTimeout(toastTimer)
            toastTimer = setTimeout(removeToast, 5000)
          }

          function createMenuRow(text) {
            const itemRow = document.createElement('div')
            itemRow.className = 'dsh-web-toolkit-close-row'
            itemRow.setAttribute(ITEM_ATTR, 'close')
            const button = document.createElement('button')
            button.type = 'button'
            button.setAttribute('role', 'menuitem')
            button.className = 'dsh-web-toolkit-close-item'
            const icon = document.createElement('span')
            icon.className = 'dsh-web-toolkit-close-icon'
            icon.setAttribute('aria-hidden', 'true')
            icon.innerHTML = CLOSE_ICON
            const labelNode = document.createElement('span')
            labelNode.className = 'dsh-web-toolkit-close-label'
            labelNode.textContent = text
            button.append(icon, labelNode)
            itemRow.appendChild(button)
            return { row: itemRow, button }
          }

          function buildOverlay(id, titleText, bodyText, buttons) {
            const overlay = document.createElement('div')
            overlay.id = id
            overlay.className = 'dsh-web-toolkit-close-overlay'
            overlay.setAttribute('role', 'presentation')
            const dialog = document.createElement('div')
            dialog.className = 'dsh-web-toolkit-close-dialog'
            if (buttons) {
              dialog.setAttribute('role', 'dialog')
              dialog.setAttribute('aria-modal', 'true')
            }
            dialog.setAttribute('aria-label', titleText)
            const title = document.createElement('h3')
            title.className = 'dsh-web-toolkit-close-dialogTitle'
            title.textContent = titleText
            const body = document.createElement('p')
            body.className = 'dsh-web-toolkit-close-dialogBody'
            body.textContent = bodyText
            dialog.append(title, body)
            if (buttons) {
              const actions = document.createElement('div')
              actions.className = 'dsh-web-toolkit-close-dialogActions'
              actions.append(...buttons)
              dialog.appendChild(actions)
            }
            overlay.appendChild(dialog)
            document.body.appendChild(overlay)
            return overlay
          }

          function showConfirm() {
            removeConfirm()
            const cancel = document.createElement('button')
            cancel.type = 'button'
            cancel.className = 'dsh-web-toolkit-close-button'
            cancel.textContent = label('confirmCancel')
            cancel.addEventListener('click', removeConfirm)
            const ok = document.createElement('button')
            ok.type = 'button'
            ok.className = 'dsh-web-toolkit-close-button dsh-web-toolkit-close-primary'
            ok.textContent = label('confirmOk')
            ok.addEventListener('click', () => { removeConfirm(); void confirmClose() })
            const overlay = buildOverlay(CONFIRM_ID, label('confirmTitle'), label('confirmDescription'), [cancel, ok])
            overlay.addEventListener('click', (event) => { if (event.target === overlay) removeConfirm() })
            cancel.focus()
          }

          function showStatus(message) {
            removeStatus()
            const overlay = buildOverlay(STATUS_ID, label('confirmTitle'), message, null)
            overlay.setAttribute('role', 'status')
            overlay.setAttribute('aria-live', 'polite')
          }

          async function confirmClose() {
            if (closing) return
            closing = true
            closeMenu()
            showStatus(label('closing'))
            try {
              const response = await fetch(CLOSE_PATH, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: '{}',
                credentials: 'same-origin',
                cache: 'no-store',
              })
              const data = await response.json().catch(() => null)
              if (!response.ok || !data?.ok) throw new Error('close request failed: HTTP ' + response.status)
            } catch (error) {
              console.error('[dsh-web-toolkit-close] close request failed', error)
              closing = false
              removeStatus()
              showErrorToast(label('closeFailed'))
              return
            }
            const deadline = Date.now() + CLOSE_TIMEOUT_MS
            let failures = 0
            while (!disposed && Date.now() < deadline) {
              await sleep(500)
              if (disposed) return
              let alive = false
              try {
                const response = await fetch(STATUS_PATH, { headers: { accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' })
                alive = response.ok
              } catch { alive = false }
              if (!alive) {
                failures += 1
                if (failures >= 2) { showStatus(label('closed')); return }
              } else {
                failures = 0
              }
            }
            if (disposed) return
            closing = false
            removeStatus()
            showErrorToast(label('closeFailed'))
          }

          function scan() {
            if (disposed) return
            const contactLabel = normalize(accountT('contactUs'))
            if (contactLabel === '' || contactLabel === 'contactUs') return
            const signLabels = new Set([normalize(accountT('signOut')), normalize(accountT('signIn'))])
            for (const menu of document.querySelectorAll('[role="menu"]')) {
              if (!(menu instanceof HTMLElement)) continue
              if (menu.querySelector('[' + ITEM_ATTR + ']')) continue
              const buttons = Array.from(menu.querySelectorAll('button[role="menuitem"]'))
              if (buttons.length < 2) continue
              const labels = buttons.map(button => normalize(button.textContent))
              if (!labels.includes(contactLabel)) continue
              const signButton = buttons.find(button => signLabels.has(normalize(button.textContent)))
              if (!signButton) continue
              const signRow = rowOf(signButton, menu)
              if (!signRow.parentElement) continue
              const { row: newRow, button } = createMenuRow(label('menuLabel'))
              button.addEventListener('click', (event) => {
                event.preventDefault()
                event.stopPropagation()
                closeMenu()
                showConfirm()
              })
              signRow.parentElement.insertBefore(newRow, signRow.nextSibling)
            }
          }

          function scheduleScan() {
            if (disposed || scanTimer !== null) return
            scanTimer = setTimeout(() => { scanTimer = null; scan() }, 0)
          }

          const observer = new MutationObserver(scheduleScan)
          observer.observe(document.documentElement, { childList: true, subtree: true })
          if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleScan, { once: true })
          scheduleScan()

          return () => {
            disposed = true
            observer.disconnect()
            if (scanTimer !== null) clearTimeout(scanTimer)
            clearTimeout(toastTimer)
            for (const item of document.querySelectorAll('[' + ITEM_ATTR + ']')) item.remove()
            removeConfirm()
            removeStatus()
            removeToast()
            document.getElementById(STYLE_ID)?.remove()
          }
        }, 'dsh-web-toolkit-close: account menu item')
      },
    }
  },
})
