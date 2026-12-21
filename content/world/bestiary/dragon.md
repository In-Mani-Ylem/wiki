---
# Generated from the game files and ServUO by uo-extract. Notes below are free to edit.
# To correct the creature values here, edit them and set data_source: edited,
# so the export keeps your values instead of overwriting them.
title: Dragon
navigation: false
creature:
  data_source: servuo
  type: Monster
  bodies:
  - 12
  - 59
  image: /images/bestiary/dragon.png
  taming:
    min_skill: 93.9
  tags:
  - Tameable
  appearances:
  - /images/bestiary/dragon-59.png
  slayers:
  - Reptilian Death
  - Dragon Slaying
  gold:
    min: 804
    max: 1300
  drops:
  - item: Gem
    count: 8
    chance: 100
  - item: Magic item
    count: 8
    chance: 88.4
  - item: Instrument
    count: 2
    chance: 4
  carving:
  - item: Meat
    amount: 19
  - item: Barbed hides
    amount: 20
  - item: Yellow scales
    amount: 7
  - item: Dragon blood
    amount: 8
  treasure_map_level: 4
  servuo_class: Dragon
---

## Notes

Dragons on In Mani Ylem come in several colours: red, gray, golden, silver, blue, green and black.

How often each colour spawns, from most to least common. The rarer colours have better stats:

- Red and gray: 50%
- Blue and green: 20%
- Golden and silver: 10%
- Black: 1%

Most colours give the dragon's melee attacks (not its breath) a slayer-like bonus, so a tamed dragon's colour matters:

- **Silver:** double damage against undead, like a silver weapon.
- **Golden:** Elemental Bane, double damage against elementals.
- **Blue:** Repond, double damage against humanoid creatures such as orcs and ogres, but not players.
- **Green:** snake and ophidian slayer, and immune to poison.
- **Black:** Dragon Slaying, double damage against dragons, according to the original server notes. Players have also reported Reptilian Death, which covers drakes and other reptiles as well. Black wyrms have the same bonus.

_Know more about this creature? [Edit this page on GitHub](https://github.com/In-Mani-Ylem/wiki/edit/main/content/world/bestiary/dragon.md) and add it here._
