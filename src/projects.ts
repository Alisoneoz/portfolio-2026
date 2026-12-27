// When Chokoretto Hub is ready, update featuredProject below and set this to true to restore the full-width slot.
const SHOW_FEATURED_PROJECT = false;

export type Project = {
  title: string
  subtitle: string
  pills: string[]
  type: 'mozza' | 'latina' | 'beauty' | 'sound' | 'nutrition'
  image?: string
  teaser: string
  summary: string
  outcome?: string
  url?: string
  detail?: string
  featured?: boolean
}

const featuredProject: Project = {
  title: 'Mōzza Roasters',
  subtitle: 'Specialty Coffee Roaster',
  pills: ['WordPress', 'WooCommerce'],
  type: 'mozza',
  teaser: 'An online storefront with a simple path from browsing to checkout.',
  summary: 'An online storefront for a specialty coffee roaster, with a simple path from browsing the beans to checking out.',
  featured: true,
}

const gridProjects: Project[] = [
  {
    title: 'Latina Media',
    subtitle: 'Social Media & Content Agency (Netherlands)',
    pills: ['WordPress', 'Responsive UI', 'Lead Capture', 'Performance'],
    type: 'latina',
    image: 'images/latina-media.jpg',
    teaser: 'A custom WordPress site with responsive parallax, a lead capture funnel, and ongoing performance work.',
    summary: 'Custom WordPress build and ongoing technical optimization for a Dutch social media agency. Engineered responsive parallax layouts, styled Ninja Forms with reCAPTCHA spam protection, integrated a WhatsApp/JotForm lead funnel, and tightened mobile usability and typography hierarchy across core service pages.',
    outcome: 'Live client site · latinamedia.nl',
    url: 'https://latinamedia.nl',
  },
  {
    title: 'Bare Skyn Beauty Bar',
    subtitle: 'Esthetics & Skincare Studio',
    pills: ['Wix', 'UI Design', 'Booking Architecture', 'HoneyBook Intake'],
    type: 'beauty',
    image: 'images/bare-skyn-site.jpg',
    teaser: 'A custom Wix site with clear service tiers, booking policies, and HoneyBook client intake.',
    summary: 'Led the full project lifecycle—from inspiration and visual direction sessions to custom interface design built directly in Wix and a live handoff walkthrough. Translated a black, gold, and millennial-pink identity into a calm booking journey with tiered service menus, clear deposit and cancellation policies, and a HoneyBook client intake workflow.',
    outcome: 'Live unchanged since 2024 · End-to-end delivery',
    url: 'https://www.bareskynbb.com/',
    detail: 'Collaborated directly with the studio owner through inspiration calls, visual iteration, and a live launch walkthrough, building a tailored interface inside Wix from scratch. At handoff, she shared that the site turned out even better than she had dreamed, and it has remained live and unchanged since launching in 2024.',
  },
  {
    title: 'Liam Clayton Sound',
    subtitle: 'TV, Film & Podcast Audio Post-Production (UK)',
    pills: ['Wix', 'Custom Web Design', 'Technical SEO', 'Portfolio Architecture'],
    type: 'sound',
    image: 'images/liam-clayton.jpg',
    teaser: 'A Wix portfolio that organizes audio credits across TV, film, and podcasts, with technical SEO built in.',
    summary: 'Led creative discovery, UX/UI design built directly in Wix, and end-to-end delivery for UK dubbing mixer and sound designer Liam Clayton. Organized broadcast TV, film, commercial, and podcast credits into a distraction-free showcase backed by blog architecture, Google Search Console setup, semantic tag hierarchy, alt-text optimization, and speed tuning.',
    outcome: 'Live portfolio · liamclaytonsound.com',
    url: 'https://liamclaytonsound.com',
  },
  {
    title: 'Alison Estephany Nutrición',
    subtitle: 'Personal Wellness & Nutrition Brand',
    pills: ['Brand & Web', 'UI/UX', 'Content Structure'],
    type: 'nutrition',
    image: 'images/alison-nutricion.jpg',
    teaser: 'An editorial website for my nutrition practice, with approachable content and clear consultation pathways.',
    summary: 'Digital home for my own nutrition practice—grounded in my B.S. in Dietetics and Nutrition (UCV)—designed to turn clinical knowledge into approachable, structured client experiences with editorial readability and clear consultation pathways.',
    outcome: 'Personal brand build',
    url: 'https://alisonestephany.com/',
  },
]

export const projects = SHOW_FEATURED_PROJECT ? [featuredProject, ...gridProjects] : gridProjects
