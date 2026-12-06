// https://nuxt.com/docs/api/configuration/nuxt-config
import { joinURL } from 'ufo'

// '/' locally; the Pages workflow sets NUXT_APP_BASE_URL=/wiki/ for the project site.
const baseURL = process.env.NUXT_APP_BASE_URL || '/'

export default defineNuxtConfig({
  modules: [
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxt/content',
  ],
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
    },
  },
  compatibilityDate: '2026-11-29',
})
