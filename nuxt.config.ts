// https://nuxt.com/docs/api/configuration/nuxt-config
import { joinURL } from 'ufo'

// '/' locally; the Pages workflow sets NUXT_APP_BASE_URL=/wiki/ for the project site.
const baseURL = process.env.NUXT_APP_BASE_URL || '/'

// Google Search Console's ownership check ("HTML tag" method): paste the content="..." value of the
// tag it gives you. Empty = no tag.
const googleSiteVerification = 'KmF8YsJ8c07918_0ZUEp5O1Ipu69w_aLCw8XMo4AH1E'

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
  compatibilityDate: '2026-11-29',
})
