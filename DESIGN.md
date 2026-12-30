# Design system

The dashboard has one look, used the same way on every screen: **light, flat and quiet**. This document is the
reference: a screen that needs something not described here extends this document first, then the code.

The look was agreed with the owner on mockups on 2026-12-24, screen by screen. It replaces the first one (cards, two
fonts, solid buttons). "Never" at the end lists what was tried and turned down.

Rules for the code: [AGENTS.md](AGENTS.md).

## Principles

1. **Take away first.** Before adding something, ask what a player loses without it.
2. **Space separates, not lines.** Sections of a page are set apart by space alone: little inside a section, clearly
   more before the next one. A thin line is only for the rows of a list people scan or manage (the board, the admin's
   lists, a vote). Player pages about rewards (gacha, achievements, leaderboard) and popups have none.
3. **One outlined button.** A screen or a popup has at most one `Button` with an outline: what most people came to do. Every
   other action is plain text. No button is ever filled.
4. **Details are one tap away.** A screen answers its one question at a glance ("who plays, who is next, what can I
   do"). Numbers, explanations and rare actions open on demand.
5. **Labels keep their words.** What changes a player's place ("Caught up", "Priority") and rarities are shown as
   coloured labels with their name. Never as an icon or a dot alone: nobody can tell eleven rarities apart by a dot.
6. **Say it once.** A label stands above its group, not on each thing in it.
7. **Nothing jumps.** A row keeps its height when people join or leave. Long content is cut off or counted ("+9"), and
   opens in full.
8. **Colour means something, and is rare.** **Primary** marks what a player can add, join or choose, **secondary** marks
   information (a catch-up, progress, focus). Everything else is neutral.
9. **Any brand works.** Colours come from the admin's branding; shades and text colours are derived, so a bright yellow
   and a dark navy both stay readable.
10. **Phone first.** Most players hold a phone. Everything tappable is at least 44 px high, also when it looks like plain
    text; popups come up from the bottom.

### Before adding something: a checklist

- Can it be left out, or be one tap away?
- Does a component below already do it? Use it as it is.
- Is there still at most one outlined button on this screen?
- Is it set apart with space? If with a line: is it really a row in a list?
- Is it still right with 12 people, a 30-character name and a 360 px wide phone, in both themes?

## Themes

Each player chooses **Light**, **Dark** or **Same as my device** (the default) on the Account page.
The choice is kept on their device (`localStorage`, key `ass.theme`) and applied before the first render. The
admin's brand colours are the same in both themes; neutrals and derived shades change.

## Tokens

Tokens are CSS variables (`src/index.css`), exposed as Tailwind colours. Components use **only** these.

### Neutrals (per theme)

| Token           | Use                                                           | Light     | Dark      |
| --------------- | ------------------------------------------------------------- | --------- | --------- |
| `bg`            | Page background                                               | `#FFFFFF` | `#101013` |
| `surface`       | What floats: popups, menus                                    | `#FFFFFF` | `#17171B` |
| `surface-2`     | Hovered rows, behind an image, a note that must stand out     | `#F5F5F7` | `#212126` |
| `border`        | The lines between rows, a ring's track                        | `#EDEDF0` | `#26262C` |
| `border-strong` | The line under a field, a switch that is off                  | `#D3D3DA` | `#42424C` |
| `outline`       | The thin outline of a button                                  | `#C9C9D1` | `#4A4A55` |
| `fg`            | Text                                                          | `#1B1B1F` | `#EDEDF0` |
| `fg-muted`      | Running text next to it                                       | `#4F4F59` | `#B9B9C2` |
| `fg-subtle`     | Details, field labels, quiet actions (4.5:1 on every surface) | `#6B6B76` | `#9494A0` |

### Brand (set by the admin, same in both themes)

| Token                                             | Derived from                                            | Use                                             |
| ------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| `primary`                                         | the admin's main colour                                 | A switch that is on, the countdown line         |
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

| Style  | Size     | Weight | Use                                                                          |
| ------ | -------- | ------ | ---------------------------------------------------------------------------- |
| Figure | 60 - 104 | 400    | The one number a screen is about: pulls, the countdown, the top three scores |
| Status | 30       | 500    | The player's own status on the board                                         |
| Page   | 24       | 500    | The page's title, or its `TitleTabs`                                         |
| Popup  | 20       | 500    | A popup's title, the line beside the prestige ring                           |
| Body   | 15       | 400    | What people read; 500 for a name to find                                     |
| Action | 14       | 400    | Buttons, text actions, a section's title (in `fg-subtle`), a queue line      |
| Small  | 13       | 400    | Details, hints, field labels, in `fg-subtle`                                 |
| Label  | 12       | 500    | Inside the coloured labels                                                   |

- Tracking: -0.025em for titles, up to -0.05em for figures. No capitals-only text.
- Text in a field is 16 px on phones: below that, iPhones zoom in.
- Times and counts that change use `.timer` (figures of equal width).

### Space, shape, depth

- Spacing steps: 4, 8, 12, 16, 20, 24, 32, 40, 52 px. When in doubt, the larger one. Between two sections: 40 to 52 px on
  a computer, 30 to 40 on a phone; inside one, at most half of that.
- Lines are 1 px, in `border`. They separate rows; they never go all the way around something.
- Radius: full for buttons and labels, 12 px for item images, 14 px for menus, 18 px for popups, 20 px for the top of a
  bottom sheet.
- Shadows only lift what floats: large and faint (`0 24px 64px` at 14% black for a popup). Behind a popup, the page is
  dimmed with 24% black in light, 60% in dark.
- A tint (`warning-soft`, `danger-soft`) is for a message someone must not miss. Not for decoration.
- Icons are strokes of 1.5 px in the text's colour. The one exception is GitHub's mark, which is a logo. A link that leaves
  the app opens a new tab and ends in an arrow pointing up and out where a row has an arrow.

## Components

All in `src/components/ui/`. A screen composes them; it does not restyle them.

| Component                                            | What it is                                                                                                                                                                                                                                                           | Rules                                                                                                                                                                                         |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Page`                                               | The frame of every page: a centred column, the title, one detail at the right, the action                                                                                                                                                                            | `width`: `form` 560, `list` 640, `board` 800, `wide` 840 px. The action is a text button                                                                                                      |
| `TitleTabs`                                          | Two views of one page **are its title**: "Pull My items", 24 px, the other one in grey                                                                                                                                                                               | Links, each with its own address, so "back" works. Both views have the same width, so the title doesn't move                                                                                  |
| `TabLinks`                                           | More than two views (Settings), or a second level (the leaderboard's kinds): 14 px, the current one in `fg`                                                                                                                                                          | Links with their own address. They scroll sideways when they don't fit                                                                                                                        |
| `TabButtons`                                         | The same inside a popup, which has no address                                                                                                                                                                                                                        | `aria-pressed`                                                                                                                                                                                |
| `Section`                                            | A part of a page: an optional title in small `fg-subtle` text, an optional control at the right of that line                                                                                                                                                         | Space above it, no line, no background                                                                                                                                                        |
| `Button`                                             | `primary`: a 1 px outline (`outline`) around plain text, a pill, transparent. `text`: quiet, `fg-subtle`. `add`: text in `primary-ink`, 500, to join or add. `danger`: like `text`, in `danger-ink`; as the button of a question, the outline with `danger-ink` text | At most one outline per screen or popup. 40 px high on phones, 36 from `sm`, with an invisible edge that keeps 44 px to tap; as wide as its words, always. Disabled: `border` and `fg-subtle` |
| `IconButton`                                         | A 44 px square button with an icon                                                                                                                                                                                                                                   | Always an `aria-label`                                                                                                                                                                        |
| `CaughtUpChip`, `PriorityChip`                       | Labels on `secondary-soft` and `primary-soft`                                                                                                                                                                                                                        | Only for what changes a player's place; always with their word                                                                                                                                |
| `Popup`                                              | A bottom sheet on phones, a centred 420 px dialog from `sm` up. See [Popups](#popups)                                                                                                                                                                                | Escape and the backdrop close it (Escape: the top one only). It is the browser's own modal `dialog`, which keeps the focus inside; closing gives it back to what opened it                    |
| `FullScreen`                                         | Covers the whole screen for one moment: something on top, the content, one button                                                                                                                                                                                    | Only for pulling. Escape goes on to the recap                                                                                                                                                 |
| `Question`                                           | A `Popup` that asks: title, one or two sentences, the button and the quiet answer                                                                                                                                                                                    | The quiet answer has the focus                                                                                                                                                                |
| `ChoiceRow`                                          | One answer in a popup that is a choice: 44 px, an optional quiet second line                                                                                                                                                                                         | A check mark on the current one, an arrow when it goes a step further                                                                                                                         |
| `SortMenu`                                           | One quiet word with a small arrow ("Closest first"), on the line of what it sorts                                                                                                                                                                                    | Opens a small menu under it on a computer, a popup "Sort by" on a phone; the chosen one has a check mark                                                                                      |
| `SearchField`                                        | One quiet line to search a list, without a line of its own                                                                                                                                                                                                           | Its placeholder says how many there are: "Search your 14 items"                                                                                                                               |
| `ReorderList`                                        | Rows in an order that can be changed: dragged by a grip at the right                                                                                                                                                                                                 | The arrow keys do the same on the grip                                                                                                                                                        |
| `TextField`, `TextArea`, `ColorField`, `SelectField` | Label above, the value on a line                                                                                                                                                                                                                                     | The line turns `secondary` with the focus. Errors below, in `danger-ink`                                                                                                                      |
| `SwitchField`                                        | A `Switch` as a row of a form, with what it means now under its label                                                                                                                                                                                                | Saved with the form, unlike a `Switch` in a list                                                                                                                                              |
| `BareTitleField`, `BareTextArea`, `PictureField`     | A title, text and a picture filled in where they will be shown                                                                                                                                                                                                       | Only for creating an item. The line is there only with the focus                                                                                                                              |
| `NumberField`                                        | A row: label and range at the left, the number and its unit at the right                                                                                                                                                                                             | The hint is the range, in as few words as possible; a longer explanation opens by tapping it                                                                                                  |
| `PercentField`                                       | The number of a row that already says of what, with "%"                                                                                                                                                                                                              | In the list of rarities                                                                                                                                                                       |
| `BigNumber`                                          | One large number to type, without a line, with an optional minus and plus                                                                                                                                                                                            | When the number is what the screen is about: pulls, giving coins                                                                                                                              |
| `Switch`                                             | On or off, applied at once: `primary` when on, a grey track when off                                                                                                                                                                                                 | 44 px target; the label names what is switched                                                                                                                                                |
| `List`                                               | The rows of a list to manage, a line above each                                                                                                                                                                                                                      | Holds `ListRow`s                                                                                                                                                                              |
| `ListRow`                                            | One row of a managed list: title, one detail line, an optional control or arrow at the end                                                                                                                                                                           | Tapping the text opens it; `muted` when it is off. Lines between rows                                                                                                                         |
| `AnswerList`, `AnswerRow`, `RadioRow`                | The answers of a question on a page, a line above each: several in an order, or only one                                                                                                                                                                             | The dinner vote and order                                                                                                                                                                     |
| `ProgressRing`                                       | A thin ring in `secondary` on `border`: 32 px in a row, 88 to 100 px with a number in it                                                                                                                                                                             | Never a horizontal bar: it reads as one more line. A full ring has a check mark. The numbers are written beside it                                                                            |
| `RarityLabel`                                        | A rarity's name on the admin's colour, with its effect                                                                                                                                                                                                               | Wherever a rarity is named, once per group. Dark or white text, whichever reads best                                                                                                          |
| `BrandMark`                                          | The arcade's logo and name. Until a logo is uploaded, `DefaultLogo`: a grinning pixel alien, drawn for this project, in `primary`                                                                                                                                    | Sidebar and login; the logo is also the tab icon. `DefaultLogo` is 10 pixels high, so give it a height of 20, 30, 50 px                                                                       |
| `ItemImage`                                          | An item's image: a square, cropped, 12 px corners, no border                                                                                                                                                                                                         | Only the rarity's effect shows around it (glow, shine, rainbow)                                                                                                                               |
| `PullCapsule`                                        | The capsule a pull comes out of, in one to five stages, then its opening                                                                                                                                                                                             | Only the wait says how rare the pull is: the rarity's colour shows when it opens                                                                                                              |
| `Banner`                                             | One line above the content: `info` is quiet text, `warning` is tinted                                                                                                                                                                                                | For closed and paused queues                                                                                                                                                                  |
| `Notice`                                             | News on one line at the top of a page, in `secondary-ink`: what it is, an arrow, one detail, a cross. No box                                                                                                                                                         | Tapping it opens a popup with the rest, and the line is gone; the cross removes it unread. Never covers the page                                                                              |
| `ErrorMessage`                                       | A line on `danger-soft`                                                                                                                                                                                                                                              | Text from `toUserMessage`                                                                                                                                                                     |
| `Spinner`                                            | A ring in `fg-subtle`                                                                                                                                                                                                                                                | With a label                                                                                                                                                                                  |

`Avatar`, `SeatDots` and `ProgressBar` are gone: a name, words ("1 seat free") and a ring replace them.

## Navigation

- **From `lg`: a sidebar**, 208 px, with a thin line at its right: the arcade's logo and name, then Board, Dinner,
  Achievements and Gacha, each with an icon. For an admin, "Admin" follows with Activities, Achievements, Items, Players,
  Settings and Branding, always visible. At the bottom: "Give feedback" with GitHub's mark, which opens a new issue
  in a new tab, and the player's name, which leads to Account. The current page is in `fg` and
  500, the rest in `fg-subtle`. No background.
- **Below `lg`: a bar at the bottom**, 64 px plus the phone's safe area: Board, Dinner, Achievements, Gacha, Account, an icon with an
  11 px word (the one text below 12 px). There is no header.
- With the meta-game off, Achievements and Gacha are not in either.
- The page's column is centred in the room beside the sidebar.

### Account

A page (`/account`) with the player's name as title and a row each for: Theme, Meta-game, Discord messages (only with a
bot), Join by QR code, Change my password (players only) and Give feedback, with the present value at the right ("Same as device", "On").
Below `lg` an admin finds the admin pages here, under "Admin". "Log out" is quiet text at the end.

## Popups

One shape: a title of 20 px, one thing, one button. No lines inside; space separates. Padding 32 px on a computer, 24 on
a phone. It closes with a cross **or** with a quiet answer beside its button, never both. There are four kinds:

| Kind                     | Rules                                                                                                                                                                                                                             | Used for                                                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **A question**           | The title asks it, one or two sentences say what happens. The button repeats the verb, and the quiet answer beside it changes nothing ("Keep playing", "Cancel") and has the focus. No cross. Harmful ones have a red button text | End your play, end the event, prestige, switch off an activity in use, start or end a dinner phase, ban, delete, remove from a queue |
| **A choice**             | Rows of 44 px without lines; an arrow when one goes a step further. A button only when something still has to be confirmed                                                                                                        | A player (admin), add a player, your order, sort by, theme, which creation to use                                                    |
| **Something to fill in** | Only the needed fields. The button says what will happen ("Give 500 coins"); "This can't be undone." beside it when true                                                                                                          | Give, change my password, edit or add an activity, restaurant, achievement, item, rarity; Discord                                    |
| **Something to look at** | The content is the popup, closing it is all there is to do                                                                                                                                                                        | An item, what a pull gave, a queue, a player's profile, an achievement's levels, a reset code                                        |

A next step replaces the popup, never a popup on a popup. **News is not a popup**: a `Notice` at the top of the page, so it
never covers "Your turn".

## Screens

### Board

A column of at most 800 px. From top to bottom:

1. **For the admin**, one quiet line: a green dot, "Event running since 17:05", then "Pause" and "End event" as text.
   Without an event, "Start the event" is the outlined button.
2. **The player's status**, always one place: the turn offer if there is one, else the activity being played, else the
   best place in line. The activity in small text, the status in 30 px ("You're next", "You're #4", the time played), one line of
   detail ("sam has been playing for 12:40", "jonas is next"). While playing, "Done playing" is the outlined button.
   Not in a queue: "You're not in a queue yet" and one quiet line. No background, no chips for the other queues: the
   player finds themself in bold in the rows.
3. **One line about dinner** while a poll runs, with a link ("Dinner vote closes at 19:30. Vote"). Not for someone who
   wants no food.
4. **One row per activity**, with a line between rows, in the player's own order. Always the same height:
   - its name with a small arrow, and who plays with the time ("dario 8:12, lotte 3:05"), who holds an offer ("elif is up")
     or the free seats in words ("4 seats free", "noor 6:51, 1 seat free", "Free"). On a computer under the name, on a phone beside it;
   - the queue **on one line**: position, name, label. "Nobody waiting" when empty;
   - one text action at the end: "Join" (`add`) or "Leave". Nothing while playing it.
5. "Change the order", quiet, under the list (not with one activity).

**A long queue never wraps.** The line shows who fits from the front, **always the player themself with their real
position** (`1 mira  2 jonas  …  7 You  +9`), and `+N` for everyone not shown. Names are cut with "…" when they must;
positions, labels and the count never are. The same for players: "dario 8:12, lotte 3:05, +2".

The whole row opens the queue popup, except its action. On hover it lights up slightly (`surface-2`).

Closed (no event) and paused queues have a `Banner`; actions are disabled and timers stand still at the pause.

### A queue (popup)

The activity, then "1 seat, 4 waiting, 100 coins per cycle" (no coins with the meta-game off or when it pays nothing).
"Playing" and "Waiting" with everyone on a row of their own, full names and labels; long lists scroll. "Leave the queue" or
"Join the queue" at the end. Tapping a player shows their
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
"End their play". They are text actions. Removing and ending
a play ask first, **in place** and naming the player, with the focus on "Cancel". "Add a player" at the bottom opens
the player picker.

### Player picker

Takes the queue popup's place; closing it goes back to the queue. A search
field, then every account with where they are now ("Playing Wacca", "#2 in line here") in a list of fixed height.
Players already in this queue are disabled. The picked one has a check mark. At the bottom: "Add to the
queue" (outlined) and "Set playing now", disabled when every seat is taken, with one line saying so, or saying which
play it ends.

### Your turn

A popup that cannot be closed by tapping outside and has no cross: the activity, the countdown as a figure (72 px) with
"left to accept", a 2 px line in `primary` that runs out, "Accept my turn" (outlined) and "Skip this turn" under it,
centred. When accepting ends a play elsewhere, one line says so.

### Gacha

`TitleTabs` "Pull" and "My items", the balance at the right. No lines on either. With the meta-game off, one line
says so, with one button that opens the meta-game popup; the same on Achievements.

**Pull** is one thing, centred: a `BigNumber` with minus and plus (10 at first, or what they can afford when that is less), the button that says the price ("Pull
for 1,000 coins", "Pull for free" when free pulls cover it) and under it "or use everything, 144 pulls". When it applies,
one quiet line under that: free pulls are used first; a prestige makes duplicates pay more; they can't afford it; too
many creations wait, so pulling is off until some are used (`danger-ink`). Disabled buttons always come with that line.

**Waiting creations** are a sentence further down, not a section: "You found a [Rare] creation. Make your own item." With
more: "You found 3 creations: 2 [Rare], 1 [Epic]." With several rarities, the link asks which one first.

**My items**: a search field without a line ("Search your 15 items"; name and description) and a `SortMenu` (rarity, date, name, each both ways).
Sorted by rarity, **one section per rarity**: its label and "2 of 4" once above it, then the images with only their name
below. Space separates the sections.

- **Rarer is larger.** Of the rarities shown, the two rarest have images of 220 px, the next two 160 px, the others 100 px.
  On phones: two per row for the first four, three per row for the others. It goes by order, not by name: the admin makes the rarities.
- **Short sections share a row** when they fit, 64 px apart, each under its own label.
- A rarity they have nothing of has no section; one quiet line at the end says how many of those there are ("5 more rarities
  to discover."). Nothing says which items they miss.
- Sorted by date or name, it is one grid of 100 px images without labels.

An item opens a popup: its image large, `RarityLabel`, description, "Created by lotte" (only for a player's item) and since
when it is theirs.

**Create an item** is a page (`/gacha/create/:rarityId`), not a popup, and **the item itself is the form**: the image (360
px, "Choose a picture" on `surface-2` until there is one, then "Change picture" under it), the `RarityLabel`, the name typed at 34 px
("Name your item"), under it whether it is free, and the description ("Tell its story"), all without lines. Beside each
other on a computer, below each other on a phone (image 230 px). The button "Add it to the gacha" waits for all three and a
free name. One line under it: "It's yours, and others can pull it right away. You can't change it afterwards." "‹ Gacha"
leads back; leaving keeps the creation. "An item with this name already exists." in `danger-ink` says nothing else about that item.

**Pictures from the web** (`PictureSuggestions`): once a name is typed, a row of six small squares under it, 8 px apart, corners of
8 px. "Pick a picture, or choose your own." above it, "Other pictures" at the right for the next six. Nothing is picked by itself;
the picked one has a 2 px outline in `fg`, and is shown large where the picture goes. A picture that was picked or uploaded stays
when the name changes. While searching: "Looking for pictures…" above six `surface-2` squares, and each picture appears when it is
there. Without any: "No pictures found. Choose your own.", without a row. The admin's popup has the same under its name field; for
an existing item only once its name is changed.

**Moving and zooming a picture** (`PictureCrop`): a picture that was just chosen, from the web or the device, is dragged in its square
until the right part shows. It stops at the picture's edges. Under it, 44 px high, a slider between a minus and a plus zooms up to
3 times, as do two fingers, and the arrow keys move it. Then "Drag to move" at the left and "Change picture" at the right: the
picture itself no longer opens the file picker. The small suggestions stay cropped around their middle, and another picture starts
there too. In the admin's popup the picture is 230 px. The picture an item has already can't be moved, because only the square
is kept.

**Pulling** covers the screen: "3 of 10" and "Skip all" on top, the image, the label with "New!" or what the duplicate was
sold for, the name at 30 px, its author, and "Next" at the bottom. Each pull comes out of
a **capsule** like those of a gacha machine: the upper half clear, the lower in `primary`, with only a dark shape inside. It
opens after one to five stages, and the lower the rarity's pull chance, the more there are:

1. It falls and bounces once.
2. It rocks twice.
3. It leaves the ground, and light comes through the seam.
4. More light, the room gets darker, and it trembles.
5. More again, then the light goes out. A moment of silence.

Then the halves fly apart and the image grows out of it. Only now the rarity's colour shows, as light, rings and sparks: hardly any for
a common pull, so many in a row stay calm. A rarity with the rainbow effect opens in every colour. On white the light from the seam is amber, and the room stays white. From 0.6 seconds for a common pull to 5.4 for the rarest. The chance decides, not the name, so it follows the
admin's rarities:

| Pull chance | Stages |
| ----------- | ------ |
| 20% or more | 1      |
| Below 20%   | 2      |
| Below 5%    | 3      |
| Below 1%    | 4      |
| Below 0.2%  | 5      |

"Show it" ends a build-up early. Several pulls follow each other by themselves; "Next" goes faster, and "Skip
all" is there until the last one. Both ways end in the recap. A single pull has no recap. Closing
the popup is skipping: nothing is lost. With reduced motion there is no capsule, and nothing moves on by itself.

**The recap** is a popup, "You pulled 10": the images of the 20 rarest new items, a row per rarity, the rarest first, with its label and what it
gave, and what the duplicates were sold for.

### Achievements

`TitleTabs` "Mine" and "Leaderboard", the balance at the right. No lines on either.

**Mine** opens with **the prestige**: a large `ProgressRing` ("5 / 8"), "3 more to prestige" and "It pays 500 coins and starts
this run over." Once possible: "You can prestige" with the outlined button, which asks first and says what starts over,
what stays, and how much more duplicates pay afterwards (unless that no longer grows). Tapping the ring shows how often
they prestiged. It is only there once there is a repeatable achievement or the player ever prestiged.

Then two sections, **"This run"** (what a prestige starts over) and **"Permanent"**, each with its own `SortMenu` on the
line of its title: closest first, recently unlocked, biggest reward, name. A section without achievements isn't there. A row: `ProgressRing`, name, "4 of 5 cycles on any
activity" or "Done for this run", and the next reward at the right. An achievement on "any activity" has a row per activity. Tapping a row shows
its levels: what each asks and pays, and which they have. A secret one they have says "Secret", never that levels are
left. One the admin gives has no progress: only its reward, and "Unlocked". At the end: "2 secret achievements left to find."

**Leaderboard**: `TabLinks` "Achievements", "Prestiges", "Items". The top three side by side, their number as a figure (72
px, 60 on phones) over rank and name; the others in rows without lines, the number right behind the name. "You" in 500. With the same number,
whoever got there first is higher. Tapping a player opens their profile: "14 permanent, 2 prestiges" and `TabButtons`
"Achievements" and "Items", starting on items from that leaderboard. A secret one the viewer doesn't have only says "Secret achievement". Items are
grouped per rarity with "3 of 14"; those the viewer doesn't have are one empty image with their number and "You don't have
them". The server sends nothing else about either.

### Notices

At the top of every page, above its content, one line per kind, without a box. **Unlocks**: "You unlocked Night owl" (or "You
unlocked 6 achievements") with what it paid in all. **Gifts**: "You got 5 Rare creations", or "You got gifts" for several
kinds.

Tapping the line opens the details in a popup (something to look at): each achievement with what they did for it and what it
paid, or each gift with those of a kind added up, and a link to the achievements or the gacha. **Opening it also removes the
line**: they have seen it then. The cross is for who doesn't want to look. Either way it is gone on the player's other
devices too.

### Dinner

One page for everyone, with at most one poll. At the right of the title, the time left ("24:10 left to vote"). Then:

1. **What you can do now.** Voting: "Tap up to three, your favourite first.", every restaurant as a row; tapping gives it the next rank ("1st" in
   `primary-ink`), tapping again takes it away. "Send my vote" (outlined) and "I don't want food". Ordering: the shortlist to choose
   from and a `TextArea`. Both show what they answered before and can be changed until the phase ends.
2. **Orders** (from ordering on): grouped **by restaurant**, ready to read out on the phone, with how many ordered and who
   still has to.
3. **Points so far**: a row per restaurant; opening it shows who chose it first, second and third.
4. **The admin's**: start a poll, end the phase, hide or show it, as text actions (the outlined button only when there is nothing to vote on); starting and ending ask first. Then
   the restaurants, a list to manage. Off: not in the next poll.

### Log in, register, reset a password

A narrow column in the middle of the screen, without navigation: the arcade's logo and name, the fields, the outlined button,
quiet links under it. A new password is always typed twice; when the two differ, a line in `danger-ink` says so and the button stays
disabled. "Change my password" (on the Account page, players only) also asks for the current one, and ends on a short "Password changed".
"Forgot your password?" (under the login button) asks for the username, the admin's **reset code** and a new password,
then logs in. The admin creates the code from the player's popup: large, selected whole with one tap, with how long it works and a warning to send it privately. No copy button: browsers only allow it over
HTTPS.

### Join by QR code

The `QrCode`, as large as fits without scrolling, centred, with the address under it and "Scan to join". On an address that
only works on this device (localhost) there is a warning `Banner` instead of a code, which links an admin to the settings.
The code is dark on light in both themes: many phones can't read the reverse.

### Meta-game, Discord, your order (popups)

- **Meta-game**: a `Switch` "I take part" and what switching does. It doesn't ask first: nothing is deleted.
- **Discord messages**: one field for the player's Discord user ID, where to find it in three steps, "Turn on" or "Save"
  (outlined), and "Turn off" (text) once they are on.
- **Your order**: a row per activity with a grip. Dragging starts **only on the grip**, so the rest still scrolls on a phone. The grip
  is also a button: the arrow keys move its row, for a keyboard and a screen reader. "Save my order"
  (outlined) and "Back to alphabetical" (text).

### Admin: lists to manage

Activities, achievements, items, rarities, players and restaurants are one kind of page: the title with "Add ..." (`add`)
at the right, then `ListRow`s. What is off stays in its place, muted, with "Off" in its detail line. On and off is only in
the list. Adding and editing open a popup; it holds "Delete" where that is possible.

- **Activities**: "2 seats, pays 500 coins". Switching off asks first **only when someone is on it**, and says what happens to
  them. While the queues are paused, a `warning` banner says why rows and switches are disabled. An empty reward is the
  default from Settings, which the hint names.
- **Achievements**: the detail line is the rule in words ("3 cycles, resets after prestige"). The popup asks for the parts of that sentence: what
  counts, where, and a row per level (what to reach, its reward, remove), "Resets after prestige" and "Secret" as
  switches (secret only while it is permanent; neither resets for "Times prestiged" and "Given by the admin"). Once complete, it shows
  the sentence, and what saving unlocks and pays at once, asked from the server; the button waits for that answer. Once
  somebody has it, a note says so, and what it counts and the levels they have are disabled. One given by the admin has a
  "Give" text action in its row: a player picker, then a question naming the player and what it pays.
- **Items**: the rarities as rows: label, number of items, share of the pulls. **No item is on this page**: the admin plays too, and only
  opening a rarity shows its items, as a grid like My items. "Change the rarities" is quiet text under the list.
- **Rarities**: saved as a whole. A row per rarity: its label (opens the rest: name, colour, effect, maximum creation chance, what a duplicate pays,
  a preview in both themes), its pull chance as a field, a grip to move it (as in "Your order"). "Adds up to 100%" beside
  the button, which waits for that. Before the chance, two numbers without a line under them: the items it has and, quieter, its
  **ideal** number; the names of the columns stand once above the list. Below it, two sections: "Ideal numbers" says what they are
  based on and has a `NumberField` to try out another number (not saved), "Pulls to get every item" has the total now and with the
  ideal numbers. All of it follows what is typed. "Remove this rarity" is disabled while it has items, and says how many; a line in `danger-ink` says how many waiting creations would be lost.
- **Players**: a search field, a row per account, "Banned" as a second section when someone is. A player's popup is a choice: give coins,
  free pulls or creations (not with their meta-game off), a password reset code, and "Ban this player" in `danger-ink`. A
  banned one only has "Unban". For an admin, one line says their password is the one in the `.env` file.

### Rarities

The admin picks each rarity's colour and one **effect**: none, shine (a streak of light now and then), glow (a soft
pulse in its colour) or rainbow (shifting colours instead of its own). The rainbow's colours are fixed: it stands for
every colour. With reduced motion, nothing moves: the glow and the rainbow stay, standing still.

### Admin: settings and branding

**Settings**: `TabLinks` Queue, Dinner, Prestige, Gacha, QR code, Backup, each with its own address. A tab is a column of
`NumberField`s and one "Save". Warnings stay with their field: Prestige says how many repeatable achievements a run offers and warns when that is
below the threshold; Gacha says what a pull pays back on average, without and with the highest prestige bonus, and warns
when the higher reaches the price (it follows what is typed). Its last row is the `SwitchField` "Allow NSFW pictures", saved with the
rest: the line under it says what the suggestions can hold now. Backup has no fields: what is in the file, a warning to keep it private, one button.

**Branding**: the fields at the left, at the right a live preview of the board in both themes, which are the only framed
boxes in the app. Below each other on a phone.

After saving, a short confirmation stands beside the button.

## Words

- The gathering is an **event** ("Start the event", "End the event"), never an "evening": it may be an afternoon.
- Buttons say what happens: "Join the queue", "Accept my turn", "Done playing", "End the event".
- Second person, short sentences, no jargon on player screens ("cycles" and "forgiven" only in details).
- The admin **removes** a player or **ends their play**; "kick" is only a word in the code.
- Forgiven cycles are what they are for the player: **counted as played, so lost**. Never present them as a
  favour, and never as "far behind" (it depends on the setting).

## Never

- A filled button. (Tried: solid, a soft tint, black. The thin outline was chosen.)
- Two outlined buttons on one screen or in one popup, or a button stretched wider than its words.
- A box around content, or a line between two sections.
- A horizontal progress bar.
- The same label on every item of a group.
- A label replaced by an icon or a dot.
- A weight above 500, or a second font.
- A fixed colour for anything brand-related, or `primary` on information (use `secondary`).
- A queue that wraps, or a list that grows the board.
- Emoji as icons; icons are inline SVG with `currentColor`.
- Text below 12 px (except the bottom bar), or contrast below 4.5:1 (3:1 for 24 px and up).
