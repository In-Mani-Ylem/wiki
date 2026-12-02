export default defineAppConfig({
  ui: {
    colors: {
      primary: 'amber',
      neutral: 'stone',
    },
    contentNavigation: {
      slots: {
        // A little more breathing room between sidebar entries (default is py-1.5).
        link: 'py-2',
      },
    },
    prose: {
      img: {
        variants: {
          // Nuxt UI stretches markdown images without a width to fill the page (w-full).
          // Show them at their own size instead, shrinking only when they don't fit.
          width: { false: 'w-auto max-w-full h-auto' },
        },
      },
    },
  },
})
