// https://nuxt.com/docs/api/configuration/nuxt-config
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
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  app: {
    // '/' locally; the Pages workflow sets NUXT_APP_BASE_URL=/wiki/ for the project site.
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
  },
  compatibilityDate: '2026-11-29',
})
