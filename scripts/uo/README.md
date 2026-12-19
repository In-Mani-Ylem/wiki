# UO art exporter

Draws any item from the shard's client files in any hue, and saves the result as PNGs. Use it to make pictures for wiki pages: an item in every ore or wood, a whole crafting menu, or one item in a hue you want to try.

It reads the client's own files and colours art the same way the client and UOFiddler do.

## Do you need it?

Only if you add an item to a crafting table, change an item's picture, change a hue, or want new pictures for a page. Everything the wiki shows is already in the repo (`public/images/items/` and `app/data/item-art.json`), so editing names, skills, materials or notes in `content/data/crafting/*.json`, or running the site, needs no client at all.

## What you need

- **Node.js 22.18 or newer** (tested on 24). It runs the TypeScript directly, with no build step. Nothing to install beyond the wiki's own `npm install`.
- **The In Mani Ylem client**, not a stock UO install: the shard ships its own `Hues.mul`, and a stock one gives the wrong colours. The exporter only reads these five files, so on macOS or Linux you can copy them from a Windows install into any folder:

  | File | What it's used for |
  |---|---|
  | `Hues.mul` | The 3000 hues |
  | `Tiledata.mul` | Item names, and which art is partial hue |
  | `Art.mul`, `Artidx.mul` | The item pictures |
  | `Cliloc.enu` | Names in the craft menus |

  Upper or lower case doesn't matter. The newer `.uop` files aren't read.
- **Optional:** [UOFiddler](https://github.com/polserver/UOFiddler), to browse the art and find item IDs by eye. The exporter doesn't need it.
- **Optional:** a RunUO 2 checkout, only to generate a new crafting set with `craftlist` (see below).

## Setup

1. Tell the exporter where the client files are. It looks in `C:/Games/Ultima Online 2D` by default. Otherwise set `UO_CLIENT_DIR`, or pass `--client <folder>` to any command:

   ```sh
   # PowerShell
   $env:UO_CLIENT_DIR = "D:\UO\In Mani Ylem"
   # macOS, Linux, Git Bash
   export UO_CLIENT_DIR="$HOME/uo-client"
   ```

2. Check it works:

   ```sh
   npm run uo -- check
   ```

   This renders the wood viewer's art and hues and compares them, pixel for pixel, with the files in the repo. `All match.` means your client files and Node are right. A mismatch usually means a stock `Hues.mul` or an outdated client.

Output from `render` and `export` goes to `exports/uo/`, which git ignores; copy the images you want into `public/images/` yourself. The `crafting` command is different: it writes straight into the repo, and its files are meant to be committed.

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

A skill's page can show everything the skill makes in one table, with a colour picker (metals for Tinkering and Blacksmithing, woods for Bowcraft/Fletching and Carpentry, leathers for Tailoring) that recolours the items in the browser, as the wood viewer does. Write `::craft-table{set="tinkering"}` and `::` in the page. The items are in `content/data/crafting/<set>.json`: each has a name, category, art ID, the lowest skill that makes it, materials, notes, and `colored: true` if it takes the colour of its material. The file's `picker` names the picker ("Metal") and `colors` lists its materials, each with a hue and, if known, the skill to work it. A table without a picker (Alchemy, Inscription) leaves both out. An item that always has the same colour, such as the runebook, has `"hue"` with its hue number in decimal.

After adding an item, changing an item's art, or changing a hue, run:

```sh
npm run uo -- crafting
```

A piece made of several tiles, such as a bed, has `"parts"` in place of `"art"`: each tile as `[x, y, item ID]`, laid out as in the Manifests section below.

It writes each item's plain art to `public/images/items/<set>/<item name>.png` (such as `carpentry/small-bed-south.png`), and the pickers' colours, the art sizes and which file shows which item to `app/data/item-art.json`, and removes pictures no item uses any more. Items that share a picture, such as the ring and the gold wedding band, share the file named after the first of them. Editing skills, materials or notes needs no export. After renaming an item the table still finds its picture, and the next export renames the file to match.

To add an item to a table:

1. Find its item ID: `npm run uo -- find lantern`, or look it up in UOFiddler.
2. Check the picture, and how it looks coloured: `npm run uo -- render 0xA25 --hues ores`, then open `exports/uo/`.
3. Add a line to `content/data/crafting/<set>.json`, with `"art"` as the ID in decimal (`0xA25` is `2597`; `find` shows both), and `"colored": true` if it takes its material's colour.
4. Run `npm run uo -- crafting`, then look at the page with `npm run dev`.
5. Commit the JSON together with the new files in `public/images/items/` and `app/data/item-art.json`.

To add a table for another skill, copy an existing set file, write its `craft`, `picker` and `colors`, and put `::craft-table{set="<file name>"}` and `::` in the skill's page. A second table on the same page needs a `prefix`, so its choices are kept apart in the address: the Carpentry page's stonemasonry table is `::craft-table{set="masonry" prefix="masonry"}`, which uses `?masonry-sort=` and so on.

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
