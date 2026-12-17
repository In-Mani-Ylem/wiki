import { withoutTrailingSlash } from 'ufo'

// Tidies the home page's entries in the sitemap (@nuxtjs/sitemap) when the site lives under a
// base such as /wiki/:
// - The prerendered home page is also listed by its own address, /wiki, which the base is then
//   added to again: /wiki/wiki, a page that doesn't exist. That entry is dropped.
// - The home page is listed as /wiki, which GitHub Pages redirects to /wiki/; it is listed as /wiki/.
//   (Done on the finished XML, as the module takes trailing slashes off every entry.)
export default defineNitroPlugin((nitro) => {
  const base = withoutTrailingSlash(useRuntimeConfig().app.baseURL)
  if (base === '/') return
  const homeLoc = new RegExp(`(<loc>https?://[^/<]+${base})(</loc>)`, 'g')

  nitro.hooks.hook('sitemap:resolved', (ctx) => {
    ctx.urls = ctx.urls.filter((u) => u._relativeLoc !== base)
  })
  nitro.hooks.hook('sitemap:output', (ctx) => {
    ctx.sitemap = ctx.sitemap.replace(homeLoc, '$1/$2')
  })
})
