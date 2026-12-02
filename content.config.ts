import { defineContentConfig, defineCollection, z } from "@nuxt/content";

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: "page",
      source: "**",
      schema: z.object({
        // 'needs-review' = imported from the legacy (2007) wiki and possibly out of date.
        // Remove the field (or set to 'current') once a page has been verified.
        status: z.enum(["needs-review", "current"]).optional(),
        // Where the page's original content came from (legacy wiki archive link).
        source: z.string().optional(),
        // Menu order, lower first.
        sidebar_position: z.number().optional(),
        // Bestiary pages (content/bestiary/*.md).
        creature: z.object({
          // 'servuo' = values exported from ServUO's defaults (shows a disclaimer).
          // Set to 'edited' once the values are corrected for In Mani Ylem; the
          // export then leaves this block alone and the disclaimer disappears.
          data_source: z.enum(['servuo', 'edited']).optional(),
          type: z.string(),
          // Extra labels on top of the type, e.g. Humanoid (still a Monster).
          tags: z.array(z.string()).optional(),
          // Client body IDs this creature uses.
          bodies: z.array(z.number()),
          image: z.string(),
          // Other sprites, when a creature has several looks.
          appearances: z.array(z.string()).optional(),
          // Minimum Animal Taming skill to tame it (0 or below = anyone can).
          taming: z.object({ min_skill: z.number() }).optional(),
          gold: z.object({ min: z.number(), max: z.number() }).optional(),
          // count = the most you can get, chance = % chance of at least one.
          drops: z.array(z.object({ item: z.string(), count: z.number(), chance: z.number() })).optional(),
          // Items the creature always carries (or sometimes, if flagged).
          carried: z.array(z.object({
            item: z.string(),
            amount: z.string().optional(),
            sometimes: z.boolean().optional(),
          })).optional(),
          carving: z.array(z.object({ item: z.string(), amount: z.number() })).optional(),
          treasure_map_level: z.number().optional(),
          servuo_class: z.string().optional(),
        }).optional(),
      }),
    }),
  },
});
