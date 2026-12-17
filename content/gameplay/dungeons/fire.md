---
title: "Fire Dungeon"
sidebar_position: 2
dungeon:
  summary: "Lava halls that link Britannia to the Lost Lands."
  entrance: {x: 2924, y: 3406}
  closest_gate: "Magincia Moongate"
  levels:
  - name: "Entrance"
    bounds: {x: 2834, y: 3336, width: 180, height: 140}
    description: "The Britannian entrance to the Fire Dungeon can be found in the cliffs just next to the north docks of Serpent's Hold."
    points:
    - {name: "Entrance", x: 2924, y: 3406}
  - name: "Lost Lands entrance"
    bounds: {x: 5667, y: 2839, width: 180, height: 140}
    description: "The Entrance to the Fire Dungeon in the Lost Lands can be found in Sak Teb, which is the volcanic region of the desert just north of the village of Papua."
    points:
    - {name: "Entrance", x: 5757, y: 2909}
  - name: "Level 1"
    bounds: {x: 5661, y: 1280, width: 227, height: 243}
    spawn_source: stratics
    spawn:
    - "Evil Mage"
    - "Evil Mage Lord"
    - "Fire Elemental"
    - "Lich Lord"
    description: "The Fire Dungeon is one of the dungeons that connects the Lost Lands to Britannia. It got its name from the huge river of lava that flows through the first level. The dungeon is infested with a large variety of monster ranging from undead to fire based creatures. Ways on: exit to the Lost Lands, exit to Serpent's Hold, stairs down to Level 2."
  - name: "Level 2"
    bounds: {x: 5630, y: 1280, width: 137, height: 177}
    spawn_source: stratics
    spawn:
    - "Daemon"
    - "Efreet"
    - "Evil Mage"
    - "Evil Mage Lord"
    - "Fire Elemental"
    - "Lich"
    - "Lich Lord"
    description: "The Fire Dungeon is one of the dungeons that connects the Lost Lands to Britannia. It got its name from the huge river of lava that flows through the first level. The dungeon is infested with a large variety of monsters ranging from undead to fire based creatures. Ways on: stairs up to Level 1."
---

## Notes

No notes yet. If you know this dungeon on In Mani Ylem (what really spawns where, the best way through, traps, good spots), [edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/fire.md) and add it here. Correct the creature lists at the top of the file too, and change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
