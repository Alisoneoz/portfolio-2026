import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, MouseEvent, PointerEvent, ReactNode } from 'react'
import SunsetPearlCanvas from './components/SunsetPearlCanvas'
import { projects } from './projects'
import type { Project } from './projects'

const email = 'alisonestephanyoz@gmail.com'
const shell = 'mx-auto w-full max-w-[1352px] px-6 sm:px-10 lg:px-[58px]'
const heading = 'font-heading text-[clamp(2.2rem,5.7vw,5.75rem)] font-normal leading-tight'
const accent = 'font-pixelify font-medium text-violetink not-italic'
const buttonFeedback = 'motion-safe:transition-[background-position,background-color,border-color,box-shadow,color,translate,scale] motion-safe:duration-250 motion-safe:ease-out motion-safe:active:scale-[.97]'
const buttonLift = `${buttonFeedback} motion-safe:hover:-translate-y-0.5 motion-safe:focus-visible:-translate-y-0.5 motion-safe:active:translate-y-0`
const primary = `${buttonLift} inline-flex min-h-11 items-center justify-center gap-3 rounded-full border border-periwinkle bg-periwinkle-deep bg-linear-to-b from-periwinkle-light to-periwinkle-deep bg-size-[100%_180%] bg-top px-5 text-sm font-semibold text-[#fefcff] shadow-[0_4px_16px_#8b7cf64d,inset_0_1px_0_#e0d9ff55] hover:bg-bottom hover:shadow-[0_8px_23px_#8b7cf680,inset_0_1px_0_#e0d9ff7a] focus-visible:bg-bottom motion-safe:[&>svg]:transition-transform motion-safe:hover:[&>svg]:translate-x-0.5`
const outline = `${buttonLift} inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-panel/90 bg-panel/65 px-5 text-sm font-semibold shadow-[0_3px_14px_#8b7cf626] backdrop-blur-md hover:border-periwinkle/65 hover:bg-panel hover:text-violetink hover:shadow-[0_7px_20px_#8b7cf64d] focus-visible:border-periwinkle/65 focus-visible:text-violetink motion-safe:[&>svg]:transition-transform motion-safe:hover:[&>svg]:translate-y-0.5`
const iconButtonFeedback = `${buttonFeedback} hover:border-periwinkle/75 hover:bg-panel hover:shadow-[0_3px_14px_#8b7cf645] motion-safe:hover:scale-105`
const watercolor = { '--watercolor': `url("${import.meta.env.BASE_URL}images/watercolor.webp")` } as CSSProperties
const twilight = { '--watercolor': `url("${import.meta.env.BASE_URL}images/twilight-watercolor.webp")` } as CSSProperties
const navLinks = [['work', 'Work'], ['services', 'Services'], ['about', 'About'], ['contact', 'Contact']] as const

function useTextAnimation(animate: (element: HTMLElement) => Animation[]) {
  const text = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const element = text.current
    if (!element) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const trigger = element.closest('a') ?? element
    let sweep: Animation[] = []

    const play = () => {
      if (motion.matches || sweep.some(animation => animation.pending || animation.playState === 'running')) return
      sweep = animate(element)
    }

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .6) || motion.matches) return
      play()
      observer.disconnect()
    }, { threshold: .6 })
    observer.observe(element)

    function onPointerEnter(event: globalThis.PointerEvent) {
      if (event.pointerType !== 'touch') play()
    }
    function onFocus() {
      if (trigger.matches(':focus-visible')) play()
    }
    function onMotionChange() {
      if (motion.matches) sweep.forEach(animation => animation.cancel())
    }

    trigger.addEventListener('pointerenter', onPointerEnter)
    trigger.addEventListener('focus', onFocus)
    motion.addEventListener('change', onMotionChange)
    return () => {
      observer.disconnect()
      trigger.removeEventListener('pointerenter', onPointerEnter)
      trigger.removeEventListener('focus', onFocus)
      motion.removeEventListener('change', onMotionChange)
      sweep.forEach(animation => animation.cancel())
    }
  }, [animate])

  return text
}

function animatePixelText(element: HTMLElement) {
  return Array.from(element.querySelectorAll<HTMLElement>('[data-pixel-glyph]'), (glyph, index) => glyph.animate([
    { transform: 'translateY(0)', textShadow: 'none', offset: 0 },
    { transform: 'translateY(-.16em)', textShadow: '.08em .08em 0 color-mix(in srgb, var(--color-periwinkle) 44%, transparent)', offset: .32 },
    { transform: 'translateY(.035em)', textShadow: '-.04em .035em 0 color-mix(in srgb, var(--color-periwinkle) 24%, transparent)', offset: .66 },
    { transform: 'translateY(0)', textShadow: 'none', offset: 1 },
  ], { duration: 420, delay: index * 24, easing: 'steps(7, end)' }))
}

function PixelText({ children, className, as: Tag = 'span' }: { children: string; className?: string; as?: 'span' | 'em' }) {
  const text = useTextAnimation(animatePixelText)
  return <Tag ref={element => { text.current = element }} className={className}>
    <span className="sr-only select-none">{children}</span>
    <span aria-hidden="true">{children.split(/(\s+)/).map((word, index) =>
      /^\s+$/.test(word) ? word : <span key={index} className="inline-block">{Array.from(word, (letter, position) =>
        <span key={position} data-pixel-glyph="" className="inline-block">{letter}</span>,
      )}</span>,
    )}</span>
  </Tag>
}

function animateSignature(element: HTMLElement) {
  const flourish = element.querySelector<HTMLElement>('[data-signature-flourish]')
  const stroke = flourish?.querySelector('path')
  const spark = flourish?.querySelector('[data-signature-spark]')
  if (!flourish || !stroke || !spark) return []

  return [
    flourish.animate([
      { opacity: 1 },
      { opacity: 1, offset: .76 },
      { opacity: 'var(--signature-rest, 0)' },
    ], { duration: 1350, easing: 'ease-out' }),
    stroke.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: 640, easing: 'cubic-bezier(.28,.15,.3,1)',
    }),
    spark.animate([
      { opacity: 0, color: '#df8eab', transform: 'scale(.2) rotate(-25deg)' },
      { opacity: 1, color: '#ffe1a1', transform: 'scale(1.35) rotate(10deg)', offset: .54 },
      { opacity: 1, color: '#fff9e9', transform: 'scale(1) rotate(0deg)' },
    ], { delay: 450, duration: 360, fill: 'backwards', easing: 'ease-out' }),
  ]
}

function Signature({ className, as: Tag = 'span' }: { className?: string; as?: 'span' | 'em' }) {
  const text = useTextAnimation(animateSignature)
  const pearlGradient = useId()
  return <Tag ref={element => { text.current = element }} className={`group/signature font-parisienne whitespace-nowrap text-violetink ${className ?? ''}`}>
    <span className="relative inline-block">
      Estephany
      <span data-signature-flourish="" aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[.87em] block h-[.36em] opacity-(--signature-rest) [--signature-rest:0] group-hover/signature:[--signature-rest:1] group-hover:[--signature-rest:1] group-focus-visible:[--signature-rest:1]">
        <svg viewBox="0 0 220 28" preserveAspectRatio="none" fill="none" className="block size-full overflow-visible drop-shadow-[0_1px_1px_#9e477874] drop-shadow-[0_0_4px_#ffc3cda6]">
          <defs>
            <linearGradient id={pearlGradient} x1="0%" y1="65%" x2="100%" y2="30%">
              <stop stopColor="#a75089" />
              <stop offset=".24" stopColor="#df8eab" />
              <stop offset=".43" stopColor="#edb67d" />
              <stop offset=".52" stopColor="#fff7e6" />
              <stop offset=".62" stopColor="#ffc7d6" />
              <stop offset=".81" stopColor="#c78fdb" />
              <stop offset="1" stopColor="#b15b9b" />
            </linearGradient>
          </defs>
          <path d="M4 22C49 6 83 5 118 11s68 10 93-7" pathLength="1" stroke={`url(#${pearlGradient})`} strokeWidth="4.4" strokeLinecap="round" strokeDasharray="1" />
        </svg>
        <span data-signature-spark="" className="absolute -top-[.08em] right-0 grid size-[.23em] place-items-center text-[#fff9e9] [filter:drop-shadow(0_0_1px_#ad5675)_drop-shadow(0_0_4px_#ffbb55)]"><Spark className="size-full" /></span>
      </span>
    </span>
  </Tag>
}

function Icon({ name = 'arrow', size = 19 }: { name?: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    arrow: <path d="M3 12h17m-6-6 6 6-6 6" />,
    diagonal: <path d="M6 18 18 6M7 6h11v11" />,
    down: <path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4" />,
    sun: <><circle cx="12" cy="12" r="3.5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
    moon: <path d="M20.8 15.2A9 9 0 0 1 8.8 3.2a9 9 0 1 0 12 12Z" />,
    plus: <path d="M4 12h16m-8-8v16" />,
    minus: <path d="M4 12h16" />,
    close: <path d="m5 5 14 14M19 5 5 19" />,
    pause: <path d="M9 5v14m6-14v14" />,
    play: <path d="m9 5 11 7-11 7Z" />,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function Spark({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" className={className}><path d="M20 0c0 13.4 6.6 20 20 20-13.4 0-20 6.6-20 20C20 26.6 13.4 20 0 20 13.4 20 20 13.4 20 0Z" fill="currentColor"/></svg>
}

const services = [
  { title: 'Full-Stack / AI Rescues', note: 'Debugging & development', body: 'If your React app or AI-built prototype has stalled, I can trace what broke, fix the underlying issues, and help you get a stable version out the door.' },
  { title: 'Automations', note: 'n8n / Zapier', body: 'I connect the tools your team already uses. That could mean routing leads, syncing records, or keeping Stripe events and customer emails in step.' },
  { title: 'WordPress / WooCommerce', note: 'Websites & online stores', body: 'I build and maintain WordPress sites and WooCommerce stores: custom themes, PHP integrations, faster pages, and checkout flows that are easy to use.' },
  { title: 'Squarespace / Wix', note: 'Site builds & refinements', body: 'I build clean, responsive sites and refine existing ones with custom CSS or JavaScript when the built-in tools fall short.' },
]
const stack = ['React', 'TypeScript', 'Next.js', 'Node.js', 'JavaScript', 'Python', 'Supabase', 'SQL', 'REST APIs', 'Webhooks', 'n8n', 'Zapier', 'AI Workflows', 'Stripe', 'WordPress', 'WooCommerce', 'PHP', 'Wix', 'Squarespace', 'Figma']

function ToolboxMarquee() {
  const [paused, setPaused] = useState(false)
  return <div className="relative overflow-hidden border-y border-periwinkle bg-periwinkle-deep bg-linear-to-b from-periwinkle-light to-periwinkle-deep py-3.5 text-[#fefcff] shadow-[0_6px_28px_#8b7cf645]">
    <p className="sr-only">Toolbox: {stack.join(', ')}</p>
    {/* Equal-length copies keep the -50% reset seamless. */}
    <div aria-hidden="true" className="flex w-max motion-safe:animate-[ticker_76s_linear_infinite] motion-reduce:w-full" style={{ animationPlayState: paused ? 'paused' : 'running' }}>
      {[0, 1].map(copy => <div key={copy} className={`flex shrink-0 items-center ${copy ? 'motion-reduce:hidden' : 'motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center'}`}>
        {stack.map(tool => <span key={tool} className="flex shrink-0 items-center gap-6 pr-6 font-heading text-[26px] tracking-[.025em]"><Spark className="w-3.5 shrink-0" />{tool}</span>)}
      </div>)}
    </div>
    <button type="button" aria-label="Pause toolbox marquee" aria-pressed={paused} title={paused ? 'Resume toolbox marquee' : 'Pause toolbox marquee'} onClick={() => setPaused(value => !value)} className={`${buttonFeedback} absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-current/40 bg-periwinkle-deep hover:border-current/80 hover:bg-periwinkle-light motion-safe:hover:scale-105 motion-reduce:hidden`}>
      <Icon name={paused ? 'play' : 'pause'} size={16} />
    </button>
  </div>
}

// The original SVG overlaps its fills. Separate the visible facets so no duplicate shapes appear when they move.
const brandFacets = [
  { points: '26.72,79.88 106.02,34.38 106.40,70.04 71.73,90 106.57,110.04 106.11,125.86', fill: '#000000', spin: 24 },
  { points: '26.72,79.88 106.11,125.86 26.74,171.30', fill: '#593992', spin: 39 },
  { points: '26.74,171.30 106.11,125.86 106.00,217.08', fill: '#7D50B1', spin: 32 },
  { points: '106.11,125.86 185.21,171.60 106.00,217.08', fill: '#9468C0', spin: 44 },
  { points: '137.99,144.23 151.42,136.83 151.25,151.87', fill: '#424143', spin: 48 },
  { points: '71.73,90 151.26,44.15 150.98,135.63', fill: '#B1CAF7', spin: -32 },
  { points: '151.26,44.15 230.48,90.48 150.98,135.63', fill: '#9AB0F3', spin: -44 },
  { points: '150.98,135.63 230.48,90.48 230.48,181.53', fill: '#769EED', spin: -37 },
]

const navFacetDelays = [28, 0, 45, 100, 133, 72, 162, 192]

function BrandMark({ motion = 'twist' }: { motion?: 'twist' | 'fold' }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 256 256" className="block size-11 shrink-0">
    {brandFacets.map(({ points, fill, spin }, index) => <polygon
      key={points}
      points={points}
      fill={fill}
      stroke={fill}
      strokeWidth=".65"
      strokeLinejoin="round"
      style={{ '--facet-spin': `${spin}deg`, '--facet-delay': `${navFacetDelays[index]}ms` } as CSSProperties}
      className={motion === 'fold'
        ? 'origin-center [transform-box:fill-box] motion-safe:group-hover:animate-[nav-facet-fold_620ms_ease-in-out_var(--facet-delay)_both] motion-safe:group-focus-visible:animate-[nav-facet-fold_620ms_ease-in-out_var(--facet-delay)_both]'
        : 'origin-center [transform-box:fill-box] motion-safe:group-hover:animate-[footer-facet-twist_780ms_ease-in-out_both] motion-safe:group-focus-visible:animate-[footer-facet-twist_780ms_ease-in-out_both]'}
    />)}
  </svg>
}

function Navigation({ dark, setDark, homePath = '', destination }: { dark: boolean; setDark: (next: boolean) => void; homePath?: string; destination?: string | null }) {
  const [active, setActive] = useState('')
  const header = useRef<HTMLElement>(null)
  const currentSection = destination ?? active

  useEffect(() => {
    const sections = ['contact', 'work', 'services', 'about'].map(id => document.getElementById(id))
    const sync = () => {
      const readingLine = (header.current?.getBoundingClientRect().bottom ?? 0) + 46
      const current = sections.find(section => section && section.getBoundingClientRect().top <= readingLine)
      setActive(current?.id ?? '')
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    return () => {
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
    }
  }, [])

  return <header ref={header} className="pointer-events-none sticky top-2 z-30 mx-auto w-[calc(100%-1.5rem)] max-w-[1236px] pt-2 min-[672px]:top-3 min-[672px]:w-[calc(100%-3rem)]">
      <nav aria-label="Main navigation" className={`pointer-events-auto grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 rounded-[1.75rem] border border-line p-2 shadow-(--nav-shadow) backdrop-blur-xl transition-colors min-[672px]:grid-cols-[1fr_auto_1fr] min-[672px]:gap-x-3 min-[672px]:rounded-full min-[672px]:px-3 ${active ? 'bg-panel/75' : 'bg-panel/30'}`}>
        <a href={`${homePath}#top`} aria-label="Alison Estephany home" className="group inline-flex min-h-11 items-center gap-3 justify-self-start rounded-full">
          <BrandMark motion="fold" />
          <span className="hidden items-baseline gap-1.5 whitespace-nowrap motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5 lg:inline-flex">
            <PixelText className="font-pixelify text-[21px] leading-none font-medium">Alison</PixelText>{' '}
            <Signature className="text-[26px] leading-none" />
          </span>
        </a>
        <div className="col-span-2 row-start-2 grid grid-cols-4 rounded-full bg-periwinkle/10 p-0.5 ring-1 ring-violetink/15 min-[672px]:col-span-1 min-[672px]:row-start-auto">
          {navLinks.map(([id, title]) => <a key={id} href={`${homePath}#${id}`} aria-current={currentSection === id ? 'location' : undefined} className="relative inline-flex min-h-11 items-center justify-center rounded-full px-1.5 text-sm font-medium text-muted transition-colors hover:bg-panel/75 hover:text-ink aria-[current=location]:bg-panel aria-[current=location]:font-semibold aria-[current=location]:text-violetink aria-[current=location]:shadow-sm min-[672px]:px-3 md:px-4">
            {title}
            {currentSection === id && <span aria-hidden="true" className="absolute inset-x-0 bottom-[5px] mx-auto size-[3px] rounded-full bg-current" />}
          </a>)}
        </div>
        <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-2 min-[672px]:col-start-3">
          <button type="button" aria-label="Twilight Pearl dark theme" aria-pressed={dark} title={dark ? 'Switch to Sunset Pearl' : 'Switch to Twilight Pearl'} onClick={() => setDark(!dark)} className={`${iconButtonFeedback} grid size-11 cursor-pointer place-items-center rounded-full border border-violetink/25 bg-panel/40 text-violetink aria-pressed:bg-periwinkle/20`}><Icon name={dark ? 'moon' : 'sun'} size={18} /></button>
          <a href={`${homePath}#contact`} className={`group ${primary}`}>Let’s Talk <span className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"><Icon name="diagonal" size={16} /></span></a>
        </div>
      </nav>
    </header>
}

function HeroArtwork() {
  return <svg role="img" aria-label="Abstract pearlescent ribbon suspended in violet clouds" className="h-full w-full" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="hero-art-sky" x2=".84" y2="1">
        <stop stopColor="#1d1639" />
        <stop offset=".48" stopColor="#594778" />
        <stop offset="1" stopColor="#211638" />
      </linearGradient>
      <radialGradient id="hero-art-halo">
        <stop stopColor="#e8ccfd" stopOpacity=".9" />
        <stop offset="1" stopColor="#b28ae6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="hero-art-silk" x1=".18" y1="0" x2=".75" y2="1">
        <stop stopColor="#a99bdb" />
        <stop offset=".19" stopColor="#faf1ff" />
        <stop offset=".37" stopColor="#bb9ce2" />
        <stop offset=".52" stopColor="#6a4a9d" />
        <stop offset=".67" stopColor="#e4c5f8" />
        <stop offset=".82" stopColor="#fff3f3" />
        <stop offset="1" stopColor="#a080cf" />
      </linearGradient>
      <linearGradient id="hero-art-fold" x1="0" y1=".25" x2="1" y2=".75">
        <stop stopColor="#2b204d" />
        <stop offset=".42" stopColor="#9374c4" />
        <stop offset=".69" stopColor="#e9d5ff" />
        <stop offset="1" stopColor="#503676" />
      </linearGradient>
      <filter id="hero-art-grain">
        <feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch" />
      </filter>
    </defs>
    <path fill="url(#hero-art-sky)" d="M0 0h300v400H0z" />
    <ellipse cx="157" cy="177" rx="149" ry="167" fill="url(#hero-art-halo)" />
    <ellipse cx="40" cy="341" rx="112" ry="104" fill="url(#hero-art-halo)" opacity=".45" />
    <g fill="none" stroke="#ecdfff" strokeWidth=".65">
      <ellipse cx="150" cy="200" rx="133" ry="63" transform="rotate(-38 150 200)" opacity=".36" />
      <ellipse cx="150" cy="200" rx="143" ry="77" transform="rotate(-38 150 200)" opacity=".18" />
    </g>
    <path d="M200 67c47-2 64 33 41 64-25 34-106 54-110 86-3 25 41 38 60 61 21 26 6 51-24 61 15-32-23-47-64-66-41-19-62-46-40-83 18-32 53-47 90-64 34-16 58-34 47-59Z" fill="url(#hero-art-fold)" />
    <path d="M173 55c47-10 83 17 68 54-13 30-54 43-94 64-38 20-63 39-54 62 9 23 47 35 73 59 20 18 18 42-10 55 8-23-12-39-48-55-54-25-83-53-61-91 17-30 50-49 96-71 42-20 62-42 30-77Z" fill="url(#hero-art-silk)" stroke="#f8e6ff" strokeOpacity=".55" />
    <path d="M185 58c41 25 10 54-40 80-47 24-83 46-94 77-16 47 69 61 97 98M208 78c12 36-25 53-68 77-47 26-81 50-65 81 10 19 43 32 69 50" fill="none" stroke="#fff3ff" strokeOpacity=".42" strokeWidth=".9" />
    <circle cx="224" cy="270" r="3" fill="#faf0ff" />
    <circle cx="81" cy="110" r="1.7" fill="#faf0ff" opacity=".9" />
    <path d="M226 249h14m-7-7v14M72 123h10m-5-5v10" stroke="#f6dcff" strokeOpacity=".8" strokeWidth=".7" />
    <rect width="300" height="400" filter="url(#hero-art-grain)" opacity=".22" className="mix-blend-soft-light" />
  </svg>
}

function Hero() {
  const [photoFailed, setPhotoFailed] = useState(false)
  const ring = useRef<SVGGElement>(null)

  function turnRing(event: PointerEvent<HTMLDivElement>) {
    if (!ring.current || event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - .5
    const y = (event.clientY - bounds.top) / bounds.height - .5
    ring.current.style.transform = `rotate(${x * 78 + y * 18}deg)`
  }

  function resetRing() {
    ring.current?.style.removeProperty('transform')
  }

  return <section id="top" aria-labelledby="intro-title" className="relative isolate mt-[calc(-1*var(--nav-overlap))] overflow-hidden pt-(--nav-overlap) [--nav-overlap:7.875rem] min-[672px]:[--nav-overlap:4.625rem]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-(image:--watercolor) bg-cover bg-top opacity-(--hero-texture) [mask-image:linear-gradient(#000_54%,transparent_100%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 [background:var(--sky)]" />
      <div className={`${shell} relative pt-11 pb-14 sm:pt-14 lg:pb-20`}>
        <p className="text-center text-sm font-medium text-muted">Remote · Global</p>
        <div onPointerMove={turnRing} onPointerLeave={resetRing} onPointerCancel={resetRing} className="relative isolate -mx-2 grid h-[clamp(19rem,42vw,32rem)] grid-cols-[minmax(0,1fr)_var(--art-width)_minmax(0,1fr)] items-center [--art-width:35%] sm:mx-0 sm:[--art-width:29%] lg:[--art-width:min(28%,19rem)]">
          <svg aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square h-[98%] max-w-[95%] -translate-1/2 text-violetink" viewBox="0 0 480 480" fill="none">
            <circle cx="240" cy="240" r="214" stroke="currentColor" strokeWidth=".75" opacity=".2" />
            <g ref={ring} className="origin-center [transform-box:view-box] transition-[transform] duration-300 ease-out motion-reduce:transform-none!">
              {Array.from({ length: 120 }, (_, tick) => <line key={tick} x1="240" x2="240" y1="10" y2={tick % 10 === 0 ? 25 : 17} stroke="currentColor" strokeWidth={tick % 10 === 0 ? 1.4 : .8} opacity={tick % 10 === 0 ? .55 : .3} transform={`rotate(${tick * 3} 240 240)`} />)}
            </g>
          </svg>
          <Spark className="pointer-events-none absolute top-[12%] left-[19%] -z-10 w-4 text-violetink/65 sm:left-[24%] sm:w-5" />
          <Spark className="pointer-events-none absolute right-[17%] bottom-[16%] -z-10 w-5 text-violetink/65 sm:right-[23%] sm:w-6" />
          <h1 id="intro-title" className="col-span-full col-start-1 row-start-1 grid grid-cols-subgrid items-baseline font-display text-[clamp(1.65rem,8.4vw,8.75rem)] font-normal leading-none tracking-[-.01em] sm:text-[clamp(3.6rem,9.3vw,8.75rem)] sm:tracking-[.015em]">
            <PixelText className="col-start-1 justify-self-end font-pixelify text-[.88em] leading-none font-medium whitespace-nowrap pr-[.13em]">Alison</PixelText>{' '}
            <Signature as="em" className="col-start-3 justify-self-start pl-[.13em] text-[.82em] leading-none tracking-normal not-italic" />
          </h1>
          <figure className="relative col-start-2 row-start-1 z-10 aspect-[3/4] w-full overflow-hidden rounded-[2px] border border-panel bg-panel shadow-[0_14px_42px_-12px_#21183170]">
            {photoFailed ? <HeroArtwork /> : <img src={`${import.meta.env.BASE_URL}images/alison-hero.webp`} alt="Alison Estephany" className="block h-full w-full object-cover object-center" fetchPriority="high" onError={() => setPhotoFailed(true)} />}
            <div aria-hidden="true" className="pointer-events-none absolute inset-[5px] border border-white/25" />
          </figure>
        </div>
        <div className="mt-6 grid justify-items-center gap-6 text-center md:mt-10 md:gap-8">
          <div>
            <div className="text-balance font-heading text-[clamp(1.9rem,4.2vw,3.875rem)] leading-tight tracking-[.015em]">Full-Stack &amp; <PixelText as="em" className={accent}>AI Automation</PixelText> Developer</div>
            <p className="mx-auto mt-4 max-w-[42ch] text-sm leading-relaxed text-muted md:mt-5 md:text-base">I build and fix websites, online stores, and the workflows behind them.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <a href={`mailto:${email}`} className={primary}>Email Me <Icon name="diagonal" size={16} /></a>
            <a href={`${import.meta.env.BASE_URL}alison-estephany-cv.pdf`} download className={outline}>Download CV <Icon name="down" size={16} /></a>
          </div>
        </div>
      </div>
    </section>
}

function ProjectArt({ item }: { item: Project }) {
  const [loaded, setLoaded] = useState(true)
  if (item.image && loaded) {
    return <img src={`${import.meta.env.BASE_URL}${item.image}`} alt="" loading="lazy" onError={() => setLoaded(false)} className="block size-full object-cover object-top" />
  }
  const { type } = item
  if (type === 'mozza') return <div className="relative grid size-full place-items-center bg-[#9b4427] text-[#fff2d9]"><span className="font-display text-6xl font-semibold">MŌZZA</span>{loaded && <img onError={() => setLoaded(false)} loading="lazy" src={`${import.meta.env.BASE_URL}images/mozza.webp`} alt="" className="absolute inset-0 size-full object-cover" />}</div>
  if (type === 'sound') return <div aria-hidden="true" className="relative grid size-full place-items-center overflow-hidden bg-[#222027] text-[#f6ece6]"><svg viewBox="0 0 570 350" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full"><g stroke="#b88896" opacity=".64">{Array.from({ length: 86 }, (_, i) => { const length = 6 + Math.abs(Math.sin(i * .34) * Math.sin(i * .11) * Math.cos(i * .08)) * 122; return <path key={i} d={`M${i * 7} ${175 - length}v${2 * length}`} /> })}</g></svg><div className="relative bg-[#222027]/85 px-4 py-2 text-center"><p className="font-display text-[clamp(1.8rem,5vw,4.5rem)] leading-none">Liam Clayton</p><p className="mt-2 text-xs tracking-[.18em]">Sound Design</p></div></div>
  if (type === 'latina') return <div aria-hidden="true" className="relative isolate grid size-full place-items-center overflow-hidden bg-[#eee0f2] text-[#371d4b]">
    <svg className="absolute inset-0 -z-10 size-full" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice">
      <path d="M0 280C140 140 200 320 311 183S470 32 640 118V400H0Z" fill="#d7c1eb" />
      <path d="M0 352C159 206 220 378 355 229S514 107 640 161V400H0Z" fill="#e7c1d5" />
      <ellipse cx="320" cy="200" rx="260" ry="149" fill="#f9edf5" fillOpacity=".74" stroke="#8b609c" strokeWidth=".7" />
      <path d="M65 200h42m426 0h42M320 37v26m0 274v26" stroke="#8b609c" />
    </svg>
    <div className="text-center">
      <Spark className="mx-auto mb-2 w-4 text-[#765286] sm:w-5" />
      <p className="font-display text-[clamp(2.5rem,6.5vw,5.75rem)] leading-none">Latina <em>Media</em></p>
    </div>
  </div>
  if (type === 'beauty') return <div aria-hidden="true" className="relative isolate grid size-full grid-cols-[1fr_42%] items-center gap-[6%] overflow-hidden bg-[#f2dbe5] bg-linear-to-br from-[#f9eced] to-[#dfb9ce] px-[8%] text-[#4d293f]">
    <div>
      <p className="font-display text-[clamp(2rem,4.8vw,4.25rem)] leading-[.95]">Bare <em>Skyn</em></p>
      <p className="mt-3 text-xs font-medium tracking-[.14em]">Beauty Bar</p>
    </div>
    <div className="relative aspect-[4/5] overflow-hidden rounded-t-[44%] rounded-b-[8%] border border-[#805263] bg-[#654452]">
      {loaded && <img src={`${import.meta.env.BASE_URL}images/bare-skyn.webp`} alt="" loading="lazy" onError={() => setLoaded(false)} className="absolute inset-0 size-full object-cover object-[81%_50%]" />}
    </div>
  </div>
  return <div aria-hidden="true" className="relative isolate flex size-full items-center overflow-hidden bg-[#f6e7db] px-[9%] text-[#4a2631]">
    {loaded && <img src={`${import.meta.env.BASE_URL}images/nutricion.webp`} alt="" loading="lazy" onError={() => setLoaded(false)} className="absolute inset-0 -z-20 size-full object-cover" />}
    <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#f6e7db] via-[#f6e7db]/70 to-transparent" />
    <div className="max-w-[62%]">
      <p className="font-display text-[clamp(2rem,4.8vw,4.25rem)] leading-[.95]">Alison <em>Estephany</em></p>
      <p className="mt-3 text-xs font-medium tracking-[.14em]">Nutrición</p>
    </div>
  </div>
}

function ProjectPills({ pills }: { pills: Project['pills'] }) {
  return <ul aria-label="Project capabilities" className="flex flex-wrap gap-2">
    {pills.map(pill => <li key={pill} className="rounded-full border border-line bg-panel/65 px-3 py-1 text-xs font-medium leading-normal text-violetink">{pill}</li>)}
  </ul>
}

function ProjectCard({ item, onOpen }: { item: Project; onOpen: (project: Project) => void }) {
  return <article className={`group relative flex min-w-0 flex-col rounded-2xl motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1 motion-safe:focus-within:-translate-y-1 ${item.featured ? 'md:col-span-2' : ''}`}>
    <div className="relative aspect-[16/10] shrink-0 overflow-hidden rounded-2xl border border-line/70 bg-panel">
      <div className="size-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.02]"><ProjectArt item={item} /></div>
    </div>
    <div className="flex flex-1 flex-col pt-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-heading text-[clamp(1.25rem,2.4vw,1.85rem)] leading-tight">{item.title}</h3>
          <p id={`work-subtitle-${item.type}`} className="mt-1 text-sm leading-relaxed text-muted">{item.subtitle}</p>
        </div>
        <span className="mr-1 grid min-h-11 shrink-0 place-items-center motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true"><Icon name="arrow" size={24} /></span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink">{item.teaser}</p>
      <div className="mt-4"><ProjectPills pills={item.pills} /></div>
      {item.outcome && <p className="mt-auto pt-4 text-sm font-medium leading-relaxed text-violetink">{item.outcome}</p>}
    </div>
    <button onClick={() => onOpen(item)} type="button" aria-label={`View project: ${item.title}`} aria-haspopup="dialog" aria-describedby={`work-subtitle-${item.type}`} className="absolute inset-0 cursor-pointer rounded-2xl" />
  </article>
}

const homePath = new URL(import.meta.env.BASE_URL, window.location.origin).pathname
const isNotFound = window.location.pathname.replace(/\/+$/, '') !== homePath.replace(/\/+$/, '')

function NotFound({ dark, setDark }: { dark: boolean; setDark: (next: boolean) => void }) {
  useEffect(() => {
    document.title = '404 — Page not found | Alison Estephany'
  }, [])

  return <div style={dark ? twilight : watercolor} className="isolate flex min-h-dvh flex-col bg-pearl font-sans text-ink selection:bg-periwinkle/40 selection:text-ink">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center [background-image:var(--veil),var(--watercolor)]" />
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-panel focus:p-3">Skip to content</a>
    <Navigation dark={dark} setDark={setDark} homePath={homePath} />
    <main id="main" tabIndex={-1} className={`${shell} grid grow place-items-center py-8 sm:py-12`}>
      <div className="relative isolate grid w-full max-w-[1130px] overflow-hidden rounded-[1.75rem] border border-line bg-panel/75 shadow-(--nav-shadow) md:grid-cols-[1fr_1.05fr]">
        <div aria-hidden="true" className="relative isolate grid min-h-48 place-items-center overflow-hidden border-b border-line bg-panel/55 px-5 py-9 text-violetink sm:min-h-60 md:min-h-[29rem] md:border-r md:border-b-0">
          <div className="absolute inset-0 -z-10 bg-(image:--watercolor) bg-cover bg-center opacity-(--hero-texture)" />
          <svg viewBox="0 0 480 420" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-10 size-full" fill="none">
            <circle cx="240" cy="210" r="154" stroke="currentColor" opacity=".24" />
            <circle cx="240" cy="210" r="137" stroke="currentColor" strokeWidth="4" strokeDasharray="1 7" opacity=".28" />
            <path d="M0 210h480M240 0v420" stroke="currentColor" opacity=".14" />
            <path d="M240 43v25m-12-13h24m-12 297v25m-12-12h24" stroke="currentColor" opacity=".54" />
          </svg>
          <Spark className="absolute top-[23%] right-[17%] size-4 sm:size-5" />
          <Spark className="absolute bottom-[22%] left-[17%] size-3" />
          <div className="flex items-center justify-center font-heading text-[clamp(5rem,19vw,9.5rem)] leading-none">
            <span>4</span>
            <svg viewBox="0 0 130 150" className="mx-[-.02em] h-[.86em] w-[.74em] overflow-visible" fill="none">
              <defs>
                <radialGradient id="orbit-pearl" cx=".32" cy=".24" r=".83">
                  <stop stopColor="#fff8f6" />
                  <stop offset=".45" stopColor="#e4d9fa" />
                  <stop offset=".76" stopColor="#ae92e7" />
                  <stop offset="1" stopColor="#6d52a9" />
                </radialGradient>
              </defs>
              <ellipse cx="65" cy="75" rx="62" ry="21" transform="rotate(-32 65 75)" stroke="currentColor" opacity=".42" />
              <circle cx="65" cy="75" r="37" fill="url(#orbit-pearl)" stroke="currentColor" strokeOpacity=".5" />
              <path d="M3 75a62 21 0 0 0 124 0" transform="rotate(-32 65 75)" stroke="currentColor" />
              <circle cx="109" cy="51" r="3" fill="currentColor" />
              <path d="M57 53c-7 2-12 7-14 13" stroke="#fff8f6" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>4</span>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center px-5 py-9 text-center sm:px-10 sm:py-12 md:items-start md:px-10 md:text-left lg:px-14">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-[.09em] text-violetink"><Spark className="size-3.5" /> 404 / PAGE NOT FOUND</p>
          <h1 className="mt-4 font-heading text-[clamp(2.75rem,7vw,5.5rem)] leading-[.96] tracking-normal">Lost in <PixelText as="em" className={accent}>orbit.</PixelText></h1>
          <p className="mt-5 max-w-[35ch] text-base leading-relaxed text-muted">The page you’re looking for may have moved or no longer exists.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">
            <a href={homePath} className={primary}><span className="rotate-180"><Icon size={17} /></span> Back to home</a>
            <a href={`${homePath}#work`} className={outline}>View work <Icon name="diagonal" size={16} /></a>
          </div>
        </div>
      </div>
    </main>
    <footer className={`${shell} pb-6 text-center text-sm text-muted`}>© 2026 Alison Estephany</footer>
  </div>
}

function useSectionNavigation() {
  const [destination, setDestination] = useState<string | null>(null)
  const animation = useRef<number | null>(null)

  useEffect(() => {
    function interrupt() {
      if (animation.current === null) return
      cancelAnimationFrame(animation.current)
      animation.current = null
      setDestination(null)
    }

    window.addEventListener('wheel', interrupt, { passive: true })
    window.addEventListener('pointerdown', interrupt, { passive: true })
    window.addEventListener('keydown', interrupt)
    window.addEventListener('popstate', interrupt)
    return () => {
      if (animation.current !== null) cancelAnimationFrame(animation.current)
      window.removeEventListener('wheel', interrupt)
      window.removeEventListener('pointerdown', interrupt)
      window.removeEventListener('keydown', interrupt)
      window.removeEventListener('popstate', interrupt)
    }
  }, [])

  function navigate(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
    const hash = link?.hash
    if (!hash || link?.target || link?.hasAttribute('download')) return
    const id = hash.slice(1)
    if (id !== 'top' && !navLinks.some(([section]) => section === id)) return
    const section = document.getElementById(id)
    if (!section) return

    event.preventDefault()
    if (animation.current !== null) cancelAnimationFrame(animation.current)
    if (window.location.hash !== hash) window.history.pushState(null, '', hash)

    const root = document.documentElement
    const offset = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0
    const start = window.scrollY
    const target = id === 'top' ? 0 : start + section.getBoundingClientRect().top - offset
    const end = Math.max(0, Math.min(target, root.scrollHeight - root.clientHeight))
    const distance = end - start
    const scroll = (top: number) => window.scrollTo({ top, behavior: 'instant' })
    const finish = () => {
      animation.current = null
      scroll(end)
      setDestination(null)
      const heading = section.querySelector<HTMLElement>('h1, h2') ?? section
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }

    if (Math.abs(distance) < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }

    setDestination(id)
    const duration = Math.min(720, 390 + Math.abs(distance) * .14)
    const started = performance.now()
    function frame(now: number) {
      const progress = Math.max(0, Math.min(1, (now - started) / duration))
      if (progress === 1) {
        finish()
        return
      }
      const eased = (1 - Math.cos(Math.PI * progress)) / 2
      scroll(start + distance * eased)
      animation.current = requestAnimationFrame(frame)
    }
    animation.current = requestAnimationFrame(frame)
  }

  return { destination, navigate }
}

export default function App() {
  const [dark, setDark] = useState(false)
  const [open, setOpen] = useState<number | null>(0)
  const [project, setProject] = useState<Project | null>(null)
  const [draftOpened, setDraftOpened] = useState(false)
  const [contactMotionPaused, setContactMotionPaused] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { destination, navigate } = useSectionNavigation()

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    if (project && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [project])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const subject = encodeURIComponent(`Portfolio inquiry from ${data.get('name')}`)
    const body = encodeURIComponent(`${data.get('message')}\n\n${data.get('name')}\nReply to: ${data.get('email')}`)
    setDraftOpened(true)
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`
  }

  if (isNotFound) return <NotFound dark={dark} setDark={setDark} />

  const field = 'mt-2 min-h-12 w-full rounded-lg border border-line bg-panel px-4 py-3 text-base text-ink placeholder:text-muted'

  return <div onClick={navigate} style={dark ? twilight : watercolor} className="isolate min-h-screen bg-pearl font-sans text-ink selection:bg-periwinkle/40 selection:text-ink">
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center [background-image:var(--veil),var(--watercolor)]" />
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-panel focus:p-3">Skip to content</a>
    <Navigation dark={dark} setDark={setDark} destination={destination} />
    <Hero />
    <main id="main">
      <section id="about" aria-label="About" className={`${shell} pt-10 pb-12 sm:pt-14 sm:pb-18`}>
        <div className="grid gap-4 border-t border-line pt-[50px] sm:grid-cols-[1fr_3fr] sm:gap-9">
          <h2 className="self-start font-heading text-[clamp(1.75rem,2.9vw,2.8rem)] leading-tight text-violetink">About</h2>
          <p className="max-w-[785px] text-[clamp(1.15rem,2.15vw,1.75rem)] leading-[1.6] tracking-[-.025em]">I’m Alison, a web developer and automation engineer. I build and maintain websites and online stores, <PixelText as="em" className={`${accent} tracking-normal`}>fix what breaks</PixelText>, and connect the tools small teams use every day.</p>
        </div>
        <dl className="mt-[50px] grid grid-cols-3 gap-3 border-t border-line pt-[40px] sm:ml-[calc(25%+18px)]">
          {[['3+', 'Years experience'], ['40+', 'WP sites'], ['EN/ES', 'Languages']].map(([value, caption]) => <div key={caption} className="flex flex-col gap-2"><dt className="order-2 text-sm text-muted">{caption}</dt><dd className="font-heading text-[clamp(1.7rem,4.4vw,3.3rem)] leading-none tracking-[-.025em] lining-nums tabular-nums">{value}</dd></div>)}
        </dl>
      </section>

      <section aria-label="Interactive playground" className={`${shell} pt-4 pb-6 sm:pt-6 sm:pb-8`}><SunsetPearlCanvas isDark={dark} /></section>

      <section id="services" className={`${shell} pt-24 pb-22 sm:pt-30 sm:pb-30`}>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5 sm:mb-11">
          <h2 className={heading}>Specialties<span className="text-violetink">.</span></h2>
          <p className="max-w-65 text-base leading-relaxed text-muted">I can build from scratch, take over an existing site, or fix one part that’s giving you trouble.</p>
        </div>
        <div className="border-t border-line">
          {services.map((item, index) => <div key={item.title} className="border-b border-line">
            <h3><button type="button" aria-expanded={index === open} aria-controls={`service-${index}`} onClick={() => setOpen(index === open ? null : index)} className="group grid min-h-[78px] w-full cursor-pointer grid-cols-[1fr_28px] items-center gap-3 py-[30px] text-left transition-colors hover:bg-periwinkle/8 hover:text-violetink focus-visible:text-violetink sm:grid-cols-[1fr_200px_32px]">
              <span className="font-heading text-[clamp(1.25rem,2.8vw,2.2rem)] leading-tight tracking-[.02em]">{item.title}</span><span className="hidden text-sm text-muted sm:block">{item.note}</span><span className="justify-self-end motion-safe:transition-transform motion-safe:group-hover:scale-110"><Icon name={open === index ? 'minus' : 'plus'} size={24} /></span>
            </button></h3>
            <div id={`service-${index}`} hidden={open !== index}><p className="max-w-2xl pb-6 text-base leading-relaxed text-muted">{item.body}</p></div>
          </div>)}
        </div>
      </section>

      <ToolboxMarquee />

      <section id="work" aria-labelledby="work-title" className="mx-auto w-full max-w-[1280px] px-6 py-20 sm:px-10 sm:py-26 lg:px-16 lg:py-32">
        <h2 id="work-title" className={`${heading} mb-8 text-left sm:mb-12`}>Selected <PixelText as="em" className={accent}>Work</PixelText></h2>
        <div className={`grid grid-cols-1 gap-x-10 gap-y-10 sm:gap-y-14 md:grid-cols-2 ${projects[0]?.featured ? '' : 'md:auto-rows-fr'}`}>
          {projects.map(item => <ProjectCard key={item.type} item={item} onOpen={setProject} />)}
        </div>
      </section>

      <section id="contact" aria-labelledby="contact-title" className={`${shell} pb-12 sm:pb-16`}>
        <div className="relative isolate overflow-clip rounded-3xl border border-line bg-panel px-5 pt-18 pb-14 text-center sm:px-10 sm:py-22">
          <div aria-hidden="true" className="pointer-events-none absolute -inset-[12%] -z-20" style={{ '--contact-play-state': contactMotionPaused ? 'paused' : 'running' } as CSSProperties}>
            <div className="absolute inset-0 [background:radial-gradient(ellipse_at_24%_26%,var(--sky-lilac),transparent_51%),radial-gradient(ellipse_at_74%_68%,var(--sky-blush),transparent_46%)] motion-safe:animate-[contact-glow_13s_ease-in-out_infinite_alternate] motion-safe:[animation-play-state:var(--contact-play-state)]" />
            <div className="absolute inset-0 [background:radial-gradient(ellipse_at_79%_23%,var(--sky-periwinkle),transparent_47%),radial-gradient(ellipse_at_22%_80%,var(--sky-warmth),transparent_46%)] motion-safe:animate-[contact-glow_18s_ease-in-out_infinite_alternate-reverse] motion-safe:[animation-play-state:var(--contact-play-state)]" />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(ellipse_at_center,var(--panel)_12%,transparent_76%)]" />
          <button type="button" aria-label="Pause background motion" aria-pressed={contactMotionPaused} title={contactMotionPaused ? 'Resume background motion' : 'Pause background motion'} onClick={() => setContactMotionPaused(paused => !paused)} className={`${iconButtonFeedback} absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-panel/80 text-violetink motion-reduce:hidden sm:top-5 sm:right-5`}><Icon name={contactMotionPaused ? 'play' : 'pause'} size={16} /></button>
          <h2 id="contact-title" className="mx-auto max-w-[20ch] text-balance font-heading text-[clamp(2.15rem,5vw,4.75rem)] leading-tight">Let’s Build Something <PixelText as="em" className={accent}>Reliable</PixelText></h2>
          <p className="mx-auto mt-5 max-w-[43ch] text-balance text-base leading-relaxed text-muted sm:mt-6">Tell me what you’re building or what needs fixing. I’ll help you figure out the next step.</p>
          <form onSubmit={submit} className="mx-auto mt-10 grid w-full max-w-xl gap-5 text-left sm:mt-12 sm:gap-6">
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
              <label className="text-sm font-semibold">Name<input className={field} required name="name" autoComplete="name" placeholder="Your name" /></label>
              <label className="text-sm font-semibold">Email<input className={field} required name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label>
            </div>
            <label className="text-sm font-semibold">Project details<textarea className={`${field} min-h-32 resize-y`} name="message" required placeholder="What are you working on?" /></label>
            <div className="mt-3 grid justify-items-center gap-4 text-center"><button type="submit" className={`${primary} cursor-pointer`}>Open email draft <Icon size={17} /></button><p className="text-sm text-muted">Opens in your email app.</p></div>
            <p role="status" className="text-center text-sm text-muted empty:sr-only">{draftOpened ? 'If a draft opened, review it and press Send. If not, email me directly using the address on this page.' : ''}</p>
          </form>
          <a href={`mailto:${email}`} className="mt-5 inline-flex min-h-11 max-w-full items-center justify-center gap-2 text-sm font-medium underline decoration-violetink/60 underline-offset-4 hover:text-violetink"><span className="break-all">{email}</span><Icon name="diagonal" size={15} /></a>
        </div>
      </section>
    </main>

    <footer className={`${shell} grid justify-items-center gap-y-5 pt-2 pb-7 text-center sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-6 sm:gap-y-2 sm:py-5 sm:text-left`}>
      <a href="#top" aria-label="Alison Estephany, back to top" className="group inline-flex min-h-11 flex-col items-center gap-2 rounded-xl sm:flex-row">
        <BrandMark />
        <span className="inline-flex flex-wrap items-baseline justify-center gap-x-1.5 leading-none sm:hidden">
          <PixelText className="font-pixelify text-[21px] font-medium">Alison</PixelText>{' '}
          <Signature className="text-[26px]" />
        </span>
      </a>
      <p className="order-last w-full border-t border-line pt-4 text-sm text-muted sm:order-none sm:w-auto sm:border-0 sm:pt-0">© 2026 Alison Estephany</p>
      <nav aria-label="Social links" className="flex flex-wrap justify-center gap-3 sm:gap-5">
        {[['LinkedIn', 'https://www.linkedin.com/in/alisonestephany/'], ['GitHub', 'https://github.com/Alisoneoz/']].map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={`Alison Estephany on ${name} (opens in a new tab)`} className="inline-flex min-h-11 items-center justify-center gap-1 text-sm font-medium hover:text-violetink max-sm:min-w-28 max-sm:gap-2 max-sm:rounded-full max-sm:border max-sm:border-line max-sm:bg-panel/65 max-sm:px-4 max-sm:transition-colors max-sm:hover:border-periwinkle/65 max-sm:hover:bg-panel">{name} <Icon name="diagonal" size={15} /></a>)}
      </nav>
    </footer>

    <dialog ref={dialog} aria-labelledby="project-title" onClose={() => setProject(null)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }} className="m-auto max-h-[90dvh] w-[min(92vw,680px)] overflow-auto rounded-2xl border border-line bg-panel p-0 text-ink backdrop:bg-[#160e1e]/65">
      {project && <article className="relative">
        <button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label="Close project details" className={`${iconButtonFeedback} absolute top-3 right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-full border border-transparent bg-panel shadow-sm hover:text-violetink`}><Icon name="close" /></button>
        <div className="aspect-[16/10] overflow-hidden border-b border-line/70"><ProjectArt key={project.type} item={project} /></div>
        <div className="p-6 sm:p-8">
          <h2 id="project-title" className="font-heading text-[clamp(1.5rem,4vw,2.25rem)] leading-tight">{project.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{project.subtitle}</p>
          <div className="mt-4"><ProjectPills pills={project.pills} /></div>
          <p className="mt-6 text-base leading-relaxed text-ink">{project.summary}</p>
          {project.detail && <p className="mt-4 text-base leading-relaxed text-ink">{project.detail}</p>}
          {project.outcome && (project.url
            ? <a href={project.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium leading-relaxed text-violetink underline underline-offset-4">{project.outcome}<span className="shrink-0"><Icon name="diagonal" size={16} /></span><span className="sr-only"> (opens in a new tab)</span></a>
            : <p className="mt-6 text-sm font-medium leading-relaxed text-violetink">{project.outcome}</p>)}
        </div>
      </article>}
    </dialog>
  </div>
}
