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
    hide:
    - {x: 5661, y: 1280, width: 103, height: 122}
    spawn_source: imy
    spawn:
    - "Lava Lizard"
    - "Fire Elemental"
    - "Hell Hound"
    - "Lava Serpent"
    - "Lava Snake"
    - "Giant Rat"
    - "Slime"
    - "Evil Mage"
    - "Bone Mage"
    - "Skeletal Mage"
    - "Hell Kitten"
    - "Hell Cat"
    - "Lich"
    - "Ancient Lich"
    description: "The Fire Dungeon is one of the dungeons that connects the Lost Lands to Britannia. It got its name from the huge river of lava that flows through the first level. The dungeon is infested with a large variety of monsters ranging from undead to fire based creatures. Ways on: exit to the Lost Lands, exit to Serpent's Hold, stairs down to Level 2."
  - name: "Level 2"
    bounds: {x: 5630, y: 1280, width: 137, height: 177}
    hide:
    - {x: 5662, y: 1402, width: 105, height: 55}
    spawn_source: imy
    spawn:
    - "Fire Elemental"
    - "Hell Hound"
    - "Lava Serpent"
    - "Lava Lizard"
    - "Hell Cat"
    - "Hell Kitten"
    - "Lich Lord"
    - "Efreet"
    - "Daemon"
    - "Evil Mage"
    description: "The Fire Dungeon is one of the dungeons that connects the Lost Lands to Britannia. It got its name from the huge river of lava that flows through the first level. The dungeon is infested with a large variety of monsters ranging from undead to fire based creatures. Ways on: stairs up to Level 1."
---

## Notes

- Almongin, a named ancient lich, has been found on level 1. It is an ancient lich like the others, just with its own name.

[Edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/fire.md) to add more. You can also correct the creature lists at the top of the file: change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
