---
title: "Map markers"
description: "How to add places to the interactive map."
sidebar_position: 3
---

The [map](/map) shows a marker for each place listed in `content/map/felucca.json`. To add one, add a line to its `markers` list:

```json
{"type": "moongate", "name": "Buccaneer's Den Moongate", "x": 2714, "y": 2236, "content": "bucs-moongate"}
```

| Field | Required | What it is |
| --- | --- | --- |
| `type` | Yes | The kind of place, such as `moongate` or `dungeon`. It picks the icon and the filter the marker belongs to. A new type gets its own filter automatically. |
| `name` | Yes | Shown at the top of the popup and in the search box. |
| `x`, `y` | Yes | In-game coordinates. The marker is centred on that tile. |
| `content` | No | A popup page: the name of a file in `content/map/`, without `.md`. |
| `note` | No | One short line under the name, such as `entrance`. |

Remember the comma between entries, and none after the last one.

## Finding coordinates

Click any spot on the map to see its coordinates. **Copy marker** copies a line like the one above with `x` and `y` filled in; add the `type` and `name`. On a computer, the coordinates under the mouse are also shown in the bottom-left corner.

## Popup pages

For more than a name, create a markdown file in `content/map/`, for example `content/map/bucs-moongate.md`, and put its name in the marker's `content` field:

```md
---
title: "Buccaneer's Den Moongate"
---

Everything the [formatting guide](/contribute/formatting-guide) shows works here too.
Keep it short, and link to a full wiki page for anything longer.
```

The popup shows the marker's name already, so the page does not need a heading of its own.

## Linking to the map

Every popup has a **Copy link** button. The link opens the map at that spot with its popup open, so other wiki pages can point to a place: `[Buccaneer's Den](/map?x=2714&y=2236)`.

## Icons

Every type uses the same placeholder icon for now. Icons go in `public/map/icons/`, and each type is matched to its file in `MARKER_ICONS` in `app/utils/map.ts`.
