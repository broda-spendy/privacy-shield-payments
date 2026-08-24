/**
 * SessionTimeoutModal — Issue #100
 *
 * Warning modal shown after prolonged user inactivity (default 15 minutes)
 * prompting the user to stay signed in or lock the wallet.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import styles from './SessionTimeoutModal.module.css'

export interface SessionTimeoutModalProps {
  /** Inactivity threshold in milliseconds before the warning opens. Default: 15 minutes. */
  timeoutMs?: number
  /** Whether the inactivity listener is armed. Default: true. */
  enabled?: boolean
  /** Called when the user chooses to stay active / dismiss the warning. */
  onStayActive?: () => void
  /** Called when the user chooses to lock the wallet / end the session. */
  onLockWallet?: () => void
}

const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000
const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'wheel',
]

export const SessionTimeoutModal: React.FC<SessionTimeoutModalProps> = ({
  timeoutMs = DEFAULT_TIMEOUT_MS,
  enabled = true,
  onStayActive,
  onLockWallet,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const armTimer = useCallback(() => {
    clearTimer()
    if (!enabled || isOpen) return
    timerRef.current = setTimeout(() => {
      setIsOpen(true)
    }, timeoutMs)
  }, [clearTimer, enabled, isOpen, timeoutMs])

  useEffect(() => {
    if (!enabled) {
      clearTimer()
      setIsOpen(false)
      return
    }

    const onActivity = () => {
      if (!isOpen) armTimer()
    }

    armTimer()
    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, onActivity, { passive: true })
    }
    return () => {
      clearTimer()
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, onActivity)
      }
    }
  }, [armTimer, clearTimer, enabled, isOpen])

  const handleStayActive = () => {
    setIsOpen(false)
    onStayActive?.()
  }

  const handleLockWallet = () => {
    setIsOpen(false)
    onLockWallet?.()
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) handleStayActive()
  }

  if (!isOpen) return null

  const minutes = Math.round(timeoutMs / 60000)

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-timeout-title"
      >
        <div className={styles.header}>
          <h2 className={styles.title} id="session-timeout-title">
            Session inactivity warning
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleStayActive}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p className={styles.body}>
          No activity detected for about {minutes} minute{minutes === 1 ? '' : 's'}.
          Stay signed in to continue, or lock your wallet for security.
        </p>

        <div className={styles.warning}>
          <span>⚠️</span>
          <span>
            An unlocked wallet on an unattended device can be used by anyone with access
            to this browser session.
          </span>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.secondaryBtn} onClick={handleLockWallet}>
            Lock wallet
          </button>
          <button type="button" className={styles.primaryBtn} onClick={handleStayActive}>
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  )
}

export default SessionTimeoutModal
