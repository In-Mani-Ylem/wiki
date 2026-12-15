# UO art exporter

Draws any item from the shard's client files in any hue, and saves the result as PNGs. Use it to make pictures for wiki pages: an item in every ore or wood, a whole crafting menu, or one item in a hue you want to try.

It reads the client's own files (`Hues.mul`, `Tiledata.mul`, `Art.mul`, `Cliloc.enu`) and colours art the same way the client and UOFiddler do. The shard ships its own `Hues.mul`, so point the exporter at the shard's client and not at a stock install. `npm run uo -- check` confirms the setup: it renders the wood viewer's art and hues and compares them, pixel for pixel, with the files in the repo.

Needs Node 24 or newer, which runs the TypeScript directly. Nothing else needs installing.

## Setup

The exporter looks for the client in `C:/Games/Ultima Online 2D`. If yours is somewhere else, set `UO_CLIENT_DIR` or pass `--client <folder>`.

Output goes to `exports/uo/`, which git ignores. Copy the images you want into `public/images/` yourself.

## Commands

```sh
npm run uo -- find bow                              # item IDs whose name contains "bow"
npm run uo -- render 0x13B2 --hues woods,1161       # the bow in every wood, and in hue 1161
npm run uo -- render 0xE43 --hues 1100-1150         # a chest in fifty hues, to pick one
npm run uo -- export scripts/uo/sets/tinkering.json # every tinkering item in every ore
npm run uo -- export scripts/uo/sets/carpentry.json --only bed
npm run uo -- palette                               # exports/uo/hues.html: all 3000 hues, searchable
npm run uo -- hue 1161                              # one hue's name and 32 colours
npm run uo -- check                                 # compare with the wood viewer's art and hues
```

Each export writes:

- one PNG per item and hue, with a transparent background
- `index.html`, a contact sheet (one item per row, one hue per column) to look them over
- `export.json`, listing every file with its art IDs and hue, and a fingerprint of the `Hues.mul` it used

Images are the raw art, as UOFiddler exports it. `--lit` brightens them the way the client draws at full light (×1.27, as the wood viewer shows). The contact sheet can also preview this with a checkbox. `--scale 2` saves them at twice the size, pixel for pixel, so small items stay crisp on a page.

## Crafting tables on the wiki

A skill's page can show everything the skill makes in one table, with a colour picker (metals for Tinkering, woods for Bowcraft/Fletching) that recolours the items in the browser, as the wood viewer does. Write `::craft-table{set="tinkering"}` and `::` in the page. The items are in `content/data/crafting/<set>.json`: each has a name, category, art ID, the lowest skill that makes it, materials, notes, and `colored: true` if it takes the colour of its material. The file's `picker` names the picker ("Metal") and `colors` lists its materials, each with a hue and, if known, the skill to work it.

After adding an item, changing an item's art, or changing a colour's hue, run:

```sh
npm run uo -- crafting
```

It writes each item's plain art to `public/images/items/<item ID>.png`, and the pickers' colours and the art sizes to `app/data/item-art.json`. Editing names, skills, materials or notes needs no export.

## Hues

`--hues` takes any mix of the following, separated by commas:

- a named set: `woods` (from `app/data/wood-colors.json`) or `ores` (RunUO's ore hues, in [`hue-sets.json`](hue-sets.json), not yet checked on the shard)
- hue numbers, as the server sets them: `0` for none, then 1 to 3000
- ranges, such as `1100-1120`

Art flagged as partial hue in tiledata colours only its grey pixels, as in game.

## Manifests

A manifest is a JSON list of items to draw. See [`sets/`](sets/).

```json
{
  "title": "Example",
  "hues": "ores",
  "items": [
    { "name": "Lantern", "group": "Misc", "art": "0xA25" },
    { "name": "Scissors", "art": "0xF9E", "plain": true },
    { "name": "Large bed", "parts": [[0, 0, "0xA83"], [0, 1, "0xA7F"], [1, 0, "0xA82"], [1, 1, "0xA7E"]], "plain": true },
    { "name": "Silverware", "art": "0x9BD", "todo": "check the art" }
  ]
}
```

| Field | Meaning |
|---|---|
| `art` | One item ID, as `0xA25` or `2597`. |
| `parts` | A piece made of several tiles, as `[x, y, id]` or `[x, y, id, dy]`. Tile x runs down-right and y down-left, as in game. `dy` moves a tile down by that many pixels (negative moves it up). |
| `plain` | Draw it only without a hue, because it never takes its material's colour. |
| `hues` | Hues for this item only, in place of the manifest's. |
| `todo` | Something left to check. Items with no art are skipped and listed. |

Any other field, such as `skill` or `resource`, is kept but not used.

### The crafting sets

[`sets/tinkering.json`](sets/tinkering.json) and [`sets/carpentry.json`](sets/carpentry.json) were generated from RunUO 2's craft definitions, keeping only the items a pre-AoS server offers:

```sh
npm run uo -- craftlist <RunUO>/Scripts/Engines/Craft/DefTinkering.cs --scripts <RunUO>/Scripts --hues ores --out scripts/uo/sets/tinkering.json
```

`--scripts` points at RunUO's `Scripts` folder. The generator reads art IDs from each item's constructor, and the tiles of each add-on deed from its addon class.

After generating them, the sets were edited by hand for the shard's changes listed in [New Craftable Items](../../content/gameplay/crafting/new-craftable-items.md), and for the wood viewer's pieces, which were checked in game. Items marked `shard` or `checked` come from those edits. Edit these files directly from now on: running `craftlist` again would overwrite the changes.
