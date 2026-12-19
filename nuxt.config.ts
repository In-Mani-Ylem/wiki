// https://nuxt.com/docs/api/configuration/nuxt-config
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { joinURL } from 'ufo'

// '/' locally; the Pages workflow sets NUXT_APP_BASE_URL=/wiki/ for the project site.
const baseURL = process.env.NUXT_APP_BASE_URL || '/'

// Google Search Console's ownership check ("HTML tag" method): paste the content="..." value of the
// tag it gives you. Empty = no tag.
const googleSiteVerification = 'KmF8YsJ8c07918_0ZUEp5O1Ipu69w_aLCw8XMo4AH1E'

// Pages that moved, old folder -> new folder. The build writes a small page at each old address
// that sends the reader on to the new one, keeping ?level= and the like.
const MOVED: [string, string][] = [
  ['tools/bestiary', 'world/bestiary'],
  ['gameplay/dungeons', 'world/dungeons'],
  ['gameplay/towns', 'world/towns'],
]
// Single pages that moved: old address -> new address.
const MOVED_PAGES: [string, string][] = [
  ['gameplay/monsters-animals', 'world/bestiary'],
]

function writeRedirects(publicDir: string) {
  const pages: [string, string][] = [...MOVED_PAGES]
  for (const [from, to] of MOVED) {
    pages.push([`${from}/`, to])
    for (const f of readdirSync(join('content', to))) {
      if (f.endsWith('.md') && f !== 'index.md') pages.push([`${from}/${f.slice(0, -3)}`, `${to}/${f.slice(0, -3)}`])
    }
  }
  for (const [from, to] of pages) {
    // A folder address is served from its index.html; the link is relative, so it works under any base URL.
    const file = from.endsWith('/') ? `${from}index.html` : `${from}.html`
    const href = posix.relative(from.endsWith('/') ? from : posix.dirname(from), to)
    const out = join(publicDir, file)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>This page has moved</title>`
      + `<meta name="robots" content="noindex"><link rel="canonical" href="${href}">`
      + `<script>location.replace(${JSON.stringify(href)} + location.search + location.hash)</script>`
      + `<noscript><meta http-equiv="refresh" content="0; url=${href}"></noscript></head>`
      + `<body>This page has moved to <a href="${href}">${to}</a>.</body></html>`)
  }
}

export default defineNuxtConfig({
  modules: [
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxt/content',
    '@nuxtjs/sitemap',
  ],
  // The address the site is published at, for the sitemap (/wiki/sitemap.xml). Domain only:
  // the module adds app.baseURL (/wiki/) itself.
  site: {
    url: 'https://in-mani-ylem.github.io',
    name: 'In Mani Ylem Wiki',
  },
  nitro: {
    prerender: {
      // Pages are built as map.html, not map/index.html, so /wiki/map is served as is
      // rather than redirected to /wiki/map/. Don't give public/ a folder named like a page.
      autoSubfolderIndex: false,
    },
  },
  image: {
    // Wiki images are capped to a maximum width at build time so huge uploads
    // don't slow the site down (see "Adding images" in the README).
    // The file type is kept, so the extension always matches the contents.
    quality: 80,
    // Lets map popups (components/MapPopupImg.vue) show images unchanged.
    none: {},
    densities: [1],
    ipx: {
      modifiers: {
        width: 1400,
        fit: "inside",
      },
    },
  },
  icon: {
    // Icons not in the installed sets, as SVG files in app/assets/icons: i-custom-<file name>.
    customCollections: [{ prefix: 'custom', dir: './app/assets/icons' }],
  },
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  app: {
    baseURL,
    head: {
      // Without this, browsers ask for /favicon.ico at the root of the domain, outside the wiki.
      link: [{ rel: 'icon', type: 'image/png', href: joinURL(baseURL, 'favicon.png') }],
      meta: googleSiteVerification
        ? [{ name: 'google-site-verification', content: googleSiteVerification }]
        : [],
    },
  },
  hooks: {
    // The generated site only (GitHub Pages); `npm run dev` doesn't need them.
    'nitro:init'(nitro) {
      if (!nitro.options.dev) nitro.hooks.hook('compiled', () => writeRedirects(nitro.options.output.publicDir))
    },
  },
  compatibilityDate: '2026-11-29',
})
