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

// A bestiary value: a number, or text when the editor isn't sure ("95?", "90-100", "unknown").
const value = z.union([z.number(), z.string()]);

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
        // Bestiary pages (content/tools/bestiary/*.md).
        creature: z.object({
          // 'servuo' = values exported from ServUO's defaults (shows a disclaimer).
          // Set to 'edited' once the values are corrected for In Mani Ylem; the
          // export then leaves this block alone and the disclaimer disappears.
          data_source: z.enum(['servuo', 'edited']).optional(),
          type: z.string(),
          // For a rare creature: the page name of the creature it's a rare version of,
          // e.g. grey-wolf for the black wolf. It then shows under "Rare creature" in the
          // Bestiary filter, links to that page, and that page lists it.
          rare_of: z.string().optional(),
          // Extra labels on top of the type, e.g. Humanoid (still a Monster).
          tags: z.array(z.string()).optional(),
          // Slayer weapons that do extra damage to it, e.g. Reptilian Death, Snake's Bane.
          slayers: z.array(z.string()).optional(),
          // Client body IDs this creature uses.
          bodies: z.array(z.number()),
          image: z.string(),
          // Other sprites, when a creature has several looks.
          appearances: z.array(z.string()).optional(),
          // The values below take a number, or text when unsure ("95?", "90-100", "unknown"),
          // which the page shows as written.
          // Minimum Animal Taming skill to tame it (0 or below = anyone can).
          taming: z.object({ min_skill: value }).optional(),
          gold: z.object({ min: value, max: value }).optional(),
          // count = the most you can get, chance = % chance of at least one.
          drops: z.array(z.object({ item: z.string(), count: value, chance: value })).optional(),
          // Items the creature always carries (or sometimes, if flagged).
          carried: z.array(z.object({
            item: z.string(),
            amount: z.string().optional(),
            sometimes: z.boolean().optional(),
          })).optional(),
          carving: z.array(z.object({ item: z.string(), amount: value.optional() })).optional(),
          treasure_map_level: value.optional(),
          servuo_class: z.string().optional(),
        }).optional(),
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

    // Place names written on the map (islands, regions, seas), with no icon or popup. Every JSON
    // file in content/map/labels/ adds its labels list. They appear once zoomed in to `zoom`
    // (LABEL_MIN_ZOOM in app/utils/map.ts if not given).
    mapLabels: defineCollection({
      type: "data",
      source: "map/labels/**/*.json",
      schema: z.object({
        labels: z.array(z.object({
          name: z.string(),
          // In-game tile coordinates of the middle of the name.
          x: z.number(),
          y: z.number(),
          // Lowest zoom it shows at: lower for big areas, which can be named from further out.
          zoom: z.number().optional(),
        })),
      }),
    }),

    // Small pages shown in a marker's popup (content/map/bucs-moongate.md).
    mapNotes: defineCollection({
      type: "page",
      source: "map/**/*.md",
    }),
  },
});
