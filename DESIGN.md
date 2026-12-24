# Design system

The dashboard has one look, used the same way on every screen. This document is the reference: a screen that
needs something not described here extends this document first, then the code.

Mockups: the "Arcade dashboard redesign" canvas (2026-12-21). Rules for the code: [AGENTS.md](AGENTS.md).

## Principles

1. **Quiet surfaces, one loud colour.** The arcade's **primary** colour marks only what a player acts on (the
   main button, "your turn", their status). The **secondary** colour marks information (a catch-up, a player's
   own row, links). Everything else is calm neutrals.
2. **One glance, one action.** Each card answers "who plays, who is next, what can I do" and has one main
   button. Details (cycles, forgiven cycles, skips) are one tap away, never on the board.
3. **Nothing jumps.** A card keeps its structure and height when people join or leave: the board shows the next
   three in line in reserved space, and the full queue opens in a sheet.
4. **Any brand works.** Colours come from the admin's branding; shades and text colours are derived, so a
   bright yellow or a dark navy both stay readable.
5. **Phone first.** Most players hold a phone. Touch targets are at least 44 px; sheets come up from the bottom.

## Themes

Each player chooses **Light**, **Dark** or **Same as my device** (the default) from the theme menu in the header.
The choice is kept on their device (`localStorage`, key `ass.theme`) and applied before the first render. The
admin's brand colours are the same in both themes; neutrals and derived shades change.

## Tokens

Tokens are CSS variables (`src/index.css`), exposed as Tailwind colours. Components use **only** these.

### Neutrals (per theme)

| Token           | Use                                                    | Light     | Dark      |
| --------------- | ------------------------------------------------------ | --------- | --------- |
| `bg`            | Page background                                        | `#F7F7F8` | `#0F0F13` |
| `surface`       | Cards, header, sheets                                  | `#FFFFFF` | `#1A1A21` |
| `surface-2`     | Subtle fills: avatars, selected nav, stat tiles        | `#EFEFF2` | `#24242C` |
| `border`        | Card and header borders                                | `#E6E6EA` | `#2C2C36` |
| `border-strong` | Outlined buttons, inputs                               | `#D9D9DF` | `#3A3A46` |
| `fg`            | Text                                                   | `#17171C` | `#F2F2F5` |
| `fg-muted`      | Secondary text                                         | `#4A4A55` | `#C9C9D1` |
| `fg-subtle`     | Labels, positions, captions (still 4.5:1 on `surface`) | `#6B6B76` | `#A1A1AD` |

### Brand (set by the admin, same in both themes)

| Token                                             | Derived from                                            | Use                                                    |
| ------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------ |
| `primary`                                         | the admin's main colour                                 | Main buttons, the status block, "your turn", seat dots |
| `on-primary`                                      | black or white, whichever contrasts more with `primary` | Text and icons on `primary`                            |
| `primary-hover`                                   | `primary` mixed toward `fg`                             | Hover and pressed states                               |
| `primary-soft`                                    | `primary` mixed into `surface`                          | Tinted backgrounds (the Priority chip)                 |
| `primary-ink`                                     | `primary` mixed toward `fg`                             | `primary` used as text on `surface`                    |
| `secondary`                                       | the admin's second colour                               | Accents                                                |
| `on-secondary`, `secondary-soft`, `secondary-ink` | as for primary                                          | Caught-up chip, the player's own row, links, focus     |

`-ink` and `-soft` mix with the theme's `fg` and `surface`, so they stay readable in both themes.

### Status (fixed)

`success` (green: event running), `warning` (amber: paused), `danger` (red: errors, ending the event), each with
a `-soft` background.

### Type

| Style   | Font                           | Size / weight                                     | Use                                        |
| ------- | ------------------------------ | ------------------------------------------------- | ------------------------------------------ |
| Display | Space Grotesk                  | 28 / 700                                          | Page titles, the status block's main line  |
| Title   | Space Grotesk                  | 18 / 600                                          | Card titles (activity names), sheet titles |
| Body    | Inter                          | 15 / 400-500                                      | Everything people read                     |
| Small   | Inter                          | 13                                                | Secondary details                          |
| Label   | Inter                          | 12 / 600, uppercase, tracking 0.08em, `fg-subtle` | Section labels ("Playing", "Up next")      |
| Timer   | Space Grotesk, tabular figures | 15 / 600                                          | Times played, countdowns                   |

Both fonts are bundled with the app (`@fontsource`): an arcade's network may have no internet.

### Space, shape, depth

- Spacing steps: 4, 8, 12, 16, 24, 32 px.
- Radius: 8 px small controls, 12 px buttons and inputs, 16 px cards, 24 px sheets, full for chips and avatars.
- Borders separate; shadows only lift what floats (sheets, menus, dialogs).
- Touch targets at least 44 px high.

## Components

All in `src/components/ui/`. A screen composes them; it does not restyle them.

| Component                 | What it is                                                                                | Rules                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `Button`                  | `primary`, `secondary` (outlined), `ghost`, `danger`; sizes `md` (44 px) and `lg` (52 px) | One `primary` per card, sheet or form                                                             |
| `IconButton`              | A 44 px square button with an icon                                                        | Always an `aria-label`                                                                            |
| `Chip`                    | `caught-up` (secondary), `priority` (primary), `neutral`                                  | Only for what changes a player's place                                                            |
| `Avatar`                  | Initials in a circle                                                                      | `secondary-soft` for the logged-in player, `surface-2` for others                                 |
| `SeatDots`                | One dot per seat: filled = taken, ring = free                                             | Always with an `aria-label` ("2 of 3 seats taken")                                                |
| `Card`                    | `surface`, `border`, 16 px radius, 16-18 px padding                                       | Content is a vertical stack                                                                       |
| `Sheet`                   | A bottom sheet on phones, a centred dialog from `sm` up                                   | Title, body, actions at the bottom; Escape and the backdrop close it (Escape: the top sheet only) |
| `Menu`                    | A small popover list (theme, account)                                                     | Closes on choice, Escape and outside click                                                        |
| `TextField`, `ColorField` | Label above, 44 px control                                                                | Errors below, in `danger`                                                                         |
| `TextArea`                | Like `TextField`, for a few lines of text                                                 | The hint says what to write                                                                       |
| `NumberField`             | Like `TextField`, for a whole number, with its unit after the control ("seconds")         | The hint gives the allowed range                                                                  |
| `SelectField`             | Like `TextField`, for a choice from a fixed list: the device's own picker                 | The hint says what the choice means                                                               |
| `Switch`                  | On or off, applied at once: `primary` when on, a grey track when off                      | 44 px target; the label names what is switched                                                    |
| `RarityLabel`             | A rarity's name on the admin's colour, with its effect                                    | Dark or white text, whichever reads best                                                          |
| `RarityFrame`             | The border of an item's image, in the same colour and effect                              | The image is a square, cropped                                                                    |
| `PullBuildUp`             | The build-up before a pull is shown, in five stages                                       | Brand colours until the last stage: only its length says how rare the pull is                     |
| `ImageFileButton`         | Picks an item's image from the device                                                     | Outlined; says what is allowed under it                                                           |
| `ListRow`                 | One item of a managed list: title, one detail line, an optional control at the end        | Tapping the text opens the item; `muted` when it is off                                           |
| `ProgressBar`             | A thin bar in `secondary` on `surface-2`                                                  | The numbers are written next to it; `text` says them to a screen reader                           |
| `TabLinks`                | Two or more views of one page, as links in a `surface-2` track                            | The current one on `surface`; each has its own address, so "back" works                           |
| `TabButtons`              | The same inside a sheet, which has no address of its own                                  | Buttons that say which one is chosen (`aria-pressed`)                                             |
| `Banner`                  | A full-width notice: `info`, `warning`                                                    | For closed and paused queues                                                                      |
| `Notice`                  | Good news on `secondary-soft`: a title in `secondary-ink`, its content, a close button    | Stays until it is closed; never covers the page                                                   |
| `ErrorMessage`            | `danger-soft` box                                                                         | Text from `toUserMessage`                                                                         |
| `Spinner`                 | Ring in `primary`                                                                         | With a label                                                                                      |

## Layout

- Page: `bg`, content `max-width` 1120 px, 16 px side padding on phones, 24 px from `sm`.
- Header: 56 px on phones, 64 px from `sm`, `surface` with a bottom border: logo and name, then navigation
  (from `lg`: Board, Dinner, Achievements and Gacha with the meta-game on, and for admins one "Admin" menu with their pages), then the theme and account menus. Below `lg` all pages are
  in the account menu, and the logo leads to the board.
- Board: one column on phones, two from `sm`, three from `lg`. Cards in a row are the **same height**
  (grid `stretch`); inside a card, "Up next" and the button sit at the bottom (`margin-top: auto`), so they line
  up across the row.

### Admin pages

Settings and Branding: a page title (Display) with one line saying what the page changes, then cards. A form ends
with its one primary button; after saving, a short confirmation below it says when the change shows. Settings
groups its fields by feature, one card each ("Queue", "Dinner", "Prestige", "Gacha", "Join by QR code"); each field's hint says what it does and its range. The last card,
"Backup", has no fields: what is in the file, a `warning-soft` box saying to keep it private, and one button.

Activities is a list to manage, not a form: the title with "Add an activity" beside it, then one card with a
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
reward instead of levels, and its row in the list has a "Give" button (outlined) before the `Switch` while it is on: a
sheet to find a player, then one that asks "Give Champion to alice?" with what it pays, because it can't be undone. In the list, the detail line ends with "resets after
prestige". Once complete, the sentence they make shows at the end
on `secondary-soft`, and under it what saving unlocks and pays at once, asked from the server; the button waits for that
answer. Once somebody has the achievement, a note says so, and what it counts and the levels they have are disabled. The
page is reached from "Manage" on the Achievements page and from the Admin menu. Numbers in a row of two use `TextField`, sharing the width, instead of `NumberField`. Switching one off
doesn't ask first: nobody loses anything.

Players lists every account, sorted by name, under a search field. A `ListRow` opens the account's sheet, which holds
what the admin can do for that person: a reset code, "Give coins" (named after the currency), "Give free pulls" and
"Give creations" (outlined; not with the meta-game off), whose button says exactly what, because it can't be undone, and
"Ban this player", which asks first and says what happens.
Banned players are in a second card, "Banned", with the date; it is only there when someone is. Their sheet has one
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

**Pull**: one card with the price and three ways to pull: once (primary), a number the player types, and "Pull as many as I
can". Every button says what it costs ("for free" when free pulls cover it), and is disabled when the player can't afford it, with one line saying so. After a prestige, a line in `secondary-ink` says how much more
their duplicates pay. A second
card counts the **waiting creations** per rarity, the rarest first, each with a "Create an item" button (outlined). With too many of them, a `warning-soft` line says why
all buttons are disabled.

**Free pulls** are named next to the balance, and a line in the card says that they are used first.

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

In Settings, the Gacha card says what a pull pays back on average to a player who has every item, without and with the
highest prestige bonus, and warns (`warning-soft`) when the higher of the two reaches the price. It follows what is typed.

### Passwords

A new password is always typed twice; when the two differ, a line in `danger-ink` says so and the button stays
disabled. "Change my password" (account menu, players only) also asks for the current one, and ends on a short "Password changed".
"Forgot your password?" (under the login button) asks for the username, the admin's **reset code** and a new password,
then logs in. The admin creates the code from the player's sheet: large and monospaced on `surface-2`, selected whole
with one tap, with how long it works and a warning to send it privately. No copy button: browsers only allow it over
HTTPS. An admin's sheet has no such button: one line says their password is the one in the `.env` file.

### Order sheet

Each player arranges their own board: "Change the order", a quiet link at the right above the cards (hidden with one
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
one card with **every** achievement open in a list. A row has the name with the next reward (`secondary-ink`), what it
counts with the progress in words ("2 of 3 cycles"), a `ProgressBar` to the next level, and the levels already unlocked.
With "any activity" there is a row per activity. A repeatable achievement says "this run" after what it counts, and shows
only this run. With nothing left to unlock, the reward and the bar are gone.
A secret achievement they have says "Secret" there and never that levels are left; under the list, one line says how many
secret achievements are left to find. With the
meta-game off, there are no tabs: one line says so, with one button that opens the meta-game sheet.

Above the list, a **Prestige** card, once there is a repeatable achievement or the player ever prestiged:
how often they did, the achievements of this run with a `ProgressBar` to the threshold, what a prestige pays, and one
primary button, disabled until it is possible. It asks first, in a sheet that says what starts over and what stays: a
prestige can't be undone. It also says, in `secondary-ink`, how much more duplicates pay afterwards, unless that no longer
grows. In Settings, its card says how many repeatable achievements a run offers, and warns
(`warning-soft`) when that is below the threshold, because nobody can prestige then.

One the admin gives shows no progress: only its reward, and "Unlocked" once the player has it.

**Unlock notice**: a `Notice` on top of every page, above its content: "You unlocked 2 achievements", then for each its
name, what the player did for it ("3 cycles on maimai") and what it paid. The newest three are named; "And 5 more: see
your achievements" links to the page. It is not a sheet, because that could cover "Your turn", and it does not close by
itself. Closing it closes it on the player's other devices too.

**Leaderboard**: a second `TabLinks` under the first: "Achievements", "Prestiges" and "Items". One line says that whoever
got there first is higher, then one card with a row per player: rank, avatar, name, and the number ("14 achievements").
The player's own row says "(you)".

A row opens a sheet with "14 permanent · 2 prestiges" and `TabButtons`: "Achievements" and "Items", starting on items from
the leaderboard for items. Achievements are one line each, like on "Mine" but without progress; a secret one the viewer
doesn't have only says "Secret achievement". Items are grouped per rarity, the rarest first, with "3 of 14" and a small
grid. Those the viewer doesn't have are one empty `RarityFrame` with their number and "You don't have them". The server
sends nothing else about either.

In the form, "Secret" is a second `Switch`, only there while the achievement is permanent.

### Join by QR code

A page from the account menu, for everyone, so a player can show it to a friend and the arcade can leave it on a TV. The
title with one line, then one centred card: the `QrCode`, as large as fits without scrolling, and the address under it in
the display font. On an address that only works on this device (localhost) there is no code but a warning `Banner`, which
links an admin to the settings.

`QrCode` is dark on light in both themes, by setting the light theme on its own box: many phones can't read the reverse.

### Meta-game sheet

"Meta-game" in the account menu, for everyone. The subtitle says whether it is on, two short paragraphs say what it is
and what switching does, and there is one button: "Turn on" (primary) or "Turn off" (outlined). It does not ask first:
nothing is deleted, and the same button undoes it.

### Activity card (fixed structure)

1. Title row: activity name (Title) and `SeatDots`. With the meta-game on, one quiet line under the name says what a cycle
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
which scroll to their card. Not in any queue: a quiet `surface` card instead of the `primary` block.

### Queue sheet

Opened from a card's title or "See all": the full queue, playing then waiting. Tapping a player shows their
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
"End their play". They are outlined buttons: the sheet's one primary button stays the admin's own. Removing and ending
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
how long that still is. Then, as cards:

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
(`lg`, primary) and "Skip this turn". When accepting ends a play elsewhere, a `secondary-soft` note says so.

## Words

- The gathering is an **event** ("Start the event", "End the event"), never an "evening": it may be an afternoon.
- Buttons say what happens: "Join the queue", "Accept my turn", "Done playing", "End the event".
- Second person, short sentences, no jargon on player screens ("cycles" and "forgiven" only in details).
- The admin **removes** a player or **ends their play**; "kick" is only a word in the code.
- Forgiven cycles are what they are for the player: **counted as played, so lost**. Never present them as a
  favour, and never as "far behind" (it depends on the setting).

## Never

- A fixed colour for anything brand-related, or `primary` on information (use `secondary`).
- More than one primary button in a card, sheet or form.
- A list that grows the board: long lists live in a sheet.
- Emoji as icons; icons are inline SVG with `currentColor`.
- Text below 12 px, or contrast below 4.5:1 (3:1 for 24 px and up).
