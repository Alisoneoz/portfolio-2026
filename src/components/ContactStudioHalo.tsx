import { useEffect, useRef } from 'react'
import type { CSSProperties, RefObject } from 'react'

interface ContactStudioHaloProps {
  isDark: boolean
  paused: boolean
  containerRef: RefObject<HTMLDivElement | null>
}

/**
 * Serene pastel/twilight ambient mist paired with a smoothly damped, frosted-vellum
 * studio spotlight that glides softly behind the cursor. Zero WebGL overhead,
 * respects Pause/Play, IntersectionObserver visibility, and prefers-reduced-motion.
 */
export default function ContactStudioHalo({
  isDark,
  paused,
  containerRef,
}: ContactStudioHaloProps) {
  const glowRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  useEffect(() => {
    const container = containerRef.current
    const glow = glowRef.current
    if (!container || !glow) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let rafId: number | null = null
    let isVisible = false
    let hovered = false

    const target = { x: 50, y: 42 }
    const current = { x: 50, y: 42 }
    let hoverMix = 0
    let lastTs = performance.now()

    const applyVars = () => {
      glow.style.setProperty('--halo-x', `${current.x.toFixed(2)}%`)
      glow.style.setProperty('--halo-y', `${current.y.toFixed(2)}%`)
      glow.style.setProperty('--halo-boost', hoverMix.toFixed(3))
    }
    applyVars()

    const tick = (now: number) => {
      rafId = null
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000))
      lastTs = now

      if (!pausedRef.current && !reducedMotion.matches) {
        const alpha = 1 - Math.exp(-3.6 * dt)
        current.x += (target.x - current.x) * alpha
        current.y += (target.y - current.y) * alpha
        const targetBoost = hovered ? 1 : 0
        hoverMix += (targetBoost - hoverMix) * (1 - Math.exp(-4.0 * dt))
        applyVars()

        const stillMoving =
          Math.abs(target.x - current.x) > 0.05 ||
          Math.abs(target.y - current.y) > 0.05 ||
          Math.abs(targetBoost - hoverMix) > 0.005

        if (isVisible && !document.hidden && stillMoving) {
          rafId = window.requestAnimationFrame(tick)
        }
      }
    }

    const ensureLoop = () => {
      if (
        rafId === null &&
        isVisible &&
        !document.hidden &&
        !pausedRef.current &&
        !reducedMotion.matches
      ) {
        lastTs = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      hovered = true
      target.x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100))
      target.y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100))
      ensureLoop()
    }

    const onPointerLeave = () => {
      hovered = false
      target.x = 50
      target.y = 42
      ensureLoop()
    }

    container.addEventListener('pointermove', onPointerMove, { passive: true })
    container.addEventListener('pointerleave', onPointerLeave, { passive: true })

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting)
        if (!isVisible && rafId !== null) {
          window.cancelAnimationFrame(rafId)
          rafId = null
        } else if (isVisible) {
          ensureLoop()
        }
      },
      { threshold: 0.01 },
    )
    io.observe(container)

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      io.disconnect()
    }
  }, [containerRef])

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
      {/* Clean ambient pastel/twilight mist */}
      <div
        className="absolute -inset-[12%]"
        style={{ '--contact-play-state': paused ? 'paused' : 'running' } as CSSProperties}
      >
        <div className="absolute inset-0 [background:radial-gradient(ellipse_at_20%_24%,var(--sky-lilac),transparent_54%),radial-gradient(ellipse_at_78%_72%,var(--sky-blush),transparent_50%)] motion-safe:animate-[contact-glow_15s_ease-in-out_infinite_alternate] motion-safe:[animation-play-state:var(--contact-play-state)]" />
        <div className="absolute inset-0 [background:radial-gradient(ellipse_at_80%_20%,var(--sky-periwinkle),transparent_50%),radial-gradient(ellipse_at_22%_82%,var(--sky-warmth),transparent_50%)] motion-safe:animate-[contact-glow_20s_ease-in-out_infinite_alternate-reverse] motion-safe:[animation-play-state:var(--contact-play-state)]" />
      </div>

      {/* Smooth cursor-reactive frosted studio lamp halo */}
      <div
        ref={glowRef}
        className="absolute inset-0 transition-opacity duration-500"
        style={
          {
            '--halo-x': '50%',
            '--halo-y': '42%',
            '--halo-boost': '0',
            backgroundImage: isDark
              ? 'radial-gradient(520px circle at var(--halo-x) var(--halo-y), rgba(169,150,255,0.34) 0%, rgba(224,108,159,0.18) 38%, rgba(253,226,210,0.06) 62%, transparent 78%)'
              : 'radial-gradient(520px circle at var(--halo-x) var(--halo-y), rgba(255,250,247,0.92) 0%, rgba(216,180,254,0.42) 34%, rgba(251,207,232,0.28) 58%, transparent 80%)',
          } as CSSProperties
        }
      />
    </div>
  )
}
