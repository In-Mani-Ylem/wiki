---
title: "Destard"
sidebar_position: 2
dungeon:
  summary: "Caverns west of Trinsic, home of the dragons."
  entrance: {x: 1175, y: 2637}
  closest_gate: "Skara Brae Moongate"
  levels:
  - name: "Entrance"
    bounds: {x: 1085, y: 2567, width: 180, height: 140}
    description: "On the southwestern side of the Dragonhame Mountains west of Trinsic lies the entrance to one of the most dangerous places in Britannia, Dungeon Destard. Dungeon Destard would probably best be described as a Dragon lair, but the sheer number of Dragons in there makes the word lair a bit too small really."
    points:
    - {name: "Entrance", x: 1175, y: 2637}
  - name: "Level 1"
    bounds: {x: 5114, y: 764, width: 258, height: 250}
    spawn_source: stratics
    spawn:
    - "Drake"
    - "Dragon"
    - "Water Elemental"
    description: "The first level of Dungeon Destard is basically just a very large cavern. A cavern filled with bloodthirsty Dragons and other lizards that is. At the very back of the cavern, beyond a field of deviously concealed poison gas vents, one can find a small shrine that will resurrect the unfortunate adventurers who perish in there."
  - name: "Level 2"
    bounds: {x: 5116, y: 789, width: 72, height: 100}
    spawn_source: stratics
    spawn:
    - "Daemon"
    - "Evil Mage Lord"
    - "Shadow Wyrm"
    description: "The second level of Dungeon Destard, although a bit small, is at least as dangerous as the first one. In here the impressive Shadow Wyrm dwells, a creature that seems to be made of the shadows themselves."
  - name: "Level 3"
    bounds: {x: 5124, y: 950, width: 77, height: 74}
    spawn_source: stratics
    spawn:
    - "Ancient Wyrm"
    - "Fire Elemental"
    - "Wyvern"
    description: "The lowest level of Destard is home to the most feared of the dragonkin, the Ancient Wyrm. The wyrm isn't all alone down there in the dark though, it has a few Wyvern friends as company."
---

## Notes

No notes yet. If you know this dungeon on In Mani Ylem (what really spawns where, the best way through, traps, good spots), [edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/destard.md) and add it here. Correct the creature lists at the top of the file too, and change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
