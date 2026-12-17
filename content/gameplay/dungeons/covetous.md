---
title: "Covetous"
sidebar_position: 2
dungeon:
  summary: "Old mines in the Mountains of Avarice, from harpies down to dragons."
  entrance: { x: 2498, y: 917 }
  closest_gate: "Minoc Moongate"
  levels:
    - name: "Entrance"
      bounds: { x: 2408, y: 847, width: 180, height: 140 }
      description: "This cave entrance in the mountains of Avarice leads to what was once the richest mines in the land, but that all changed when the miners got too deep into the mountain and uncovered the horrors that inhabited them."
      points:
        - { name: "Entrance", x: 2498, y: 917 }
    - name: "Level 1"
      bounds: { x: 5376, y: 1843, width: 136, height: 123 }
      spawn_source: imy
      spawn:
        - "Harpy"
        - "Gazer"
        - "Corpser"
        - "Headless One"
        - "Gazer Larva"
      description: "The first level of Dungeon Covetous is a long winding cave with a few larger rooms inhabited by creatures like Harpies, Gazers and Headlesses. Ways on: exit from the dungeon, passage to level 2."
    - name: "Level 2"
      bounds: { x: 5380, y: 1944, width: 242, height: 103 }
      spawn_source: imy
      spawn:
        - "Giant Black Widow"
        - "Headless One"
        - "Gazer Larva"
        - "Slime"
        - "Corpser"
      description: "The second level of Dungeon Covetous is much like the first level, a long winding cave carved by the miners in the distant past. The creatures found here are a little bit more dangerous though. Ways on: passage to level 1, passage to level 3."
    - name: "Level 3"
      bounds: { x: 5528, y: 1816, width: 106, height: 118 }
      spawn_source: imy
      spawn:
        - "Shade"
        - "Wraith"
        - "Skeleton"
        - "Spectre"
        - "Mummy"
        - "Bone Knight"
        - "Skeletal Knight"
        - "Zombie"
        - "Lich"
      description: "The third level of Dungeon Covetous looks nothing like the first two. It looks like it was once a small underground castle, complete with a throne room, dining room and temple. The discovery of this place was probably what caused the mines to become abandoned, because it is filled with powerful undead Liches. Ways on: passage to level 2, stairs to level 4, stairs to level 5."
    - name: "Level 4"
      bounds: { x: 5493, y: 1792, width: 69, height: 34 }
      spawn_source: imy
      spawn:
        - "Mummy"
        - "Rotting Corpse"
        - "Spectre"
        - "Shade"
        - "Wraith"
        - "Zombie"
      description: "The fourth level of Dungeon Covetous is often referred to as the prison level. It looks as though it once served as a prison for the upstairs keep. Ways on: stairs up to level 3."
    - name: "Level 5"
      bounds: { x: 5397, y: 1787, width: 89, height: 48 }
      spawn_source: imy
      spawn:
        - "Drake"
        - "Dragon"
      description: "The fifth and lowest level of Dungeon Covetous is actually just a large cavern deep beneath the mountains of Avarice. In the cavern is a large underground lake and a set of stairs up to the keep in the third level. Ways on: stairs up to level 3."
---

## Notes

No notes yet. If you know this dungeon on In Mani Ylem (what really spawns where, the best way through, traps, good spots), [edit this page](https://github.com/In-Mani-Ylem/wiki/edit/main/content/gameplay/dungeons/covetous.md) and add it here. Correct the creature lists at the top of the file too, and change `spawn_source: stratics` to `spawn_source: imy` for the levels you have checked.
