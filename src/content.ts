/**
 * TODO el texto y los enlaces del portfolio viven aquí.
 * Las escenas 3D, el HUD y la versión estática leen de este archivo,
 * así que para cambiar un texto solo hay que tocar este fichero.
 *
 * Fuente: CV de Victoria (dic. 2026). No inventamos métricas, clientes ni tecnologías.
 */

export const profile = {
  name: 'Victoria Kolomytseva',
  role: 'Full Stack Developer',
  stack: ['React', 'Next.js', 'Node.js', 'TypeScript', 'AI & LLMs'],
  status: 'Freelance full stack developer since January 2025 · building AI products',
  summary:
    'I design, build and deploy full stack web apps with React, Next.js, Node.js, TypeScript, MongoDB and PostgreSQL. My background in law gives me analytical thinking, attention to detail and a structured approach to complex problems.',
  location: 'Barcelona, Spain',
  timezone: 'Europe/Madrid',
  clockCity: 'Barcelona',
  languages: ['Russian (native)', 'Spanish (full professional)', 'English (professional)', 'Catalan (basic)'],
  links: {
    linkedin: 'https://www.linkedin.com/in/victoria-kolomytseva-18aa521a0',
    github: 'https://github.com/vicko87',
    email: 'vkolomytseva87@gmail.com', // aparece en el CV; bórralo si no lo quieres público
    cv: '', // TODO: pon el PDF en /public (p. ej. 'victoria-kolomytseva-cv.pdf') y escribe aquí '/victoria-kolomytseva-cv.pdf'
  },
}

export type Stop = {
  id: string
  /** Texto corto para el HUD (STATION / NEXT STOP) y el cartel 3D. */
  short: string
  /** Etiqueta de capítulo, estilo cartel de estación. */
  chapter: string
  title: string
  place: string
  years: string
  body: string[]
  /** Color de acento de la estación. */
  color: string
}

/**
 * Las paradas del tren, en orden. La 0 es el andén de salida (intro);
 * las 5 siguientes son las etapas. En la última se muestran los proyectos.
 * Si añades o quitas una parada, ajusta también ROUTE en src/lib/route.ts.
 */
export const stops: Stop[] = [
  {
    id: 'departure',
    short: 'Platform 0',
    chapter: 'Chapter 00 · Departure',
    title: profile.name,
    place: profile.location,
    years: '',
    body: [profile.status],
    color: '#ffb547',
  },
  {
    id: 'moscow',
    short: 'Moscow',
    chapter: 'Stop 01 — Moscow',
    title: 'Law school',
    place: 'Moscow, Russia',
    years: '2004 — 2010',
    body: [
      'Law degree at the Moscow State Academy of Law (2004–2009).',
      'First job in 2010 as a legal assistant at Aeroflot: passenger claims and official requests.',
    ],
    color: '#ff5a4e',
  },
  {
    id: 'bank',
    short: 'The Bank',
    chapter: 'Stop 02 — The Bank',
    title: 'Lawyer · banking sector',
    place: 'Moscow, Russia',
    years: '2010 — 2015',
    body: [
      'Analysis of complex legal documentation and structured reports for management.',
      'Coordination with internal departments and external regulators.',
      'It is where I learned to be analytical, precise and structured — I still work that way.',
    ],
    color: '#6f8cff',
  },
  {
    id: 'business',
    short: 'Barcelona',
    chapter: 'Stop 03 — The Business Years',
    title: 'Founder · V&K beauty business',
    place: 'Barcelona, Spain',
    years: '2020 — 2024',
    body: [
      'After moving to Spain I ran my own small beauty business: clients and scheduling, suppliers and admin.',
      'I also handled its online presence — bookings, social media, client communication. That is what led me to software.',
    ],
    color: '#ff7eb6',
  },
  {
    id: 'bootcamp',
    short: 'Bootcamp',
    chapter: 'Stop 04 — The Bootcamp',
    title: 'Full stack web development · ISDI Coders',
    place: 'Barcelona, Spain',
    years: '2024',
    body: [
      'Full stack web development bootcamp at ISDI Coders, plus the JavaScript / full stack path at freeCodeCamp.',
    ],
    color: '#4fd1a5',
  },
  {
    id: 'ai-dev',
    short: 'AI Developer',
    chapter: 'Stop 05 — AI Developer',
    title: 'Full stack developer · Freelance / VK',
    place: 'Barcelona, Spain',
    years: 'Jan 2025 — now',
    body: [
      'I design, build and deploy full stack web apps end to end, for small local businesses and as my own products.',
      'Right now: an AI booking assistant on WhatsApp, with function calling over a real booking system.',
    ],
    color: '#b78cff',
  },
]

export type Project = {
  name: string
  /** Año si consta en el CV; vacío si no. */
  year: string
  /** Estado corto para el panel de salidas: LIVE, IN DEV, CODE… */
  status: 'Live' | 'In dev' | 'Code' | 'Private'
  tagline: string
  description: string
  stack: string[]
  links: { label: string; href: string }[]
}

export const projects: Project[] = [
  {
    name: 'Lash Angels Assistant',
    year: '2026',
    status: 'In dev',
    tagline: 'AI booking assistant on WhatsApp for a beauty studio (real client)',
    description:
      'Multilingual assistant (ES/RU/UK/EN) that handles the whole journey from the first question to the booked appointment. An LLM with function calling checks availability and creates bookings, with guardrails so it never invents times, dates or prices. Complaints, health questions and special-price requests are escalated to the owner (human-in-the-loop).',
    stack: ['Node.js', 'LLM function calling', 'WhatsApp API', 'MongoDB', 'Prompt engineering'],
    links: [],
  },
  {
    name: 'BetterMonth',
    year: '2026',
    status: 'Live',
    tagline: 'Installable PWA for 30-day habit challenges with an AI coach',
    description:
      'The AI coach has persistent memory: every message is stored in PostgreSQL and injected as context, so the conversation continues across sessions. Daily habit tracking with streaks, XP and badges, quantitative goals, an 8-area Life Wheel and push reminders.',
    stack: ['Next.js 15', 'TypeScript', 'Tailwind CSS', 'Supabase · PostgreSQL · RLS', 'Groq · LLaMA 3.3', 'PWA'],
    links: [
      { label: 'Live demo', href: 'https://better-month.vercel.app' },
      { label: 'Code', href: 'https://github.com/vicko87/BetterMonth' },
    ],
  },
  {
    name: 'IT Tenders Scraper',
    year: '2026',
    status: 'Code',
    tagline: 'AI agent that reads Spanish public IT tenders for you',
    description:
      'Finds every Spanish public tender about web, software or AI published on a given date under a budget threshold (PLACSP open data). Then it reads the tender PDFs with the Claude Agent SDK and extracts what they ask for, what they pay, how bids are scored and the deadline, as structured output.',
    stack: ['TypeScript', 'Node.js', 'Claude Agent SDK', 'JSON Schema', 'PDF parsing'],
    links: [{ label: 'Code', href: 'https://github.com/vicko87/licitaciones-scraper' }],
  },
  {
    name: 'Localist',
    year: '',
    status: 'Live',
    tagline: 'Full stack local discovery platform',
    description: 'React frontend, Node.js/Express API and MongoDB, deployed on Vercel.',
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Vercel'],
    links: [
      { label: 'Live demo', href: 'https://localist-inky.vercel.app' },
      { label: 'Code', href: 'https://github.com/vicko87/Localist-fronted' },
    ],
  },
  {
    name: 'Taller',
    year: '',
    status: 'Live',
    tagline: 'Booking and client management system',
    description: 'React + Vite frontend and a REST API with JWT authentication.',
    stack: ['React', 'Vite', 'REST API', 'JWT'],
    links: [
      { label: 'Live demo', href: 'https://taller-fronted.vercel.app' },
      { label: 'Code', href: 'https://github.com/vicko87/Taller-fronted' },
    ],
  },
  {
    name: 'Restaurante Narela',
    year: '',
    status: 'Live',
    tagline: 'Responsive restaurant website',
    description: 'Dynamic menu, dish gallery and booking form.',
    stack: ['React', 'Tailwind CSS', 'Context API'],
    links: [
      { label: 'Live demo', href: 'https://restaurante-narela.vercel.app' },
      { label: 'Code', href: 'https://github.com/vicko87/Restaurante-Narela' },
    ],
  },
]

export const skills = [
  { group: 'Frontend', items: ['React', 'Next.js', 'JavaScript', 'TypeScript', 'Tailwind CSS', 'Framer Motion'] },
  { group: 'Backend', items: ['Node.js', 'Express', 'REST APIs', 'JWT', 'MongoDB', 'PostgreSQL', 'Supabase'] },
  { group: 'AI', items: ['LLM integration', 'Function calling', 'Prompt engineering', 'Guardrails', 'Groq / LLaMA'] },
  { group: 'Tools', items: ['Git / GitHub', 'Vercel', 'Jest', 'PWA', 'Agile / Scrum'] },
]

/** Kilómetros del viaje que marca el HUD (≈ distancia en línea recta Moscú–Barcelona). */
export const TOTAL_KM = 3000

/** Enlaces del menú: a qué parada salta cada uno. */
export const navItems = [
  { label: 'About', stop: 1, anchor: 'about' },
  { label: 'Experience', stop: 2, anchor: 'about' },
  { label: 'Projects', stop: stops.length - 1, anchor: 'projects' },
  { label: 'Contact', stop: stops.length - 1, anchor: 'contact' },
]

export const tickerText = [profile.name, profile.role, ...profile.stack, 'Moscow → Barcelona']
