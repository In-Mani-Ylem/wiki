import { defineContentConfig, defineCollection, z } from "@nuxt/content";

// One point on the map. x and y are in-game tile coordinates, which are also
// pixels on the map image. Marker types and filter groups are in app/utils/map.ts.
const mapMarker = z.object({
  // Picks the icon and the filter group, e.g. "moongate" or "dungeon".
  type: z.string(),
  name: z.string(),
  x: z.number(),
  y: z.number(),
  // Optional popup page: the name of a file in content/map/, without ".md".
  content: z.string().optional(),
  // Short extra line shown under the name, e.g. "entrance".
  note: z.string().optional(),
});

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: "page",
      // content/map/ holds the map's markers and popup pages, which are not wiki pages.
      source: { include: "**", exclude: ["map/**"] },
      schema: z.object({
        // 'needs-review' = imported from the legacy (2007) wiki and possibly out of date.
        // Remove the field (or set to 'current') once a page has been verified.
        status: z.enum(["needs-review", "current"]).optional(),
        // Where the page's original content came from (legacy wiki archive link).
        source: z.string().optional(),
        // Menu order, lower first.
        sidebar_position: z.number().optional(),
      }),
    }),

    // Map markers. Every JSON file in content/map/data/ (and its folders) adds its markers
    // list to the map. There is one file per filter category: cities.json, npcs/vendors.json, ...
    mapMarkers: defineCollection({
      type: "data",
      source: "map/data/**/*.json",
      schema: z.object({
        markers: z.array(mapMarker),
      }),
    }),

    // Small pages shown in a marker's popup (content/map/bucs-moongate.md).
    mapNotes: defineCollection({
      type: "page",
      source: "map/**/*.md",
    }),
  },
});
