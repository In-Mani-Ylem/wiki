---
title: "Deceit"
sidebar_position: 2
dungeon:
  summary: "Undead crypts in the frozen mountains of Dagger Isle."
  entrance: {x: 4113, y: 431}
  levels:
  - name: "Entrance"
    bounds: {x: 4023, y: 361, width: 180, height: 140}
    spawn_source: imy
    spawn:
    - "Skeleton"
    description: "In the middle of the Frozen Mountains on Dagger Isle lies the entrance to the dungeon known as Deceit. Inside are the ancient halls filled with all manner of undead creatures."
    points:
    - {name: "Entrance", x: 4113, y: 431}
  - name: "Level 1"
    bounds: {x: 5129, y: 521, width: 109, height: 125}
    spawn_source: imy
    spawn:
    - "Lich"
    - "Skeleton"
    - "Zombie"
    - "Mummy"
    - "Water Elemental"
    - "Spectre"
    - "Ghoul"
    - "Shade"
    description: "The first level of Dungeon Deceit looks like it has once been the site for a series of terrible experiments, which is probably the cause for the massive infestation of undead creatures. Just inside the dungeon, in the first room to the left is a magical brazier that can summon a random creature when it is touched, it takes a while for it to recharge though."
  - name: "Level 2"
    bounds: {x: 5272, y: 520, width: 86, height: 118}
    spawn_source: imy
    spawn:
    - "Ghoul"
    - "Wraith"
    - "Skeleton"
    - "Zombie"
    - "Mummy"
    - "Skeletal Knight"
    - "Bone Knight"
    - "Bone Mage"
    - "Shade"
    description: "The second level of Dungeon Deceit is just like the first - completely overrun by various undead creatures. It would be easy to run past them though, if it wasn't for the many doors blocking your way further into the dungeon."
  - name: "Level 3"
    bounds: {x: 5120, y: 640, width: 118, height: 134}
    hide:
    - {x: 5196, y: 771, width: 42, height: 3}
    spawn_source: imy
    spawn:
    - "Ghoul"
    - "Wraith"
    - "Spectre"
    - "Lich"
    - "Poison Elemental"
    - "Shade"
    description: "The hallways of the third level of Dungeon Deceit are filled with swampy ground from water seeping through the ancient walls. In some rooms on the level you can even find pools of sickly green water so toxic that just going near it will poison you."
  - name: "Level 4"
    bounds: {x: 5248, y: 640, width: 94, height: 128}
    spawn_source: imy
    spawn:
    - "Ghoul"
    - "Lich"
    - "Lich Lord"
    - "Silver Serpent"
    - "Fire Elemental"
    description: "The fourth level of Dungeon Deceit houses the crypts where the most feared denizens of the dungeon dwell. This level is so far down underground that a river of lava flows through it at one spot."
---
