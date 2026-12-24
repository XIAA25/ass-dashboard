# Design system

The dashboard has one look, used the same way on every screen: **light, flat and quiet**. This document is the
reference: a screen that needs something not described here extends this document first, then the code.

Rules for the code: [AGENTS.md](AGENTS.md).

## Status of the redesign

The look described here replaced the first one (cards, two fonts, outlined buttons) from 2026-12-24, in steps:

| Step                                                       | State |
| ---------------------------------------------------------- | ----- |
| 1. Colours, font, shared components, the page frame        | Done  |
| 2. Navigation: a sidebar on computers, a tab bar on phones | To do |
| 3. The board and its sheets: one row per activity          | To do |
| 4. Gacha, achievements, dinner                             | To do |
| 5. Admin pages (settings in tabs), login                   | To do |

Until its step is done, a screen's section below describes how it is now; its step rewrites that section.

## Principles

1. **Take away first.** Space and thin lines organise a page, never boxes, fills or bold text. Before adding something,
   ask what a player loses without it.
2. **One solid button.** A screen or a sheet has at most one `primary` button: what most people came to do. Every other
   action is text.
3. **Details are one tap away.** A screen answers its one question at a glance ("who plays, who is next, what can I
   do"). Numbers, explanations and rare actions open on demand.
4. **Labels keep their words.** What changes a player's place ("Caught up", "Priority") and rarities are shown as
   coloured labels with their name. Never as an icon or a dot alone: nobody can tell eleven rarities apart by a dot.
5. **Nothing jumps.** A row or a section keeps its height when people join or leave. Long content is cut off or counted
   ("+9"), and opens in full.
6. **Colour means something.** **Primary** marks what a player acts on, **secondary** marks information (a catch-up,
   progress, focus). Everything else is neutral.
7. **Any brand works.** Colours come from the admin's branding; shades and text colours are derived, so a bright yellow
   and a dark navy both stay readable.
8. **Phone first.** Most players hold a phone. Everything tappable is at least 44 px high, also when it looks like plain
   text; sheets come up from the bottom.

### Before adding something: a checklist

- Can it be left out, or be one tap away?
- Does a component below already do it? Use it as it is.
- Is there still at most one solid button on this screen?
- Is it set apart with space or a line, not with a box?
- Is it still right with 12 people, a 30-character name and a 360 px wide phone, in both themes?

## Themes

Each player chooses **Light**, **Dark** or **Same as my device** (the default) from the theme menu in the header.
The choice is kept on their device (`localStorage`, key `ass.theme`) and applied before the first render. The
admin's brand colours are the same in both themes; neutrals and derived shades change.

## Tokens

Tokens are CSS variables (`src/index.css`), exposed as Tailwind colours. Components use **only** these.

### Neutrals (per theme)

| Token           | Use                                                           | Light     | Dark      |
| --------------- | ------------------------------------------------------------- | --------- | --------- |
| `bg`            | Page background                                               | `#FFFFFF` | `#101013` |
| `surface`       | What floats: sheets, menus                                    | `#FFFFFF` | `#17171B` |
| `surface-2`     | Hovered rows, behind an image, a note that must stand out     | `#F5F5F7` | `#212126` |
| `border`        | The lines between rows and sections                           | `#EDEDF0` | `#26262C` |
| `border-strong` | The line under a field, a switch that is off                  | `#D3D3DA` | `#42424C` |
| `fg`            | Text                                                          | `#1B1B1F` | `#EDEDF0` |
| `fg-muted`      | Running text next to it                                       | `#4F4F59` | `#B9B9C2` |
| `fg-subtle`     | Details, field labels, quiet actions (4.5:1 on every surface) | `#6B6B76` | `#9494A0` |

### Brand (set by the admin, same in both themes)

| Token                                             | Derived from                                            | Use                                             |
| ------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| `primary`                                         | the admin's main colour                                 | The one solid button, a switch that is on       |
| `on-primary`                                      | black or white, whichever contrasts more with `primary` | Text and icons on `primary`                     |
| `primary-hover`                                   | `primary` mixed toward `fg`                             | Hover and pressed states                        |
| `primary-soft`                                    | `primary` mixed into `surface`                          | The Priority label                              |
| `primary-ink`                                     | `primary` mixed toward `fg`                             | Text actions that add or join something         |
| `secondary`                                       | the admin's second colour                               | Progress, focus                                 |
| `on-secondary`, `secondary-soft`, `secondary-ink` | as for primary                                          | The Caught up label, good news, links in a text |

`-ink` and `-soft` mix with the theme's `fg` and `surface`, so they stay readable in both themes.

### Status (fixed)

`success` (green: event running), `warning` (amber: paused), `danger` (red: errors, ending the event), each with
a `-soft` background.

### Type

One font, **Geist**, in **two weights**: 400, and 500 for what must be found first. Never 600 or 700: size and colour
make the difference. It is bundled with the app (`@fontsource`): an arcade's network may have no internet.

| Style   | Size | Weight | Use                                                    |
| ------- | ---- | ------ | ------------------------------------------------------ |
| Page    | 24   | 500    | The page's title (`Page`)                              |
| Sheet   | 20   | 500    | A sheet's title (`Sheet`)                              |
| Section | 18   | 500    | The title of a part of a page                          |
| Body    | 15   | 400    | What people read; 500 for a name to find               |
| Action  | 14   | 500    | Buttons, tabs, one line under a title (400)            |
| Small   | 13   | 400    | Details, hints, field labels, `.label`, in `fg-subtle` |

- Titles have a tracking of -0.02em. No capitals-only text.
- Text in a field is 16 px: below that, iPhones zoom in.
- Times and counts that change use `.timer` (figures of equal width).

### Space, shape, depth

- Spacing steps: 4, 8, 12, 16, 20, 24, 32, 48 px. When in doubt, the larger one.
- Lines are 1 px, in `border`. They separate; they never go all the way around something.
- Radius: 8 px for buttons, hovered rows and tinted notes, 12 px for item images, dialogs and menus, 16 px for the top of
  a bottom sheet, full for labels.
- Shadows only lift what floats (sheets, menus, a dragged row).
- A tint (`warning-soft`, `danger-soft`, `secondary-soft`) is for a message someone must not miss. Not for decoration.
- Icons are strokes of 1.5 px in the text's colour.

## Components

All in `src/components/ui/`. A screen composes them; it does not restyle them.

| Component                      | What it is                                                                                      | Rules                                                                                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Page`                         | The frame of every page: a centred column, the title, one line, the action at the right         | `width`: `form` 560 px, `list` 680 px, `wide` 880 px. The action is a text button                                                                                                                                                 |
| `Section`                      | A part of a page, with a thin line above it                                                     | Content is a vertical stack; no background, no border around it                                                                                                                                                                   |
| `Button`                       | `primary` (solid), `secondary` (text, `primary-ink`), `ghost` (quiet text), `danger` (red text) | One `primary` per screen or sheet. Text buttons in a row: `gap-6`. 40 px high on phones, 36 px from `sm`, with an invisible edge that keeps 44 px to tap; as wide as its text from `sm`, unless `wide` (login, your turn, a pull) |
| `IconButton`                   | A 44 px square button with an icon                                                              | Always an `aria-label`                                                                                                                                                                                                            |
| `CaughtUpChip`, `PriorityChip` | Labels on `secondary-soft` and `primary-soft`                                                   | Only for what changes a player's place; always with their word                                                                                                                                                                    |
| `Avatar`                       | Initials in a circle                                                                            | Being phased out: a name is enough. Not on new screens                                                                                                                                                                            |
| `SeatDots`                     | One dot per seat: filled = taken, ring = free                                                   | Only on the current board; words ("1 seat free") replace it                                                                                                                                                                       |
| `Sheet`                        | A bottom sheet on phones, a centred dialog from `sm` up                                         | Title, body, actions at the bottom; Escape and the backdrop close it (Escape: the top sheet only)                                                                                                                                 |
| `Menu`                         | A small popover list (theme, account)                                                           | Closes on choice, Escape and outside click                                                                                                                                                                                        |
| `TextField`, `ColorField`      | Label above, the value on a line                                                                | The line turns `secondary` with the focus. Errors below, in `danger-ink`                                                                                                                                                          |
| `TextArea`                     | Like `TextField`, for a few lines of text                                                       | The hint says what to write                                                                                                                                                                                                       |
| `NumberField`                  | A row: label and hint at the left, the number and its unit at the right                         | The hint gives the allowed range, in as few words as possible                                                                                                                                                                     |
| `SelectField`                  | Like `TextField`, for a choice from a fixed list: the device's own picker                       | The hint says what the choice means                                                                                                                                                                                               |
| `Switch`                       | On or off, applied at once: `primary` when on, a grey track when off                            | 44 px target; the label names what is switched                                                                                                                                                                                    |
| `RarityLabel`                  | A rarity's name on the admin's colour, with its effect                                          | Wherever a rarity is named, in lists too. Dark or white text, whichever reads best                                                                                                                                                |
| `RarityFrame`                  | The border of an item's image, in the same colour and effect                                    | The image is a square, cropped                                                                                                                                                                                                    |
| `PullBuildUp`                  | The build-up before a pull is shown, in five stages                                             | Brand colours until the last stage: only its length says how rare the pull is                                                                                                                                                     |
| `ImageFileButton`              | Picks an item's image from the device                                                           | Looks like a `secondary` button; says what is allowed under it                                                                                                                                                                    |
| `ListRow`                      | One item of a managed list: title, one detail line, an optional control at the end              | Tapping the text opens the item; `muted` when it is off. Lines between rows (`divide-y`)                                                                                                                                          |
| `ProgressBar`                  | A 2 px line in `secondary` on `border`                                                          | The numbers are written next to it; `text` says them to a screen reader                                                                                                                                                           |
| `TabLinks`                     | Two or more views of one page, as links; the current one is underlined                          | Each has its own address, so "back" works. They scroll sideways when they don't fit                                                                                                                                               |
| `TabButtons`                   | The same inside a sheet, which has no address of its own                                        | Buttons that say which one is chosen (`aria-pressed`)                                                                                                                                                                             |
| `Banner`                       | One line above the content: `info` is quiet text, `warning` is tinted                           | For closed and paused queues                                                                                                                                                                                                      |
| `Notice`                       | Good news on `secondary-soft`: a title in `secondary-ink`, its content, a close button          | Stays until it is closed; never covers the page                                                                                                                                                                                   |
| `ErrorMessage`                 | A line on `danger-soft`                                                                         | Text from `toUserMessage`                                                                                                                                                                                                         |
| `Spinner`                      | Ring in `primary`                                                                               | With a label                                                                                                                                                                                                                      |

## Layout

- Every page uses `Page`: one centred column, 16 px side padding on phones, 24 px from `sm`. The board is the exception,
  up to 1120 px wide.
- Header: 56 px on phones, 64 px from `sm`, `surface` with a line under it: logo and name, then navigation
  (from `lg`: Board, Dinner, Achievements and Gacha with the meta-game on, and for admins one "Admin" menu with their pages), then the theme and account menus. Below `lg` all pages are
  in the account menu, and the logo leads to the board.
- Board: one column on phones, two from `sm`, three from `lg`. Activities in a row are the **same height**
  (grid `stretch`); "Up next" and the button sit at the bottom (`margin-top: auto`), so they line up across the row.

### Admin pages

Settings and Branding: a page title with one line saying what the page changes, then sections. A form ends
with its one primary button; after saving, a short confirmation below it says when the change shows. Settings
groups its fields by feature, one section each ("Queue", "Dinner", "Prestige", "Gacha", "Join by QR code"); each field's hint says what it does and its range. The last section,
"Backup", has no fields: what is in the file, a `warning-soft` box saying to keep it private, and one button.

Activities is a list to manage, not a form: the title with "Add an activity" beside it, then a
`ListRow` per activity, sorted by name, each with a `Switch`. An activity that is off stays in its place, muted, with
"Off" in its detail line. Adding and editing open a sheet with the fields; on/off is only in the list. Switching off
asks first **only when someone is on the activity**, and says what happens to them ("2 plays end and 3 players leave
the queue."). While the queues are paused, a `warning` banner says why the rows and switches are disabled. An activity
with its own reward per cycle ends its detail line with it ("pays 500 coins"); an empty field in the sheet means the
default from Settings, which the hint names.

Manage achievements is the same kind of list; the detail line is the achievement as a sentence, with what it pays
("Cycles on any activity reach 1 / 3 / 10 · pays 100 / 200 / 500"). Its sheet asks for the parts of that sentence: what
counts, where (one activity, any activity, all activities together, with a hint on what that means), and one row per
level with what to reach, its reward and a button to remove it. "Resets after prestige" is a `Switch` beside its label and
a hint; it isn't there for "Times prestiged" and "Given by the admin", which never reset. "Given by the admin" has only a
reward instead of levels, and its row in the list has a "Give" button before the `Switch` while it is on: a
sheet to find a player, then one that asks "Give Champion to alice?" with what it pays, because it can't be undone. In the list, the detail line ends with "resets after
prestige". Once complete, the sentence they make shows at the end
on `secondary-soft`, and under it what saving unlocks and pays at once, asked from the server; the button waits for that
answer. Once somebody has the achievement, a note says so, and what it counts and the levels they have are disabled. The
page is reached from "Manage" on the Achievements page and from the Admin menu. Numbers in a row of two use `TextField`, sharing the width, instead of `NumberField`. Switching one off
doesn't ask first: nobody loses anything.

Players lists every account, sorted by name, under a search field. A `ListRow` opens the account's sheet, which holds
what the admin can do for that person: a reset code, "Give coins" (named after the currency), "Give free pulls" and
"Give creations" (not with the meta-game off), whose button says exactly what, because it can't be undone, and
"Ban this player", which asks first and says what happens.
Banned players are in a second section, "Banned", with the date; it is only there when someone is. Their sheet has one
action, "Unban". They are left out of the player picker.

### Manage items

A list of the rarities, each a `ListRow` with its `RarityLabel`, how many items it has and its share of the pulls. **No item
is on this page**: the admin plays too, and only opening a rarity shows its items. That page is a grid of images in a
`RarityFrame` with the name below; one opens the sheet to edit or delete it. Deleting asks first, in place.

"Change the rarities" is a page of its own, saved as a whole with one button: a row per rarity with its label, its pull
chance as a field in the row (so all of them can be balanced side by side) and up and down buttons. A line under the
list says what the chances add up to and what is missing; the button waits for exactly 100%. Tapping a label opens a
sheet with the rest: name, colour, effect, maximum creation chance, what a duplicate pays, and a live preview in both
themes. "Remove this rarity" is disabled while it has items, and says how many. Without items, but with creations waiting, a line in
`danger-ink` says how many of those are lost.

### Rarities

The admin picks each rarity's colour and one **effect**: none, shine (a streak of light now and then), glow (a soft
pulse in its colour) or rainbow (shifting colours instead of its own). The rainbow's colours are fixed: it stands for
every colour. With reduced motion, nothing moves: the glow and the rainbow stay, standing still.

### Gacha

The title with the player's balance under it, then `TabLinks`: "Pull" and "My items". With the meta-game off, there are no
tabs, like on Achievements.

**Pull**: the price and three ways to pull: once (primary), a number the player types, and "Pull as many as I
can". Every button says what it costs ("for free" when free pulls cover it), and is disabled when the player can't afford it, with one line saying so. After a prestige, a line in `secondary-ink` says how much more
their duplicates pay. A second
section counts the **waiting creations** per rarity, the rarest first, each with a "Create an item" button. With too many of them, a `warning-soft` line says why
all buttons are disabled.

**Free pulls** are named next to the balance, and a line in the section says that they are used first.

**Gift notice**: a `Notice` on top of every page, under the one about unlocks: "You got 5 Rare creations", or "You got
gifts" with a list, where gifts of the same kind are added up. It says they are from the admin and links to the gacha.

**Pulling** opens a sheet. Each pull has a build-up of one to five stages: every pull starts with the same quiet orb, and
the lower the rarity's pull chance, the further it goes (rings, then rays and a shake, then faster and larger, then every
colour). From 0.6 seconds for a common pull to 5.4 for the rarest. The chance decides, not the name, so it follows the
admin's rarities:

| Pull chance | Stages |
| ----------- | ------ |
| 20% or more | 1      |
| Below 20%   | 2      |
| Below 5%    | 3      |
| Below 1%    | 4      |
| Below 0.2%  | 5      |

Then the result: the image in its `RarityFrame`, the rarity, the name, and "New!", what the duplicate was sold for, or what
a creation is. "Show it" ends a build-up early. Several pulls follow each other by themselves; "Next" goes faster, and "Skip
all" is there until the last one. Both ways end in a **recap of all of them**: per rarity what they gave, the rarest first,
the images of the 20 rarest new items, and what the duplicates were sold for together. A single pull has no recap. Closing
the sheet is skipping: nothing is lost. With reduced motion there is no build-up, and nothing moves on by itself.

**Create an item** opens a sheet: on top a live preview (image in its `RarityFrame`, label, name), then the name, the
description and the image. The rarity is fixed. A line under the name says while typing whether it is free; "An item with
this name already exists." in `danger-ink` says nothing else about that item, and the button waits. Above the button, one
line says that the player can't change or delete it afterwards. Closing the sheet keeps the creation. Afterwards a short
confirmation shows under the list.

An item made by a player says "Created by alice", quietly, where it is shown large: after a pull, in the collection and on
the admin's sheet. One the admin added says nothing.

**My items**: how many the player has of how many there are, a search field (name and description) and "Sort by": rarity,
date or name, each both ways. By rarity, the grid is split into one section per rarity with its label and "12 of 74", also
for a rarity they have nothing of. An item opens a sheet with its image large, its rarity and its description. Nothing
says which items they miss.

In Settings, the Gacha section says what a pull pays back on average to a player who has every item, without and with the
highest prestige bonus, and warns (`warning-soft`) when the higher of the two reaches the price. It follows what is typed.

### Passwords

A new password is always typed twice; when the two differ, a line in `danger-ink` says so and the button stays
disabled. "Change my password" (account menu, players only) also asks for the current one, and ends on a short "Password changed".
"Forgot your password?" (under the login button) asks for the username, the admin's **reset code** and a new password,
then logs in. The admin creates the code from the player's sheet: large and monospaced on `surface-2`, selected whole
with one tap, with how long it works and a warning to send it privately. No copy button: browsers only allow it over
HTTPS. An admin's sheet has no such button: one line says their password is the one in the `.env` file.

### Order sheet

Each player arranges their own board: "Change the order", a quiet link at the right above the activities (hidden with one
activity), opens a sheet with one row per activity: a grip to drag it, its name, an up and a down `IconButton`.
Dragging starts **only on the grip**, so the rest of the row still scrolls the list on a phone; the other rows make
room as it moves. The buttons stay: they are the way for a keyboard and a screen reader. Nothing changes until "Save
my order"; "Back to alphabetical" removes the player's order.

### Discord sheet

"Discord messages" in the account menu, only when the arcade has a bot. One field for the player's Discord user ID,
where to find it in three steps on `surface-2`, and one primary button: "Turn on", or "Save" once they are on. The
subtitle says whether they are on; "Turn off" (ghost) appears only then.

### Achievements

The title with the player's balance under it (and "Manage" beside it for an admin), then `TabLinks`: "Mine" and
"Leaderboard".

**Mine**: a "Sort by" field, then
**every** achievement open in a list. A row has the name with the next reward (`secondary-ink`), what it
counts with the progress in words ("2 of 3 cycles"), a `ProgressBar` to the next level, and the levels already unlocked.
With "any activity" there is a row per activity. A repeatable achievement says "this run" after what it counts, and shows
only this run. With nothing left to unlock, the reward and the bar are gone.
A secret achievement they have says "Secret" there and never that levels are left; under the list, one line says how many
secret achievements are left to find. With the
meta-game off, there are no tabs: one line says so, with one button that opens the meta-game sheet.

Above the list, a **Prestige** section, once there is a repeatable achievement or the player ever prestiged:
how often they did, the achievements of this run with a `ProgressBar` to the threshold, what a prestige pays, and one
primary button, disabled until it is possible. It asks first, in a sheet that says what starts over and what stays: a
prestige can't be undone. It also says, in `secondary-ink`, how much more duplicates pay afterwards, unless that no longer
grows. In Settings, its section says how many repeatable achievements a run offers, and warns
(`warning-soft`) when that is below the threshold, because nobody can prestige then.

One the admin gives shows no progress: only its reward, and "Unlocked" once the player has it.

**Unlock notice**: a `Notice` on top of every page, above its content: "You unlocked 2 achievements", then for each its
name, what the player did for it ("3 cycles on maimai") and what it paid. The newest three are named; "And 5 more: see
your achievements" links to the page. It is not a sheet, because that could cover "Your turn", and it does not close by
itself. Closing it closes it on the player's other devices too.

**Leaderboard**: a second `TabLinks` under the first: "Achievements", "Prestiges" and "Items". One line says that whoever
got there first is higher, then a row per player: rank, avatar, name, and the number ("14 achievements").
The player's own row says "(you)".

A row opens a sheet with "14 permanent · 2 prestiges" and `TabButtons`: "Achievements" and "Items", starting on items from
the leaderboard for items. Achievements are one line each, like on "Mine" but without progress; a secret one the viewer
doesn't have only says "Secret achievement". Items are grouped per rarity, the rarest first, with "3 of 14" and a small
grid. Those the viewer doesn't have are one empty `RarityFrame` with their number and "You don't have them". The server
sends nothing else about either.

In the form, "Secret" is a second `Switch`, only there while the achievement is permanent.

### Join by QR code

A page from the account menu, for everyone, so a player can show it to a friend and the arcade can leave it on a TV. The
title with one line, then, centred, the `QrCode`, as large as fits without scrolling, and the address under it. On an address that only works on this device (localhost) there is no code but a warning `Banner`, which
links an admin to the settings.

`QrCode` is dark on light in both themes, by setting the light theme on its own box: many phones can't read the reverse.

### Meta-game sheet

"Meta-game" in the account menu, for everyone. The subtitle says whether it is on, two short paragraphs say what it is
and what switching does, and there is one button: "Turn on" (primary) or "Turn off" (text). It does not ask first:
nothing is deleted, and the same button undoes it.

### An activity on the board (fixed structure)

1. Title row: activity name (Section) and `SeatDots`. With the meta-game on, one quiet line under the name says what a cycle
   pays ("500 coins per cycle"); nothing when it pays nothing.
2. **Playing**: one row per seat in use (avatar, name, time played); a turn offer shows as a row with "Offered"
   and its countdown. Nobody: "No one is playing".
3. **Up next**: label with the number waiting and "See all"; then exactly **three reserved rows** (position,
   name, `Caught up` / `Priority` chips). Empty rows keep their space. The player's own row is tinted
   `secondary-soft`.
4. One full-width button: Join the queue / Leave the queue / Accept my turn / Done playing.

### Status block

At the top of the board, **always one place**: the turn offer if there is one, else the activity being played,
else the best place in line. The other queues the player is in follow as small chips ("Also in line: SDVX #3"),
which scroll to their activity. Not in any queue: quiet text instead of the `primary` block.

### Queue sheet

Opened from an activity's title or "See all": the full queue, playing then waiting. Tapping a player shows their
numbers: cycles tonight, forgiven cycles, catch-ups, skipped turns (numbers only, no sentence). "How is the order
decided?" explains the fair queue in four short lines, with the maximum catch-up the board reports:

- **Fewer cycles tonight on this game, earlier in line.** Same number: first come, first served.
- **Behind the others? You catch up, but one cycle at most.** You're never counted more than one cycle behind
  whoever has played this game the most tonight.
- **Anything further behind is forgiven: those cycles count as played, so they're lost.** That way nobody
  arriving late takes several turns in a row.
- **The admin can put someone first** for their next turn.

(With a maximum catch-up of 0, the second and third lines become one: "You don't catch up. Any gap … is forgiven:
those cycles count as played, so they're lost.")

**For the admin**, a player's details also hold the actions on them, only those possible now: "Put first" (waiting,
not yet prioritized), "Set playing" (offered a turn, or a seat is free), "Remove from the queue" or, while they play,
"End their play". They are text buttons: the sheet's one primary button stays the admin's own. Removing and ending
a play ask first, **in place** and naming the player, with the focus on "Cancel". "Add a player" at the bottom opens
the player picker.

### Player picker

Takes the queue sheet's place (never a sheet on a sheet for a next step); closing it goes back to the queue. A search
field, then every account with where they are now ("Playing Wacca", "#2 in line here") in a list of fixed height.
Players already in this queue are disabled. The picked one is tinted `secondary-soft`. At the bottom: "Add to the
queue" (primary) and "Set playing now", disabled when every seat is taken, with one line saying so, or saying which
play it ends.

### Dinner

One page for everyone, "Dinner", with at most one poll. The line under the title says what is open, until what time and
how long that still is. Then, as sections:

1. **The admin's**: start a poll, end the current phase, hide it from players or show it. Starting and ending ask first.
2. **What you can do now**: while voting, every restaurant as a row; tapping gives it the next rank ("1st", "2nd",
   "3rd", in `primary`), tapping again takes it away. While ordering, the shortlist to choose from and a `TextArea`.
   Both show what you answered before, and can be changed until the phase ends. "I don't want food" (ghost) is not
   final either: voting or ordering undoes it.
3. **Orders** (from ordering on): grouped **by restaurant**, ready to read out on the phone, with how many ordered and
   who still has to.
4. **Points**: a `ListRow` per restaurant with points; opening it shows who chose it first, second and third.
5. **Restaurants** (admin): a list to manage, like Activities. Off: not in the next poll.

On the board, one `Banner` while a poll runs says what to do, until when, with a link. Not for someone who wants no food.

### "Your turn"

A sheet that cannot be dismissed by tapping outside: the activity, a countdown ring in `primary`, "Accept my turn"
(primary) and "Skip this turn". When accepting ends a play elsewhere, a `secondary-soft` note says so.

## Words

- The gathering is an **event** ("Start the event", "End the event"), never an "evening": it may be an afternoon.
- Buttons say what happens: "Join the queue", "Accept my turn", "Done playing", "End the event".
- Second person, short sentences, no jargon on player screens ("cycles" and "forgiven" only in details).
- The admin **removes** a player or **ends their play**; "kick" is only a word in the code.
- Forgiven cycles are what they are for the player: **counted as played, so lost**. Never present them as a
  favour, and never as "far behind" (it depends on the setting).

## Never

- A box around content: a border on all sides or a filled panel. Lines and space do it.
- A tall or stretched solid button on a computer.
- A second solid button on a screen or in a sheet, or an outlined one.
- A weight above 500, or a second font.
- A fixed colour for anything brand-related, or `primary` on information (use `secondary`).
- A label replaced by an icon or a dot.
- A list that grows the board: long lists live in a sheet.
- Emoji as icons; icons are inline SVG with `currentColor`.
- Text below 12 px, or contrast below 4.5:1 (3:1 for 24 px and up).
