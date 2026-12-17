---
title: "Ice Dungeon"
sidebar_position: 2
dungeon:
  summary: "Frozen passages linking the far north of Britannia to the Lost Lands."
  entrance: {x: 1997, y: 80}
  closest_gate: "Minoc Moongate"
  levels:
  - name: "Entrance"
    bounds: {x: 1907, y: 10, width: 180, height: 140}
    description: "Far to the north of the desert of Compassion lies a small lonely mountain with a small entrance in it. From this entrance an icy cold wind blows, because inside the mountain is the frozen dungeon known as Ice."
    points:
    - {name: "Entrance", x: 1997, y: 80}
  - name: "Lost Lands entrance"
    bounds: {x: 5113, y: 2258, width: 180, height: 140}
    description: "If you somehow find yourself without a boat in the frozen northern wastes of the Lost Lands, the only non-magical way to get away from the cold is to brave the depths of the Ice Dungeon, which can be found hidden in the western corner of the area."
    points:
    - {name: "Entrance", x: 5203, y: 2328}
  - name: "Level 1"
    bounds: {x: 5662, y: 126, width: 232, height: 141}
    spawn_source: stratics
    spawn:
    - "Arctic Ogre Lord"
    - "Frost Ooze"
    - "Frost Spider"
    - "Frost Troll"
    - "Giant Ice Serpent"
    - "Ice Elemental"
    - "Ice Fiend"
    - "Ice Snake"
    - "Snow Elemental"
    - "White Wyrm"
    description: "The first level of the Ice Dungeon is what has given it its name. Everywhere you look there is ice, even some of the creatures living in this icy place are made of ice. Ways on: exit to Britannia, exit to the Lost Lands, down to Level 2, down to Level 3."
  - name: "Level 2"
    bounds: {x: 5798, y: 311, width: 67, height: 74}
    spawn_source: stratics
    spawn:
    - "Ratman"
    - "Ratman Archer"
    - "Ratman Mage"
    description: "The second level of the Ice Dungeon doesn't seem to be as cold as the first, which is probably the reason why a tribe of Ratmen have built as small fort down there. Before setting foot down there you had better prepare well, both for arrows and spells. Ways on: up to Level 1."
  - name: "Level 3"
    bounds: {x: 5648, y: 294, width: 66, height: 48}
    spawn_source: stratics
    spawn:
    - "Ice Fiend"
    description: "This small structure at the bottom of the Ice Dungeon must at some point have been home to a magician of some sort. But whoever it was, it seems he got mixed up in something that was beyond his powers to control. The rooms down here are now home to a neverending number of Ice Fiends pouring forth from a magic vortex in the center of the level. Ways on: stairs up to Level 1."
---

## Notes

No notes yet. If you know this dungeon on In Mani Ylem (what really spawns where, the best way through, traps, good spots), [edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/ice.md) and add it here. Correct the creature lists at the top of the file too, and change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
