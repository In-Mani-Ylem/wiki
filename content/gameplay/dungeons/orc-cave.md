---
title: "Orc Cave"
sidebar_position: 2
dungeon:
  summary: "The orcs' stronghold in the hills near Yew."
  entrance: {x: 1019, y: 1448}
  closest_gate: "Yew Moongate"
  levels:
  - name: "Entrance"
    bounds: {x: 929, y: 1378, width: 180, height: 140}
    description: "During the Orc and Savage wars, the Orcs were at one point forced to retreat to these caves in the Serpent's Spine Mountains south east of Yew. Although the wars have been over for a long time now, the Orcs seem to have found their new home suitable to their needs and still have a large force stationed there."
    points:
    - {name: "Entrance", x: 1019, y: 1448}
  - name: "Level 1"
    bounds: {x: 5124, y: 1938, width: 44, height: 89}
    spawn_source: stratics
    spawn:
    - "Dire Wolf"
    - "Orc"
    - "Orcish Lord"
    description: "On the first level of the Orc Cave, the Orcs have made an extra barricade to stop those enemies who make it past the many Orcs patrolling the woods outside. Ways on: exit from the cave, down to level 2."
  - name: "Level 2"
    bounds: {x: 5280, y: 1280, width: 95, height: 111}
    spawn_source: stratics
    spawn:
    - "Corpser"
    - "Dire Wolf"
    - "Giant Rat"
    - "Giant Spider"
    - "Orc"
    - "Orcish Lord"
    - "Orcish Mage"
    description: "The second level of the Orc Cave is the largest, here the Orcs have created a makeshift city during the war. Large forges used to craft the crude weapons in their armories can be found near the stairs down to the next level. Ways on: up to level 1, down to level 3."
  - name: "Level 3"
    bounds: {x: 5262, y: 1950, width: 107, height: 101}
    spawn_source: stratics
    spawn:
    - "Earth Elemental"
    - "Orc"
    description: "The third level of the Orc Cave is constantly being expanded by the Orcs. Down here in the deep the towering Orc Brutes work the mines for ore to the forges above. Ways on: up to level 2."
---

## Notes

No notes yet. If you know this dungeon on In Mani Ylem (what really spawns where, the best way through, traps, good spots), [edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/orc-cave.md) and add it here. Correct the creature lists at the top of the file too, and change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
