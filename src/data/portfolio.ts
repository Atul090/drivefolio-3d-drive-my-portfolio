/**
 * Single source of truth for all site copy.
 * Everything rendered as HTML text comes from here; the 3D scene only reads
 * `systemDiagram` to lay out nodes. Edit this file, not the components.
 *
 * Content below was lifted from the current atuldeepsingh.com bundle.
 */

export type Link = { label: string; href: string; external?: boolean }

export type Metric = { value: string; label: string }

export type Project = {
  id: string
  index: string
  title: string
  kicker: string
  org: string
  status: string
  summary: string
  problem: string
  contribution: string
  decisions: string[]
  impact: Metric[]
  stack: string[]
  links: Link[]
}

export type ExperienceEntry = {
  id: string
  period: string
  start: string // ISO yyyy-mm, used to position the 3D timeline
  end: string | 'present'
  company: string
  role: string
  location: string
  kind: string
  stack: string[]
  points: { lead: string; text: string }[]
}

export type StackGroup = {
  name: string
  context: string
  items: string[]
}

export const person = {
  name: 'Atul Deep Singh',
  firstName: 'Atul',
  role: 'Software Engineer',
  company: 'Heads Up For Tails',
  companyShort: 'HUFT',
  companyNote: 'D2C pet care brand, Gurugram',
  location: 'Gurugram, India',
  timeZone: 'Asia/Kolkata',
  timeZoneLabel: 'IST',
  availability: 'Open to opportunities',
  yearsOfExperience: '2+',
  email: '999.atulsingh@gmail.com',
  siteUrl: 'https://atuldeepsingh.com',
}

export const hero = {
  headline: ['Building systems that work', 'beyond the happy path.'],
  lead:
    "I'm Atul, a software engineer focused on backend systems, APIs, data-intensive applications and the integrations that hold them together.",
  metadata: [
    { key: 'Focus', value: 'Backend systems · APIs · Integrations' },
    { key: 'Stack', value: 'Node.js · TypeScript · MongoDB · RabbitMQ' },
    { key: 'Now', value: 'Software Engineer, Heads Up For Tails' },
  ],
  figureCaption:
    'Fig. 01 — The shape of the systems I work on: webhooks and client requests through an API layer, asynchronous work on RabbitMQ, state in MongoDB and Elasticsearch.',
  /** Text narration for the failure/retry/recovery animation. Also used by the 2D fallback. */
  failureStory: [
    { state: 'publish', text: 'Order webhook verified, validated, published to the queue.' },
    { state: 'fail', text: 'Downstream worker times out. The message is not lost.' },
    { state: 'retry', text: 'Retried with exponential backoff. Idempotent, so a replay is harmless.' },
    { state: 'recover', text: 'Recovered. Written once to MongoDB, indexed in Elasticsearch.' },
    { state: 'dlq', text: 'Still failing after bounded attempts? Dead-letter queue, for a human.' },
  ],
}

export const about = {
  statement:
    "Good engineering isn't just about making software work. It's about knowing how it fails, and designing for that.",
  body: [
    "Most of what I build sits between systems that don't agree with each other: a storefront, a queue, a database, a third-party API with its own ideas about retries.",
    'The interesting work is in the trade-offs. What has to be synchronous and what can wait. What must never happen twice. What the next engineer needs to understand six months from now.',
  ],
  principles: [
    {
      index: '01',
      title: 'Failure modes first',
      detail: 'Webhooks arrive twice. Queues redeliver. Third parties time out. Design so none of that is surprising.',
    },
    {
      index: '02',
      title: 'Reliability by default',
      detail: 'HMAC-verified ingress, idempotent consumers, bounded retries with backoff, dead-letter queues for what still fails.',
    },
    {
      index: '03',
      title: 'Trade-offs on purpose',
      detail: 'REST or GraphQL, sync or async, index or aggregate — decided from what the product needs, not from the trend.',
    },
    {
      index: '04',
      title: 'Maintainable over clever',
      detail: 'Thin controllers, services shared by APIs and workers, centralised error handling, correlation IDs that follow a request end to end.',
    },
  ],
}

/** Primary stack shown as floating 3D tiles. Order matters (it's the layout order). */
export const primaryStack: { name: string; group: string; note: string }[] = [
  { name: 'Node.js', group: 'runtime', note: 'Service-oriented APIs and workers' },
  { name: 'TypeScript', group: 'language', note: 'Types at the boundary, inference inside' },
  { name: 'Express', group: 'framework', note: 'Thin controllers, centralised errors' },
  { name: 'GraphQL', group: 'api', note: 'When clients need different shapes of the same data' },
  { name: 'MongoDB', group: 'data', note: 'Schema and index design from query patterns' },
  { name: 'RabbitMQ', group: 'messaging', note: 'Buffer, retry, dead-letter' },
  { name: 'Elasticsearch', group: 'data', note: 'Search over embeddings, not just keywords' },
  { name: 'Flutter', group: 'mobile', note: 'Cross-platform APIs for the HUFT app' },
  { name: 'AWS', group: 'infra', note: 'EC2, S3, Lambda' },
  { name: 'OpenAI Embeddings', group: 'ai', note: 'Semantic product search' },
  { name: 'Google Gemini', group: 'ai', note: 'Context-guided generation in Genify' },
]

export const stackGroups: StackGroup[] = [
  {
    name: 'Backend engineering',
    context: 'Service-oriented Node.js APIs: thin controllers, validation at the boundary, centralised error handling.',
    items: ['Node.js', 'Express', 'TypeScript', 'JavaScript (ES6+)', 'GraphQL', 'REST API design', 'Java', 'Python'],
  },
  {
    name: 'Databases & data modelling',
    context: 'Schema and index design driven by query patterns; aggregation pipelines; embeddings-based search.',
    items: ['MongoDB', 'Elasticsearch', 'AWS DynamoDB', 'SQL', 'Mongo aggregation pipelines'],
  },
  {
    name: 'Frontend development',
    context: 'Admin tooling and product interfaces, including this site.',
    items: ['React', 'Next.js', 'Tailwind CSS', 'Material UI', 'Flutter'],
  },
  {
    name: 'Messaging & integrations',
    context: 'Event-driven workflows with idempotent consumers; third-party platforms treated as unreliable by default.',
    items: ['RabbitMQ', 'Webhooks (HMAC-verified)', 'Shopify Admin API', 'Google Sheets API', 'OpenAI API', 'Google Gemini API', 'Clerk'],
  },
  {
    name: 'Tools & infrastructure',
    context: 'Automated test suites in CI pipelines; cloud services on AWS and Google Cloud.',
    items: ['AWS (EC2, S3, Lambda)', 'Google Cloud Platform', 'Jenkins', 'Git', 'Selenium WebDriver', 'Vite'],
  },
]

export const experience: ExperienceEntry[] = [
  {
    id: 'huft',
    period: 'Nov 2023 — Present',
    start: '2023-11',
    end: 'present',
    company: 'Heads Up For Tails',
    role: 'Software Engineer, Backend',
    location: 'Gurugram, Haryana',
    kind: 'Full-time',
    stack: ['Node.js', 'MongoDB', 'GraphQL', 'Next.js', 'RabbitMQ', 'Elasticsearch', 'OpenAI'],
    points: [
      {
        lead: 'Shopify order integration',
        text: 'Led the integration for personalised pet products on Node.js, MongoDB, RabbitMQ, the Google Sheets API and the Shopify Admin API. Manual order processing down 80%, with better cross-team collaboration.',
      },
      {
        lead: 'Appointment booking',
        text: 'Designed and built the admin panel and services (Next.js, Node.js, Express, MongoDB) handling 1,000–1,500 appointments a day. Online scheduling drove a 70% increase in total bookings across 100+ retail stores.',
      },
      {
        lead: 'Gift card APIs',
        text: 'Secure, scalable GraphQL APIs on the Shopify Admin API and MongoDB for balance, expiry and redemption. Gift card usage up 25%.',
      },
      {
        lead: 'Store locator',
        text: 'A distance calculation API using customer geolocation to suggest nearby stores, contributing to a 10% increase in in-store sales within three months.',
      },
      {
        lead: 'Semantic search',
        text: 'A search pipeline on Elasticsearch and OpenAI embeddings, turning keyword queries into contextual results and improving product discoverability.',
      },
      {
        lead: 'Query optimisation',
        text: 'Refactored complex MongoDB queries and schemas for a 30% reduction in average API response times.',
      },
    ],
  },
  {
    id: 'rtc',
    period: 'Apr 2023 — Jul 2023',
    start: '2023-04',
    end: '2023-07',
    company: 'Round the Clock Technologies',
    role: 'Software Engineer Trainee',
    location: 'Noida, Uttar Pradesh',
    kind: 'Traineeship',
    stack: ['Java', 'Selenium WebDriver', 'Jenkins'],
    points: [
      {
        lead: 'Test automation',
        text: 'Automated end-to-end test flows for multiple client websites in Java and Selenium WebDriver, using advanced locators and dynamic XPath for 100% test coverage.',
      },
      {
        lead: 'CI/CD',
        text: 'Integrated the automated suites into Jenkins pipelines, reducing regression testing time by 60% and shortening feedback on every change.',
      },
    ],
  },
]

export const education = {
  institution: 'JSS Academy of Technical Education, Noida',
  degree: 'B.Tech, Computer Science and Engineering',
  detail: 'CGPA 7.55 · Class of 2023',
}

export const projects: Project[] = [
  {
    index: '01',
    id: 'shopify-order-integration',
    kicker: 'Webhooks · Asynchronous processing · Integrations',
    title: 'Shopify order integration',
    org: 'Heads Up For Tails',
    status: 'In production',
    summary:
      'A webhook-driven pipeline that moves orders for personalised pet products out of Shopify and into the systems and teams that fulfil them, without anyone re-keying an order.',
    problem:
      'Orders for personalised products were processed manually, order by order, across teams. Every one of them had to be read from Shopify and carried into internal tooling by hand.',
    contribution:
      'Led the project end to end: webhook ingestion from the Shopify Admin API, RabbitMQ-backed processing, MongoDB as the system of record, and a Google Sheets API integration used across teams.',
    decisions: [
      'Webhook handlers stay thin: verify the HMAC signature, validate the payload, publish to RabbitMQ, respond within milliseconds.',
      'Workers own the business logic and treat every event as idempotent, so a duplicate delivery overwrites state instead of duplicating it.',
      'Failures retry with exponential backoff and land in a dead-letter queue for inspection, rather than disappearing.',
    ],
    impact: [{ value: '80%', label: 'reduction in manual order processing' }],
    stack: ['Node.js', 'MongoDB', 'RabbitMQ', 'Shopify Admin API', 'Google Sheets API'],
    links: [
      {
        label: 'How I design these pipelines',
        href: 'https://blog.atuldeepsingh.com/#/writing/shopify-product-sync-pipeline',
        external: true,
      },
    ],
  },
  {
    index: '02',
    id: 'appointment-booking',
    kicker: 'Backend API design · Production engineering',
    title: 'Appointment booking platform',
    org: 'Heads Up For Tails',
    status: 'In production',
    summary:
      'The booking system behind in-store services at more than a hundred retail stores: an admin panel and the services underneath it, handling 1,000 to 1,500 appointments a day.',
    problem:
      'In-store service bookings needed to be scheduled online and managed from a single admin panel, and stay consistent as the retail footprint grew.',
    contribution:
      'Designed and built the admin panel in Next.js and the booking services in Node.js, Express and MongoDB, including the booking state machine and the schemas behind it.',
    decisions: [
      'The booking lifecycle is modelled as an explicit state machine, so every transition is validated rather than implied by a scatter of flags.',
      'Online scheduling opened the booking flow beyond the store counter.',
      'Query and schema optimisation on these APIs cut average response times by 30%.',
    ],
    impact: [
      { value: '1,000–1,500', label: 'appointments handled daily' },
      { value: '100+', label: 'retail stores' },
      { value: '+70%', label: 'total bookings' },
    ],
    stack: ['Next.js', 'Node.js', 'Express', 'MongoDB'],
    links: [],
  },
  {
    index: '03',
    id: 'storefront-services',
    kicker: 'GraphQL · Geolocation · Semantic search',
    title: 'Storefront services',
    org: 'Heads Up For Tails',
    status: 'In production',
    summary:
      'Three smaller services that each changed how customers find and buy things: gift cards, a store locator, and search that understands intent.',
    problem:
      'Gift cards needed balance, expiry and redemption handled reliably on top of Shopify. Customers had no easy way to find a nearby store. Keyword search matched words, not intent.',
    contribution:
      "Built each service from the API down: GraphQL for gift card balance, expiry and redemption on top of the Shopify Admin API; a distance calculation API driven by the customer's geolocation; and a search pipeline on Elasticsearch with OpenAI embeddings.",
    decisions: [
      'Gift cards exposed through GraphQL so clients ask for exactly the balance, expiry or redemption data they need.',
      "Distance calculated server-side from the customer's geolocation, so the API suggests the nearest stores directly.",
      'Keyword queries converted to embeddings and matched in Elasticsearch, turning literal matches into contextual results.',
    ],
    impact: [
      { value: '+25%', label: 'gift card usage' },
      { value: '+10%', label: 'in-store sales within 3 months' },
    ],
    stack: ['GraphQL', 'Node.js', 'MongoDB', 'Elasticsearch', 'OpenAI Embeddings', 'Shopify Admin API'],
    links: [
      {
        label: 'REST vs GraphQL: choosing for the product',
        href: 'https://blog.atuldeepsingh.com/#/writing/rest-vs-graphql',
        external: true,
      },
    ],
  },
  {
    index: '04',
    id: 'huft-mobile-apis',
    kicker: 'Mobile · Cross-platform APIs',
    title: 'HUFT mobile app APIs',
    org: 'Heads Up For Tails',
    status: 'In production',
    summary: 'Cross-platform APIs co-developed for the Flutter app, alongside the data-driven endpoints behind it.',
    problem: 'The mobile app needed the same catalogue, booking and account capabilities as the web storefront, shaped for a Flutter client.',
    contribution: 'Co-developed the API surface consumed by the Flutter app and the data-driven endpoints behind it on Node.js, Express and MongoDB, deployed on AWS.',
    decisions: [
      'One service layer shared by web and mobile, so business rules are implemented and tested once.',
      'Endpoints shaped around screens, not tables, to keep the app fast on mobile networks.',
    ],
    impact: [{ value: '+25%', label: 'monthly active users' }],
    stack: ['Node.js', 'Express', 'MongoDB', 'Flutter', 'AWS'],
    links: [],
  },
  {
    index: '05',
    id: 'genify',
    kicker: 'Full-stack · AI product',
    title: 'Genify',
    org: 'Independent',
    status: 'Live',
    summary:
      'An AI content assistant for creators: SEO-friendly articles, social posts and code snippets generated with Google Gemini, behind authenticated sessions, edited in real-time markdown.',
    problem:
      'Usable long-form output takes more than a prompt. Creators need SEO-friendly articles, social posts and code snippets they can immediately edit and ship, inside an account that is theirs.',
    contribution:
      'Designed and built the product end to end: the Next.js application, Clerk-backed authentication and session management, the Gemini integration for context-guided generation, and the Toast UI Editor for live markdown editing.',
    decisions: [
      "Generation is context-guided rather than a bare prompt, so output follows the creator's brief.",
      'Authentication and sessions delegated to Clerk instead of a hand-rolled auth layer.',
      'Markdown rendered and edited in real time with Toast UI Editor, so generated drafts are immediately workable.',
    ],
    impact: [],
    stack: ['Next.js', 'React', 'Clerk', 'Google Gemini API', 'Tailwind CSS', 'Toast UI Editor'],
    links: [
      { label: 'Open genify.atuldeepsingh.com', href: 'https://www.genify.atuldeepsingh.com', external: true },
      { label: 'Building practical AI features', href: 'https://blog.atuldeepsingh.com/#/writing/practical-ai-features', external: true },
    ],
  },
]

export const sideProjects = [
  {
    title: 'Gipher',
    description:
      'GIF search and discovery on the Giphy API: autocomplete suggestions, trending feeds, a masonry grid with infinite scroll, one-click copy.',
    stack: ['React', 'Vite', 'Tailwind CSS', 'Giphy API'],
    period: '2024',
    href: 'https://gipher.atuldeepsingh.com',
  },
  {
    title: 'Coin Pulse',
    description:
      'A crypto dashboard with live pricing and historical charts from the CoinGecko API, watchlists and shared state in React Context.',
    stack: ['React', 'Material UI', 'Chart.js', 'CoinGecko API'],
    period: '2023',
  },
]

export const links = {
  github: { label: 'GitHub', handle: 'Atul090', href: 'https://github.com/Atul090' },
  x: { label: 'X', handle: '@0xatul_', href: 'https://x.com/0xatul_' },
  leetcode: { label: 'LeetCode', handle: '999atulsingh', href: 'https://leetcode.com/u/999atulsingh/' },
  linkedin: { label: 'LinkedIn', handle: 'in/atuldeepsingh', href: 'https://linkedin.com/in/atuldeepsingh' },
  blog: { label: 'Blog', handle: 'blog.atuldeepsingh.com', href: 'https://blog.atuldeepsingh.com' },
  email: { label: 'Email', handle: person.email, href: `mailto:${person.email}` },
  /** Old site shipped a PDF at /assets/Atul_Singh-*.pdf. Drop a copy at public/resume.pdf. */
  resume: { label: 'Resume', handle: 'PDF', href: '/resume.pdf' },
}

export const contact = {
  headline: 'Have an interesting engineering problem?',
  body:
    "I'm open to full-time roles, freelance projects and interesting collaborations. Whether you want to talk through a backend challenge, an AI integration, or just say hello, my inbox is open.",
  cta: 'Write to me',
}

/* ------------------------------------------------------------------------ */
/* The world                                                                */
/* ------------------------------------------------------------------------ */

export type ZoneId = 'home' | 'about' | 'experience' | 'projects' | 'contact' | 'blog' | 'playground'

export type Zone = {
  id: ZoneId
  label: string
  /** One line shown in the HUD when you drive in. */
  hint: string
  /** Ground-plane centre (x, z) and radius in metres. */
  center: [number, number]
  radius: number
}

export const zones: Zone[] = [
  { id: 'home', label: 'Home', hint: 'Drive around to explore. Knock things over, nothing here is precious.', center: [0, 0], radius: 15 },
  { id: 'about', label: 'About', hint: 'The stack is stacked. Push it over.', center: [-40, -16], radius: 17 },
  { id: 'experience', label: 'Experience', hint: 'Follow the pillars, newest first.', center: [40, -16], radius: 17 },
  { id: 'projects', label: 'Projects', hint: 'Drive up to a board and open it.', center: [0, -56], radius: 24 },
  { id: 'contact', label: 'Contact', hint: 'The links are on the blocks. Say hello.', center: [0, 36], radius: 15 },
  { id: 'blog', label: 'Blog', hint: 'Six write-ups on backend engineering, pinned to the board. The panel has the links.', center: [-46, 40], radius: 16 },
  { id: 'playground', label: 'Playground', hint: 'Ramps, a loop and a hoop. The orange pads give you speed. Bowling at the back.', center: [46, 40], radius: 26 },
]

export const world = {
  welcome: {
    title: "Atul's garage",
    body: "I'm Atul, a backend engineer. This is the drivable version of my portfolio: drive around to see what I build and how I think about failure. Nothing in here is precious, go ahead and crash into it.",
    start: 'Start driving',
  },
  /** Shown when the world cannot run. The regular site has everything. */
  fallback: {
    body: 'This is the drivable version of my portfolio: a small 3D world you explore by car. It needs WebGL and a reasonably capable device. Everything in it is also on the regular site.',
    main: 'Go to the portfolio',
    tryAnyway: 'Try the 3D version anyway',
  },
  /** Label for links back to the regular site. */
  siteLabel: 'atuldeepsingh.com',
  controls: [
    { keys: 'W A S D / Arrows', action: 'Drive' },
    { keys: 'Shift', action: 'Boost' },
    { keys: 'Space', action: 'Brake' },
    { keys: 'E / Enter', action: 'Open what you are next to' },
    { keys: 'R', action: 'Back to start' },
    { keys: 'H', action: 'Horn' },
    { keys: 'N', action: 'Day / night' },
    { keys: 'M', action: 'Sound on / off' },
    { keys: 'Esc', action: 'Close panel' },
  ],
  /** Ground signs painted near the start. */
  signs: {
    tagline: hero.headline.join(' '),
    projects: 'Projects',
    about: 'About',
    experience: 'Experience',
    contact: 'Contact',
    blog: 'Blog',
    playground: 'Playground',
  },
}

/* ------------------------------------------------------------------------ */
/* Blog                                                                     */
/* ------------------------------------------------------------------------ */

export type BlogPost = {
  slug: string
  title: string
  description: string
  date: string // ISO yyyy-mm-dd
  readTime: string
  tags: string[]
  featured?: boolean
}

/** Posts as published on blog.atuldeepsingh.com (hash-routed: /#/writing/<slug>). Pulled 6 Dec 2026. */
export const blog = {
  url: 'https://blog.atuldeepsingh.com',
  host: 'blog.atuldeepsingh.com',
  indexUrl: 'https://blog.atuldeepsingh.com/#/writing',
  postUrl: (slug: string) => `https://blog.atuldeepsingh.com/#/writing/${slug}`,
  intro:
    'Long-form notes on backend engineering, MERN patterns, webhook pipelines and the practical side of generative AI. Mostly things I wanted to understand properly.',
  posts: [
    {
      slug: 'mern-stack-lessons',
      title: 'What I Learned Building Full-Stack Applications with the MERN Stack',
      description: 'Beyond MongoDB, Express, React, and Node.js — how the layers fit together, from request flow and aggregation pipelines to auth and production concerns.',
      date: '2026-08-07',
      readTime: '10 min',
      tags: ['mern', 'fullstack', 'mongodb'],
      featured: true,
    },
    {
      slug: 'rest-vs-graphql',
      title: 'REST vs GraphQL: Choosing the Right API for a Product',
      description: 'Neither REST nor GraphQL wins by default — the right choice depends on what your clients actually need from the API.',
      date: '2026-08-05',
      readTime: '7 min',
      tags: ['graphql', 'rest', 'api-design'],
    },
    {
      slug: 'practical-ai-features',
      title: 'Building Practical AI Features Instead of Just Calling an LLM',
      description: 'The model is only one part of the system — context retrieval, structured outputs, and model abstraction make AI features actually useful in production.',
      date: '2026-08-03',
      readTime: '9 min',
      tags: ['ai', 'llm', 'backend'],
    },
    {
      slug: 'shopify-product-sync-pipeline',
      title: 'Building a Reliable Shopify Product Sync Pipeline with Webhooks, RabbitMQ, and Node.js',
      description: 'A webhook-driven sync pipeline that keeps Shopify and MongoDB consistent in near real time — with HMAC verification, queues, and idempotent workers.',
      date: '2026-08-01',
      readTime: '9 min',
      tags: ['nodejs', 'shopify', 'rabbitmq'],
    },
    {
      slug: 'event-driven-backend-nodejs',
      title: 'From REST APIs to Event-Driven Backend Systems with Node.js',
      description: 'Separating synchronous API work from asynchronous processing — thin controllers, RabbitMQ workers, idempotent consumers, and correlation IDs.',
      date: '2026-07-28',
      readTime: '8 min',
      tags: ['nodejs', 'backend', 'rabbitmq'],
    },
    {
      slug: 'scalable-backend-apis-nodejs',
      title: 'Designing Scalable Backend APIs in Node.js: Lessons from Production',
      description: 'Architecture patterns for Node.js APIs that stay fast and maintainable under load — thin controllers, queues, pagination, and more.',
      date: '2026-07-18',
      readTime: '8 min',
      tags: ['nodejs', 'backend', 'architecture'],
    },
  ] satisfies BlogPost[],
}
