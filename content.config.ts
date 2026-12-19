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
  // A wiki page about the place, e.g. "/world/dungeons/despise", linked from the popup.
  link: z.string().optional(),
});

// A bestiary value: a number, or text when the editor isn't sure ("95?", "90-100", "unknown").
const value = z.union([z.number(), z.string()]);

// A spot in a dungeon level (stairs, a teleporter, a lever), drawn on the level's map.
const dungeonPoint = z.object({
  name: z.string(),
  x: z.number(),
  y: z.number(),
});

// One level of a dungeon (or its entrance area). Its map is the part of the world map inside
// `bounds`, so every point on it is a real game coordinate.
const dungeonLevel = z.object({
  name: z.string(),
  // The rectangle of world map tiles that holds this level.
  bounds: z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() }),
  // Rectangles inside `bounds` that belong to another level (levels sit close together on the
  // world map), darkened like everything outside the level.
  hide: z.array(z.object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })).optional(),
  // Creature names. Names that match a Bestiary page link to it.
  spawn: z.array(z.string()).optional(),
  description: z.string().optional(),
  points: z.array(dungeonPoint).optional(),
});

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: "page",
      // content/map/ holds the map's markers and popup pages, and content/data/ the data for
      // components such as the crafting tables; neither are wiki pages.
      source: { include: "**", exclude: ["map/**", "data/**"] },
      schema: z.object({
        // 'needs-review' = imported from the legacy (2007) wiki and possibly out of date.
        // Remove the field (or set to 'current') once a page has been verified.
        status: z.enum(["needs-review", "current"]).optional(),
        // Where the page's original content came from (legacy wiki archive link).
        source: z.string().optional(),
        // Menu order, lower first.
        sidebar_position: z.number().optional(),
        // Skill pages: true if the skill has the shard's anti-macro code, which stops gains from
        // using it on the same target again and again. Shows an "Anti-macro" badge by the title;
        // leave it out for skills without it.
        anti_macro: z.boolean().optional(),
        // Bestiary pages: other names players know the creature by, such as the names it has in
        // game ("Ophidian Justicar" for the Ophidian Archmage). The Bestiary and Dungeons searches
        // match them too.
        aliases: z.array(z.string()).optional(),
        // Bestiary pages (content/world/bestiary/*.md).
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
        // Dungeon pages (content/world/dungeons/*.md, except the index and spawn info).
        dungeon: z.object({
          // One line shown on the dungeon's card in the overview.
          summary: z.string().optional(),
          // Where the way in is on the world map (tile coordinates), for the "Show on map" link.
          entrance: z.object({ x: z.number(), y: z.number() }).optional(),
          // The nearest moongate or town, as plain text.
          closest_gate: z.string().optional(),
          levels: z.array(dungeonLevel),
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
          // What it names, for its lettering: water (seas, lakes, rivers) is blue, mountains are
          // spaced capitals. Leave it out for anything else (regions, islands, forests).
          kind: z.enum(["water", "mountain"]).optional(),
          // "small" for small features (lakes, groves, single spots): smaller lettering.
          size: z.enum(["small"]).optional(),
        })),
      }),
    }),

    // What each crafting skill can make, for its page's ::craft-table (components/content/CraftTable.vue):
    // one JSON file per skill in content/data/crafting/, such as tinkering.json. After adding an item or
    // changing its art or a colour's hue, run `npm run uo -- crafting` to export the art and the colours.
    crafting: defineCollection({
      type: "data",
      source: "data/crafting/*.json",
      schema: z.object({
        // The craft skill's name, as the skill column is labelled ("Tinkering").
        craft: z.string(),
        // What the colour picker is called ("Metal", "Wood"). Also its key in the address (?metal=).
        picker: z.string().optional(),
        // The materials the picker offers, first = the default. hue is the hue number in game
        // (0 = none); skill, if known, is the craft skill needed to work that material.
        colors: z.array(z.object({ name: z.string(), hue: z.number(), skill: value.optional() })).optional(),
        items: z.array(z.object({
          name: z.string(),
          // The craft menu's section, such as Tools. Also the filter's choices.
          category: z.string(),
          // Item ID in the client, in decimal. Leave out for things with no item of their own.
          art: z.number().optional(),
          // For a piece made of several tiles, such as a bed, in place of art: each tile as
          // [x, y, item ID] or [x, y, item ID, pixels down], placed as in game.
          parts: z.array(z.array(z.number())).optional(),
          // Lowest skill that can make it: a number, or text when unsure ("?").
          skill: value,
          // Other skills it needs as well, by name, such as { "Tailoring": 65 }.
          requires: z.record(z.string(), value).optional(),
          materials: z.string(),
          // Takes the colour of the material it is made from (the picker's choice).
          colored: z.boolean().optional(),
          // The hue it always has, whatever it is made from, such as a runebook's 1121.
          hue: z.number().optional(),
          // Text, or a list of points shown as bullets.
          notes: z.union([z.string(), z.array(z.string())]).optional(),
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
