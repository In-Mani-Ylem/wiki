// The label for rare versions of a creature (a page with `creature.rare_of`).
export const RARE_LABEL = 'Rare creature'

/** A creature's type plus its tags, plus "Rare creature" for a rare: a Humanoid ogre matches both "Monster" and "Humanoid". */
export function creatureLabels(c: { type: string, tags?: string[], rare_of?: string }): string[] {
  return [c.type, ...(c.rare_of ? [RARE_LABEL] : []), ...(c.tags ?? [])]
}
