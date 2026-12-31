---
title: "Meditation"
sidebar_position: 28
status: current
source: "https://web.archive.org/web/20071205084241/http://www.inmaniylem.com/index.php?title=Server_Information#Meditation"
---

Meditation restores your mana faster. On In Mani Ylem you have to use the skill yourself to train it, and how much mana you are missing decides how hard each attempt is.

## How Meditation works here

- **Difficulty comes from missing mana.** Meditation is a difficulty-based skill. What counts is how much mana you are missing, not simply how much you have left or how much Intelligence you have.
- **No passive gains.** You only gain by actively using the skill.
- **Faster gains to make up for it.** The skill gain rate was raised to about three times the original.
- **Tamed creatures are the exception.** They can still gain Meditation passively.
- **The gain window is wide.** The server administrator has said it spans about 40 points. Exactly where it starts and ends isn't confirmed.
- **Low Intelligence can hold you back.** You can't be missing more mana than your maximum. As your skill rises, a small mana pool may no longer give you a hard enough attempt, and Meditation can become a struggle to raise.

## Finding the sweet spot

This rule of thumb gives you a mana level to aim for before you meditate:

```
Ideal mana deficit ≈ Meditation skill
Target remaining mana ≈ Maximum mana − Meditation skill
```

For example, with 100 Intelligence and 65 Meditation, start meditating at about 35 mana. You are then missing 65, the same as your skill.

::note
**Note.** This is a working model from players' testing in December 2026 and the administrator's explanations. It is not the server's confirmed formula.
::

| Intelligence | Meditation | Estimated target mana | Mana deficit |
| :---: | :---: | :---: | :---: |
| 32 | 30 | 2 | 30 |
| 48 | 44 | 4 | 44 |
| 60 | 50 | 10 | 50 |
| 80 | 60 | 20 | 60 |
| 80 | 80 | 0 | 80 |
| 100 | 50 | 50 | 50 |
| 100 | 65 | 35 | 65 |
| 100 | 80 | 20 | 80 |
| 100 | 90 | 10 | 90 |
| 100 | 100 | 0 | 100 |

These are approximate targets, not strict limits. You can still gain with somewhat more or less mana than the table shows.

## Meditation calculator

Enter your Intelligence and Meditation to see how much mana to have left when you meditate. Your maximum mana is your Intelligence.

::meditation-calculator
::

## What the messages mean

The message you get when you use Meditation tells you how the attempt went.

| System message | What it means | What to do |
| --- | --- | --- |
| You cannot focus your concentration. | The attempt failed, but you can still gain skill from it. | Keep training: try again after the skill cooldown. |
| You enter a meditative trance with some difficulty. | The attempt succeeded at a meaningful difficulty. | Keep actively using Meditation to train. |
| You easily enter a meditative trance. | The attempt was too easy to train well. | Spend more mana before trying again. If you don't have enough for another cast, let it regenerate first, then cast. |
| You are at peace. | Your mana is full, as seen while training. | Go back to casting spells. |

::note
**Note.** Failed attempts count as training too. Failing doesn't necessarily mean you are outside the skill gain window.
::

## Original server notes

The server administrator's notes from the 2007 wiki:

> - Is now correctly calculated based on the old OSI model of "the more mana you are missing, the more difficult it is to meditate".
> - Does not raise passively - meaning you have to actually use the skill to gain it. This sounds bad, but it's how it was when meditation first came out. Also, I made the gain rate almost 3 times the normal amount to make up for it.
> - Because of the previous change, tamed creatures were not able to raise meditation at all! (Duh) So I fixed that for creatures only.
