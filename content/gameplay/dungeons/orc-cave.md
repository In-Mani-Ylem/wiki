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
    spawn_source: imy
    spawn:
    - "Gazer"
    - "Ettin"
    - "Troll"
    - "Orc"
    - "Orc Captain"
    description: "During the Orc and Savage wars, the Orcs were at one point forced to retreat to these caves in the Serpent's Spine Mountains south east of Yew. Although the wars have been over for a long time now, the Orcs seem to have found their new home suitable to their needs and still have a large force stationed there."
    points:
    - {name: "Entrance", x: 1019, y: 1448}
  - name: "Level 1"
    bounds: {x: 5124, y: 1938, width: 44, height: 89}
    spawn_source: imy
    spawn:
    - "Orc"
    - "Orcish Lord"
    - "Pig"
    description: "On the first level of the Orc Cave, the Orcs have made an extra barricade to stop those enemies who make it past the many Orcs patrolling the woods outside. Ways on: exit from the cave, down to level 2."
  - name: "Level 2"
    bounds: {x: 5280, y: 1280, width: 95, height: 111}
    spawn_source: imy
    spawn:
    - "Orc"
    - "Cow"
    - "Orcish Lord"
    - "Orcish Mage"
    - "Orc Captain"
    - "Giant Rat"
    - "Corpser"
    description: "The second level of the Orc Cave is the largest, here the Orcs have created a makeshift city during the war. Large forges used to craft the crude weapons in their armories can be found near the stairs down to the next level. Ways on: up to level 1, down to level 3."
  - name: "Level 3"
    bounds: {x: 5262, y: 1950, width: 107, height: 101}
    hide:
    - {x: 5262, y: 1963, width: 4, height: 16}
    - {x: 5262, y: 2048, width: 107, height: 3}
    spawn_source: imy
    spawn:
    - "Orc"
    - "Orcish Lord"
    - "Orc Captain"
    - "Orcish Mage"
    description: "The third level of the Orc Cave is constantly being expanded by the Orcs. Down here in the deep the Orcs work the mines for ore to the forges above. Ways on: up to level 2."
---
