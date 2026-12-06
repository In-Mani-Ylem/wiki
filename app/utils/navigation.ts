import type { ContentNavigationItem } from '@nuxt/content'

/** Strip trailing slashes so '/a/b/' (GitHub Pages) matches '/a/b' (navigation paths). */
export function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}

type OrderedNavItem = ContentNavigationItem & { sidebar_position?: number | null }

/**
 * Nuxt Content lists pages in filename order. Pages are named for their address
 * (`veterinary.md`), and `sidebar_position` decides where they sit in the menu.
 */
export function sortBySidebarPosition(items: OrderedNavItem[]): OrderedNavItem[] {
  return items
    .map(item => (
      item.children?.length
        ? { ...item, children: sortBySidebarPosition(item.children) }
        : item
    ))
    .sort((a, b) => {
      const ao = a.sidebar_position ?? Number.POSITIVE_INFINITY
      const bo = b.sidebar_position ?? Number.POSITIVE_INFINITY
      if (ao !== bo) return ao - bo
      return (a.title ?? '').localeCompare(b.title ?? '', 'en', { sensitivity: 'base' })
    })
}

/**
 * A folder whose only page in the menu is its own index (the Bestiary, whose creature pages are
 * hidden) is shown as a plain link with the folder's name, not a group with one entry in it.
 */
export function flattenLoneIndexes(items: OrderedNavItem[]): OrderedNavItem[] {
  return items.map((item) => {
    if (!item.children) return item
    const children = flattenLoneIndexes(item.children)
    const [only] = children
    if (children.length === 1 && only && only.path === item.path && !only.children?.length) {
      return { ...only, title: item.title, sidebar_position: item.sidebar_position }
    }
    return { ...item, children }
  })
}

/** Previous and next page, in menu order. Folder labels that are not pages are skipped. */
export function pageSurround(items: ContentNavigationItem[], currentPath: string): [ContentNavigationItem | null, ContentNavigationItem | null] {
  const flat = flattenNav(items)
  const path = normalizePath(currentPath)
  const index = flat.findIndex(item => normalizePath(item.path) === path)
  if (index === -1) return [null, null]
  return [flat[index - 1] ?? null, flat[index + 1] ?? null]
}

function flattenNav(items: ContentNavigationItem[]): ContentNavigationItem[] {
  return items.flatMap((item) => {
    const children = item.children ? flattenNav(item.children) : []
    if (item.page === false || (children.length > 0 && children.some(child => child.path === item.path))) {
      return children
    }
    const { children: _children, ...page } = item
    return [page, ...children]
  })
}

/** Whether a page appears anywhere in the menu (some pages, like the home page, are hidden). */
export function isInNavigation(items: ContentNavigationItem[], currentPath: string): boolean {
  const path = normalizePath(currentPath)
  return items.some(item =>
    (item.page !== false && normalizePath(item.path) === path)
    || (!!item.children && isInNavigation(item.children, path)),
  )
}

/**
 * Mark which navigation groups should start open: only the ones that contain
 * the current page. Nuxt UI's own check compares paths exactly, so it fails
 * when the URL has a trailing slash, which static hosting adds.
 */
export function withOpenState(items: ContentNavigationItem[], currentPath: string): ContentNavigationItem[] {
  const path = normalizePath(currentPath)
  return items.map((item) => {
    const children = item.children ? withOpenState(item.children, path) : undefined
    const open = normalizePath(item.path) === path || !!children?.some(child => child.defaultOpen)
    return { ...item, children, defaultOpen: open }
  })
}
