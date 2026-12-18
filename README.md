# In Mani Ylem Wiki

The community wiki for the **In Mani Ylem** Ultima Online shard.

**Read it here: <https://in-mani-ylem.github.io/wiki/>**

Many pages were imported from the old 2007 wiki and are marked with a yellow
_"Imported from the legacy wiki"_ banner. A lot of that information is out of
date, so **we need your help** fixing it. You don't need to know how to code.

---

## How to contribute

You can fix a typo, update a rule, or write a whole new page, all from your
web browser. Nothing to install.

### 1. Make a free GitHub account

Go to <https://github.com/signup> and sign up. That's the only setup.

### 2. Find the page you want to change

Every page on the wiki is a text file in the
[`content`](https://github.com/In-Mani-Ylem/wiki/tree/main/content) folder.
The folders match the sections of the site:

| On the website                                | File in the `content` folder                   |
| --------------------------------------------- | ---------------------------------------------- |
| `/server/rules/`                              | `server/rules.md`                              |
| `/server/getting-started/installation-guide/` | `server/getting-started/installation-guide.md` |
| `/gameplay/housing/house-decay/`              | `gameplay/housing/house-decay.md`              |
| `/skills/anatomy/`                            | `skills/anatomy.md`                            |

The file name matches the web address. `skills/anatomy.md` is the page at
`/skills/anatomy/`.

Where a page sits in the menu comes from `sidebar_position` in the `---`
block at the top of the file. Lower numbers appear first. A folder uses the
same line in the `.navigation.yml` file inside that folder.

### 3. Edit the page

1. Open the file on GitHub and click the **pencil icon** (✏️) at the top right
   of the file.
2. If GitHub says _"You need to fork this repository to propose changes"_,
   click **Fork this repository**. This is normal and safe. It gives you your
   own copy to work in.
3. Change the text.

Pages are written in **Markdown**, which is plain text with a few simple
symbols:

```markdown
## A heading

### A smaller heading

Normal text. **Bold text.** _Italic text._

- A bullet point
- Another bullet point

1. A numbered step
2. Another step

[Link text](https://example.com)
[Link to another wiki page](/server/rules)
```

At the very top of every file is a small block between two `---` lines. **Leave
it alone**, with one exception:

- If you have checked a page and it is correct and up to date, change
  `status: needs-review` to `status: current`. That removes the yellow warning
  banner from the page.

### 4. Send in your change

1. Click the green **Commit changes…** button.
2. In the box, write a short summary of what you changed, for example
   _"Update house decay times"_.
3. Click **Propose changes**, then **Create pull request** on the next page.

That's it. A maintainer will look over your change, and if it looks good it is
merged. The website updates by itself about a minute or two later.

### Wiki contributors (people with edit access)

Regular helpers can be given **edit access** so their changes don't need to go
through a fork. If you've been added as a contributor:

1. **Accept the invitation.** GitHub emails you an invite. You can also accept
   it at <https://github.com/notifications> or on the repo page. Until you
   accept, you can't edit directly.
2. Follow steps 2 and 3 above to find and edit a page. You won't be asked to
   fork anything. You'll edit the real thing.
3. When you click **Commit changes…**, you get two choices:
   - **Commit directly to the `main` branch** for small, safe fixes such as
     typos, a corrected number or a new sentence. The live site updates in a
     minute or two.
   - **Create a new branch and start a pull request** for anything bigger, or
     whenever you're unsure. A second person can look it over before it goes
     live.
4. **Check that it worked.** After a direct commit, open the repo's
   [Actions](https://github.com/In-Mani-Ylem/wiki/actions) tab. A green ✓ means
   your change is live. A red ✗ means the site could not be built, usually
   because the `---` block at the top of a page got changed or broken. The old
   site stays up while this happens, so nothing is lost. Fix the mistake or ask
   a maintainer for help.

### Adding a brand new page

1. Open the folder where the page belongs (for example
   [`content/gameplay/dungeons`](https://github.com/In-Mani-Ylem/wiki/tree/main/content/gameplay/dungeons)).
2. Click **Add file → Create new file**.
3. Name it with a short lowercase name and `.md`, for example
   `my-dungeon.md`. Use dashes instead of spaces.
4. Paste this at the top, then write your page underneath:

   ```markdown
   ---
   title: "My Dungeon"
   sidebar_position: 2
   ---

   Write your page here.
   ```

   `sidebar_position` is where the page sits in the menu. Look at the other
   pages in the folder and use the next number (and adjust the others as needed).

5. Click **Commit changes…** → **Propose changes** → **Create pull request**,
   same as above. (Contributors with edit access can choose between committing
   directly and opening a pull request, as described above.)

### Adding images

Images (maps, screenshots, diagrams) are stored in the
[`public/images`](https://github.com/In-Mani-Ylem/wiki/tree/main/public/images)
folder, **not** next to the page. Each image has two parts: the file itself,
and one line in the page that shows it.

**Prepare the image first**

- Use `.png`, `.jpg` or `.webp`. Screenshots with lots of colour are usually
  much smaller as `.jpg`. Avoid `.gif`, because animation is lost when the
  image is resized.
- Don't worry about resizing. When the site is built, any image wider than
  **1400 pixels is shrunk automatically**, and smaller images are left alone.
  Please still keep the file **under about 5 MB**, so it uploads quickly and
  doesn't bloat the project.
- Name it in **lowercase with dashes, no spaces**, starting with the section
  it belongs to, for example `dungeons-despise-level-1.png`. Page images go
  directly in `public/images`. The sub-folders there hold the Bestiary
  pictures (`bestiary/`) and the map's icons (`icons/`, `npcs/`).
- Crop out anything private: account names, other players' chat, IP addresses.
- Only upload images you took or made yourself, or have permission to use.

**Show it on a page**

Add this line to the page where you want the image, using your own file name
and a short description of what's in the picture (the description is read out
for visually impaired readers and shown if the image fails to load):

```markdown
![Map of Despise, level 1](/images/dungeons-despise-level-1.png)
```

Readers can click an image on the site to view it larger.

**Contributors with edit access**

1. Open [`public/images`](https://github.com/In-Mani-Ylem/wiki/tree/main/public/images),
   click **Add file → Upload files**, and drag your image in.
2. Commit it directly to `main` (see _Wiki contributors_ above).
3. Edit the page and add the `![…](/images/…)` line, then commit that too.

Do the upload first so the image exists by the time the page refers to it.

**Everyone else: send images and page text in one pull request**

1. Click **Fork** at the top right of the
   [repo page](https://github.com/In-Mani-Ylem/wiki) and create the fork. This
   gives you your own copy.
2. In **your fork**, open `public/images`, click **Add file → Upload files**,
   drag your image in, and commit it directly to your fork's `main` branch.
3. Still in your fork, edit the page and add the `![…](/images/…)` line, and
   commit that to `main` too. You can edit as many files as you like.
4. On your fork's main page, click **Contribute → Open pull request**. The
   image and the text change travel together as one pull request.

**Can't get the above to work?** [Open an issue](https://github.com/In-Mani-Ylem/wiki/issues/new),
write which page the image is for, and drag the picture straight into the
comment box. GitHub will accept it there. A maintainer will add it to the
wiki for you.

### Adding YouTube videos

A YouTube video is a short block in the page. Paste it where you want the
video to appear. The site shows the thumbnail, and the video plays when a
reader presses play.

1. Open the video on YouTube.
2. Copy the video id from the address bar. In
   `https://www.youtube.com/watch?v=35SKawn2SDI`, the id is `35SKawn2SDI`
   (the part after `v=`). A short link such as `https://youtu.be/35SKawn2SDI`
   uses the same id, the part after the slash.
3. Add this to the page, with your id, the video's title, and one sentence
   about why it is here:

```markdown
::youtube{video-id="35SKawn2SDI" title="Ultima Online Retrospective | The Last Hurrah"}
YouTuber Majuular played on this shard for his popular Ultima Online retrospective.
::
```

Keep both `::` lines. They mark the start and end of the video block. The
title is shown on the card and read out for visually impaired readers. The
sentence under it is the caption. Readers can also open the video on YouTube.

### Bestiary pages

The [Bestiary](https://github.com/In-Mani-Ylem/wiki/tree/main/content/tools/bestiary)
has one page per creature, for example
[`content/tools/bestiary/daemon.md`](https://github.com/In-Mani-Ylem/wiki/blob/main/content/tools/bestiary/daemon.md). Creature
pages don't appear in the menu. Readers find them through the searchable grid
on the Bestiary page.

Each creature page has two parts.

**1. The `---` block at the top: the creature's facts**

This block holds the picture, type, gold, loot, carving and taming. The site
turns it into the panel at the top of the page. The values started out as the
standard pre-AoS values from ServUO. A small note on the page says so, until
someone checks them for this server.

This made-up example shows every line the block can have:

```yaml
---
title: Example Creature
navigation: false        # keeps the page out of the menu, leave it as is
creature:
  data_source: servuo    # servuo = standard values, edited = checked for In Mani Ylem
  type: Monster          # Monster, Animal or Sea creature
  tags:                  # extra labels, also used by the Bestiary filter
  - Humanoid
  rare_of: grey-wolf     # only for a rare version: the page name of the normal creature
  bodies:                # the creature's game graphic numbers, don't change these
  - 9
  image: /images/bestiary/example-creature.png   # file in public/images/bestiary/
  appearances:           # other looks, shown as small pictures
  - /images/bestiary/example-creature-2.png
  taming:
    min_skill: 71.1      # Animal Taming needed; 0 or below means anyone can
  gold:
    min: 380
    max: 650
  drops:                 # the Loot table
  - item: Magic item
    count: 9             # "Up to": the most you can get
    chance: 38.8         # chance of getting at least one, in %; 100 = always
  carried:               # items it always carries ("Carries" on the page)
  - item: Club
    sometimes: true      # only some of the time
  carving:
  - item: Meat
    amount: 1            # leave out if you don't know how many
  - item: Bones
  treasure_map_level: 4
---
```

Real pages only have the lines that apply. A creature with no carving or that
can't be tamed simply leaves those lines out.

**Correcting the facts.** If you know the real value on In Mani Ylem, change
the number and set `data_source: edited`. This hides the "standard values"
note and marks the page as checked, so your numbers are kept from then on. Be
careful with indentation and dashes: the `---` block is strict, and a broken
one stops the site from building. If you're unsure, put the correction in the
Notes instead.

**Other names.** If players know a creature by another name, such as its name in game, list
it under `aliases:` near the top of the page (next to `title:`, not inside `creature:`). The
Bestiary and Dungeons search boxes then find the page under that name too.

**Not sure of a number?** Write it with a `?` (`min_skill: 95?`), or as a
range (`90-100`) or a word (`unknown`). The page shows it exactly as written.

**2. Everything below the `---` block: Notes**

Below the block is a normal page that starts with `## Notes`. Write anything
useful about the creature here: where it spawns, how to fight or tame it, what
it really drops, how it differs from other servers. Use the same formatting as
any other page (see the
[Formatting Guide](https://github.com/In-Mani-Ylem/wiki/blob/main/content/contribute/formatting-guide.md)),
and replace the "No notes yet" line when you add the first note.

### Dungeon pages

Each dungeon has a page in
[`content/gameplay/dungeons`](https://github.com/In-Mani-Ylem/wiki/tree/main/content/gameplay/dungeons),
for example `shame.md`. Like a creature page, it has a `---` block at the top with
its levels, and nothing below it. The site turns the block into a tab for each level,
with a map and the creatures found there. The overview page and each creature's
"Found in" line are built from the same lists.

```yaml
dungeon:
  summary: One line for the dungeon's card on the overview page.
  entrance: {x: 1296, y: 1083}       # the way in, on the world map
  closest_gate: Britain Moongate
  levels:
  - name: "Level 1"
    bounds: {x: 5376, y: 512, width: 143, height: 128}   # the level's part of the world map
    spawn_source: stratics           # stratics = copied from UO Stratics, imy = checked here
    spawn:                           # creature names; ones with a Bestiary page get a picture and link
    - "Lizardman"
    description: "What this level is like."
```

**Correcting the spawn.** Most lists started out as UO Stratics' lists for the
official servers, which are often wrong for In Mani Ylem. Fix the names under
`spawn:` for a level you know, and change `spawn_source: stratics` to
`spawn_source: imy`. The "From Stratics, unverified" label then disappears
from that level. Use each creature's name as it appears in the Bestiary, in
the singular ("Lich Lord", not "Lich Lords"), so it gets linked.
If you've checked that nothing spawns on a level, write `spawn: []` with
`spawn_source: imy`. The page then says "Nothing spawns here."

### Not comfortable editing?

You can still help. [Open an issue](https://github.com/In-Mani-Ylem/wiki/issues/new)
and tell us which page is wrong and what it should say. Someone else can make
the edit.

### A few ground rules

- Only write what you know to be true for **this** server. If you're not sure,
  say so in your pull request or open an issue instead.
- Keep it friendly and keep it useful. Short and accurate beats long and
  guessed.
- One topic per pull request makes changes quicker to review.

---

## For maintainers

### Reviewing changes

Pull requests appear under the
[Pull requests](https://github.com/In-Mani-Ylem/wiki/pulls) tab. Review the
change and merge it. Every merge or direct commit to `main` automatically
rebuilds and publishes the site with GitHub Actions (see
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). You can watch
progress under the **Actions** tab. If a build fails, the previous version of
the site stays live.

### Adding wiki contributors

Giving someone **Write** access lets them edit pages directly (see
_Wiki contributors_ above) without being able to change repository settings.

**Best for several helpers: a team**

1. Go to the organisation's **People** page and invite the person to the
   organisation, if they aren't a member yet.
2. Go to the organisation's **Teams** page → **New team**, and name it
   something like `wiki-contributors`.
3. Add the people to the team.
4. In this repo go to **Settings → Collaborators and teams → Add teams**, pick
   the team, and set its role to **Write**.

New helpers later only need to be added to the team.

**For a one-off helper who isn't in the organisation**

Go to **Settings → Collaborators and teams → Add people**, enter their GitHub
username and choose the **Write** role. They become an outside collaborator on
this repo only.

**Roles in short**

| Role  | What it's for                                                                 |
| ----- | ----------------------------------------------------------------------------- |
| Read  | Anyone. The repo is public, so everybody can already read it.                 |
| Write | Wiki contributors. They can edit pages, commit and merge pull requests.       |
| Admin | Trusted maintainers. They can also change settings, such as Pages and access. |

Anyone _without_ access can still contribute by forking and opening a pull
request, as described at the top of this page.

**Optional: require reviews.** If you'd rather no one commits straight to
`main`, go to **Settings → Rules → Rulesets** and require a pull request before
merging into `main`. Contributors then always go through a pull request, and
you review and merge.

### Google search

Every build writes a sitemap listing every page, at
<https://in-mani-ylem.github.io/wiki/sitemap.xml>. Google doesn't look for it
by itself, because the site lives under `/wiki/`, so it has to be submitted in
[Google Search Console](https://search.google.com/search-console):

1. Add a **URL prefix** property for `https://in-mani-ylem.github.io/wiki/`.
   A "Domain" property isn't possible on github.io.
2. Choose the **HTML tag** check. Copy the `content="..."` value from the tag
   Google shows and paste it into `googleSiteVerification` at the top of
   [`nuxt.config.ts`](nuxt.config.ts). Once the site has rebuilt, click
   **Verify**. Leave the tag in place: Google checks it again from time to time.
3. Under **Sitemaps**, submit `sitemap.xml`.
4. Under **URL Inspection**, enter the home page's address and click
   **Request indexing**.

Pages are built as `map.html` rather than `map/index.html`, so `/wiki/map` is
served without a redirect. For the same reason, don't give `public/` a folder
named like a page. The world map image is in `public/images/` because of this.

## Running the site locally

Only needed if you want to preview changes on your own computer or work on the
site's code. Requires [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install     # install dependencies
npm run dev     # start a preview at http://localhost:3000
npm run generate  # build the static site into .output/public
```

Item pictures for the crafting tables (such as the one on the Tinkering page) are
made from the shard's client files with `npm run uo`. You only need it to add
items or change pictures; see [scripts/uo/README.md](scripts/uo/README.md) for
what it needs and how to set it up.

Built with [Nuxt](https://nuxt.com), [Nuxt Content](https://content.nuxt.com)
and [Nuxt UI](https://ui.nuxt.com), and hosted on GitHub Pages.
