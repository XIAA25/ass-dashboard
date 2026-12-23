// End-to-end test of the queue screens, in real browsers against the running stack.
//
//   npm run e2e:queue                            (stack at http://localhost, admin credentials from ../.env)
//   BASE_URL=http://localhost:8081 npm run e2e:queue      (a test stack)
//
// Three players (one on a phone-sized screen) and the admin, each in their own browser, driven through the
// screens: the event closed and started by the admin, joining, the "your turn" sheet and tab title, accepting,
// timers, the status block, the fixed card (three reserved rows, same height as people join, equal heights in a
// row), the queue sheet and a player's details, confirming Done, skipping, the courtesy cooldown message,
// switching activity, catch-ups and priority, pausing, ending the event. Setup and cleanup use the API. It refuses
// to run while an event is running (ALLOW_ENDING_SESSION=1 overrides on a test stack), ends the event it started,
// and switches its activities off.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('queue')
const TIMEOUT = 10_000 // the board is polled every 2 s

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request
const activities = []

async function createActivity(name, capacity) {
  const response = await adminApi.post(`${BASE}/api/admin/activities`, {
    data: { name, capacity, minimumCycleSeconds: 0 },
  })
  const activity = await response.json()
  activities.push(activity)
  return activity
}

/** A registered, logged-in player with their own browser, showing the board. */
async function player(suffix, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport })
  const username = `q${RUN}${suffix}`
  const registration = await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: 'player-password', metaGameOptIn: true },
  })
  const page = await context.newPage()
  await page.goto(`${BASE}/`)
  await status(page).waitFor()
  return { page, username, id: (await registration.json()).id }
}

const card = (page, activity) => page.getByRole('article', { name: activity.name })
const status = (page) => page.getByRole('region', { name: 'Your status' })
const turnSheet = (page) => page.getByRole('dialog', { name: /^Your turn on/ })
const waitText = (locator, text) => locator.filter({ hasText: text }).first().waitFor({ timeout: TIMEOUT })
const height = async (locator) => Math.round((await locator.boundingBox()).height)

try {
  console.log(`Queue screens E2E run ${RUN} against ${BASE}`)
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  // The test ends the event it runs. It refuses to end one it did not start: on a stack in use, that would empty
  // everyone's queues.
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  await adminApi.post(`${BASE}/api/admin/queue/resume`)
  await adminApi.post(`${BASE}/api/admin/sessions/end`)
  const solo = await createActivity(`solo-${RUN}`, 1)
  const duo = await createActivity(`duo-${RUN}`, 2)
  const trio = await createActivity(`trio-${RUN}`, 3)
  const ann = await player('ann', { width: 390, height: 844 })
  const bob = await player('bob')
  const cid = await player('cid')

  // 1. No event running: the queues are closed.
  await waitText(ann.page.getByRole('status'), 'The queues are closed')
  check('without an event, players see that the queues are closed', true)
  check(
    'without an event, joining is disabled',
    await card(ann.page, solo).getByRole('button', { name: 'Join the queue' }).isDisabled(),
    'enabled',
  )
  await adminPage.reload()
  await waitText(adminPage.getByTestId('event-status'), 'No event running')
  await adminPage.getByRole('button', { name: 'Start the event' }).click()
  await waitText(adminPage.getByTestId('event-status'), 'Event running')
  check('the admin starts the event from the board', true)
  await card(ann.page, solo)
    .getByRole('button', { name: 'Join the queue' })
    .and(ann.page.locator(':enabled'))
    .waitFor({ timeout: TIMEOUT })
  check('players can join once the event runs (next poll)', true)

  // 2. Equal heights: the cards of a row line up, whatever their capacity.
  const heights = await Promise.all([solo, duo, trio].map((activity) => height(card(adminPage, activity))))
  check('cards in a row have the same height on a desktop', new Set(heights).size === 1, heights.join(', '))

  // 3. Joining a free activity: the turn sheet, the countdown and the tab title.
  await card(ann.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await turnSheet(ann.page).waitFor({ timeout: TIMEOUT })
  check('joining a free activity opens the "your turn" sheet', true)
  const sheetText = await turnSheet(ann.page).innerText()
  check(
    'the sheet counts down the time to accept',
    /\d:\d\d/.test(sheetText) && sheetText.includes('to accept'),
    sheetText,
  )
  await ann.page.waitForFunction(() => document.title.startsWith('Your turn!'), null, { timeout: 3000 })
  check('the tab title announces the turn', true)
  await ann.page.screenshot({ path: join(OUT, 'phone-your-turn.png') })
  await turnSheet(ann.page).getByRole('button', { name: 'Accept my turn' }).click()
  await turnSheet(ann.page).waitFor({ state: 'hidden', timeout: TIMEOUT })
  await waitText(status(ann.page), "You're playing")
  check(
    'accepting starts the play, shown in the status block with its activity',
    (await status(ann.page).textContent()).includes(solo.name),
    await status(ann.page).textContent(),
  )
  await ann.page.waitForFunction(() => !document.title.startsWith('Your turn!'), null, { timeout: 3000 })
  check('the tab title is restored after accepting', true)
  const soloCard = await card(ann.page, solo).innerText()
  check(
    'the card shows the seat taken and the time played',
    (await card(ann.page, solo).getByRole('img', { name: '1 of 1 seats taken' }).count()) === 1 &&
      /0:0\d/.test(soloCard),
    soloCard,
  )

  // 4. A second player waits; the card keeps its height.
  const soloHeightBefore = await height(card(bob.page, solo))
  await card(bob.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await waitText(status(bob.page), "You're #1 in line")
  check('a second player waits, and sees their place in the status block', true)
  check(
    'the card keeps its height when someone joins (three reserved rows)',
    (await height(card(bob.page, solo))) === soloHeightBefore,
    `${soloHeightBefore} -> ${await height(card(bob.page, solo))}`,
  )
  const bobRow = card(bob.page, solo).getByRole('listitem').filter({ hasText: bob.username })
  check('their row says "(you)"', (await bobRow.innerText()).includes('(you)'), await bobRow.innerText())

  // 5. Done asks for confirmation.
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('dialog', { name: `End your play on ${solo.name}?` }).waitFor()
  await ann.page.getByRole('button', { name: 'Keep playing' }).click()
  check(
    '"Keep playing" closes the confirmation and the play goes on',
    (await status(ann.page).innerText()).includes("You're playing"),
    await status(ann.page).innerText(),
  )
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('button', { name: 'End my play' }).click()
  await waitText(status(ann.page), "You're not in a queue yet")
  check('confirming Done ends the play', true)
  await turnSheet(bob.page).waitFor({ timeout: TIMEOUT })
  check('the next player gets the "your turn" sheet', true)

  // 6. Skipping with nobody else waiting leaves the queue.
  await turnSheet(bob.page).getByRole('button', { name: 'Skip this turn' }).click()
  await waitText(status(bob.page), "You're not in a queue yet")
  check('skipping with nobody else waiting leaves the queue', true)

  // 7. The courtesy cooldown is explained on the card.
  await card(ann.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await turnSheet(ann.page).getByRole('button', { name: 'Accept my turn' }).click()
  await waitText(status(ann.page), "You're playing")
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('button', { name: 'End my play' }).click()
  await waitText(status(ann.page), "You're not in a queue yet")
  const cooldownStartedAt = Date.now()
  await card(ann.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await waitText(card(ann.page, solo).getByRole('alert'), 'Courtesy cooldown')
  check('rejoining right after Done with nobody waiting explains the cooldown', true)

  // 8. Switching activity: the sheet warns that accepting ends the current play.
  await card(bob.page, duo).getByRole('button', { name: 'Join the queue' }).click()
  await turnSheet(bob.page).getByRole('button', { name: 'Accept my turn' }).click()
  await waitText(status(bob.page), "You're playing")
  await card(bob.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await turnSheet(bob.page).waitFor({ timeout: TIMEOUT })
  check(
    'an offer while playing elsewhere says that accepting ends that play',
    (await turnSheet(bob.page).innerText()).includes(
      `You are playing ${duo.name}: accepting ends that play.`,
    ),
    await turnSheet(bob.page).innerText(),
  )
  await turnSheet(bob.page).getByRole('button', { name: 'Accept my turn' }).click()
  // While the offer is open, the status block already names solo (the offer is the main place): wait for the
  // sheet to close and the play to show, not just for the name.
  await turnSheet(bob.page).waitFor({ state: 'hidden', timeout: TIMEOUT })
  await waitText(status(bob.page), "You're playing")
  check(
    'accepting switches activity: one play only, the other seat is freed',
    (await status(bob.page).textContent()).includes(solo.name) &&
      !(await status(bob.page).textContent()).includes(duo.name) &&
      (await card(bob.page, duo).getByRole('img', { name: '0 of 2 seats taken' }).count()) === 1,
    await status(bob.page).innerText(),
  )

  // 9. Fairness on screen: Ann (2 cycles) waits; Cid arrives with 0 and goes in front with a catch-up. The board
  // shows the chip only; cycles and forgiven cycles are in the player's details.
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, 11_000 - (Date.now() - cooldownStartedAt))))
  await card(ann.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await waitText(status(ann.page), "You're #1 in line")
  await card(cid.page, solo).getByRole('button', { name: 'Join the queue' }).click()
  await waitText(status(cid.page), "You're #1 in line")
  const upNext = card(bob.page, solo).getByRole('listitem')
  await waitText(upNext.first(), cid.username)
  const rows = await upNext.allInnerTexts()
  check(
    'the late arrival goes in front of the player with more cycles, with a "Caught up" chip',
    rows[0]?.includes(cid.username) && rows[0]?.includes('Caught up') && rows[1]?.includes(ann.username),
    rows.join(' | '),
  )
  check(
    'the board shows no cycle counts',
    // What a cycle pays is there, and is not a count.
    !(await card(bob.page, solo).innerText()).replace(/^.* per cycle$/m, '').includes('cycle'),
    rows.join(' | '),
  )
  // Ann's screen learns of it on its next poll.
  await waitText(status(ann.page), "You're #2 in line")
  check("Ann's status block shows her new place", true)
  await card(bob.page, solo).getByRole('button', { name: 'See all' }).click()
  const sheet = bob.page.getByRole('dialog', { name: solo.name })
  await sheet.waitFor()
  await sheet.getByRole('button', { name: new RegExp(cid.username) }).click()
  const cidDetails = await sheet.getByLabel(`${cid.username}'s details`).innerText()
  check(
    "a player's details show their numbers only: cycles tonight, forgiven cycles, catch-ups, skipped",
    /0\s*cycles tonight/.test(cidDetails) &&
      /1\s*forgiven/.test(cidDetails) &&
      /1\s*catch-up/.test(cidDetails) &&
      /0\s*skipped/.test(cidDetails) &&
      !/[.]/.test(cidDetails),
    cidDetails,
  )
  await sheet.getByText('How is the order decided?').click()
  const rules = await sheet.locator('details').innerText()
  check(
    'the order explanation uses the maximum catch-up in use and says forgiven cycles are lost',
    rules.includes('You catch up, but one cycle at most') &&
      rules.includes("those cycles count as played, so they're lost") &&
      !rules.includes('far behind'),
    rules,
  )
  await sheet.getByRole('button', { name: new RegExp(ann.username) }).click()
  const annDetails = await sheet.getByLabel(`${ann.username}'s details`).innerText()
  check("another player's details show their 2 cycles", /2\s*cycles tonight/.test(annDetails), annDetails)
  await bob.page.screenshot({ path: join(OUT, 'desktop-queue-sheet.png') })
  await bob.page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'hidden' })
  check('Escape closes the queue sheet', true)
  await adminApi.post(`${BASE}/api/admin/activities/${solo.id}/queue/prioritize/${ann.id}`)
  await waitText(card(bob.page, solo).getByRole('listitem').first(), ann.username)
  check(
    'an admin priority shows as a chip, at the front',
    (await card(bob.page, solo).getByRole('listitem').first().innerText()).includes('Priority'),
    await card(bob.page, solo).getByRole('listitem').first().innerText(),
  )
  await bob.page.screenshot({ path: join(OUT, 'desktop-board.png'), fullPage: true })
  await ann.page.screenshot({ path: join(OUT, 'phone-board.png'), fullPage: true })

  // 10. Pause: banner, actions disabled, timers stand still.
  await adminPage.getByRole('button', { name: 'Pause the queues' }).click()
  await waitText(bob.page.getByRole('status'), 'The queues are paused')
  check('players see the pause', true)
  check(
    'while paused, Done is disabled',
    await card(bob.page, solo).getByRole('button', { name: 'Done playing' }).isDisabled(),
    'enabled',
  )
  const frozenBefore = await status(bob.page).innerText()
  await bob.page.waitForTimeout(2500)
  check(
    'while paused, the play timer stands still',
    (await status(bob.page).innerText()) === frozenBefore,
    frozenBefore,
  )
  await waitText(adminPage.getByTestId('event-status'), 'Event paused')
  await adminPage.getByRole('button', { name: 'Resume the queues' }).click()
  await bob.page.getByText('The queues are paused').waitFor({ state: 'hidden', timeout: TIMEOUT })
  check('resuming removes the banner', true)

  // 11. Ending the event empties every queue.
  await adminPage.getByRole('button', { name: 'End the event' }).click()
  await adminPage
    .getByRole('dialog', { name: 'End the event?' })
    .getByRole('button', { name: 'End the event' })
    .click()
  await waitText(bob.page.getByRole('status'), 'The queues are closed')
  await waitText(status(bob.page), "You're not in a queue yet")
  check('ending the event closes the queues and empties them', true)
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const openPage of context.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
      console.log(`  failure screenshot ${index}: ${openPage.url()}`)
    }
  }
} finally {
  const ours = activities.length > 0 // only clean up an event this run started
  if (ours) {
    await adminApi.post(`${BASE}/api/admin/queue/resume`)
    await adminApi.post(`${BASE}/api/admin/sessions/end`)
  }
  for (const activity of activities) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { name: activity.name, capacity: activity.capacity, minimumCycleSeconds: 0, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('QUEUE SCREENS E2E', OUT))
