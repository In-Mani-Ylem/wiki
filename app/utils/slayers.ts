// Slayer weapon groups, for the bestiary's slayer filter. Each creature page
// lists the slayers it is vulnerable to in `creature.slayers`; this only sets
// the order and grouping in the dropdown. Names must match the pages (and
// slayers.json in uo-extract). Source: https://uoforever.com/wiki/index.php/Slayer_Types
export const SLAYER_GROUPS: { group: string, super: string, lesser: string[] }[] = [
  { group: 'Humanoid', super: 'Repond', lesser: ['Ogre Trashing', 'Orc Slaying', 'Troll Slaughter'] },
  { group: 'Undead', super: 'Silver', lesser: [] },
  {
    group: 'Elemental',
    super: 'Elemental Ban',
    lesser: ['Blood Drinking', 'Earth Shatter', 'Elemental Health', 'Flame Dousing', 'Summer Wind', 'Vacuum', 'Water Dissipation'],
  },
  { group: 'Abyss', super: 'Exorcism', lesser: ['Balron Damnation', 'Daemon Dismissal', 'Gargoyle\'s Foe'] },
  { group: 'Arachnid', super: 'Arachnid Doom', lesser: ['Scorpion\'s Bane', 'Spider\'s Death', 'Terathan'] },
  { group: 'Reptilian', super: 'Reptilian Death', lesser: ['Dragon Slaying', 'Lizardman Slaughter', 'Ophidian', 'Snake\'s Bane'] },
]
