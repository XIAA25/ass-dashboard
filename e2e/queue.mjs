// End-to-end test of the queue screens, in real browsers against the running stack.
//
//   npm run e2e:queue                            (stack at http://localhost, admin credentials from ../.env)
//
// Three players (one on a phone-sized screen) and the admin, each in their own browser, driven through the
// screens: the evening closed and opened by the admin, joining, the "your turn" dialog and tab title,
// accepting, timers, waiting order and fairness badges, confirming Done, skipping, the courtesy cooldown
// message, switching activity, pausing, ending the evening. Setup and cleanup use the API. It refuses to run
// while an evening is running (ALLOW_ENDING_SESSION=1 overrides on a test stack), ends the evening it started,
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
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: 'player-password', metaGameOptIn: true },
  })
  const page = await context.newPage()
  await page.goto(`${BASE}/`)
  await status(page).waitFor()
  return { page, username, api: context.request }
}

const card = (page, activity) => page.getByRole('article', { name: activity.name })
const status = (page) => page.getByRole('region', { name: 'Your status' })
const turnDialog = (page) => page.getByRole('dialog', { name: /^Your turn on/ })
const waitText = (locator, text) => locator.filter({ hasText: text }).first().waitFor({ timeout: TIMEOUT })

try {
  console.log(`Queue screens E2E run ${RUN} against ${BASE}`)
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  // The test ends the evening it runs. It refuses to end one it did not start: on a stack that is in use,
  // that would empty everyone's queues.
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An evening is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  await adminApi.post(`${BASE}/api/admin/queue/resume`)
  await adminApi.post(`${BASE}/api/admin/sessions/end`) // start from "no evening running"
  const solo = await createActivity(`solo-${RUN}`, 1)
  const duo = await createActivity(`duo-${RUN}`, 2)
  const ann = await player('ann', { width: 390, height: 844 })
  const bob = await player('bob')
  const cid = await player('cid')

  // 1. No evening running: the queues are closed.
  await waitText(ann.page.getByRole('status'), 'The queues are closed')
  check('without a session, players see that the queues are closed', true)
  check(
    'without a session, Join is disabled',
    await card(ann.page, solo).getByRole('button', { name: 'Join' }).isDisabled(),
    'enabled',
  )
  await adminPage.reload()
  await waitText(adminPage.getByText(/^Admin ·/), 'no evening running')
  await adminPage.getByRole('button', { name: 'Start the evening' }).click()
  await waitText(adminPage.getByText(/^Admin ·/), 'evening running')
  check('the admin starts the evening from the board', true)
  await card(ann.page, solo)
    .getByRole('button', { name: 'Join' })
    .and(ann.page.locator(':enabled'))
    .waitFor({ timeout: TIMEOUT })
  check('players can join once the evening runs (next poll)', true)

  // 2. Joining a free activity: the turn dialog, the countdown and the tab title.
  await card(ann.page, solo).getByRole('button', { name: 'Join' }).click()
  await turnDialog(ann.page).waitFor({ timeout: TIMEOUT })
  check('joining a free activity opens the "your turn" dialog', true)
  check(
    'the dialog counts down the time to accept',
    /\d:\d\d left/.test(await turnDialog(ann.page).innerText()),
    await turnDialog(ann.page).innerText(),
  )
  await ann.page.waitForFunction(() => document.title.startsWith('Your turn!'), null, { timeout: 3000 })
  check('the tab title announces the turn', true)
  await ann.page.screenshot({ path: join(OUT, 'phone-your-turn.png') })
  await turnDialog(ann.page).getByRole('button', { name: 'Accept my turn' }).click()
  await turnDialog(ann.page).waitFor({ state: 'hidden', timeout: TIMEOUT })
  await waitText(status(ann.page), `Playing ${solo.name}`)
  check('accepting starts the play, shown at the top', true)
  await ann.page.waitForFunction(() => !document.title.startsWith('Your turn!'), null, { timeout: 3000 })
  check('the tab title is restored after accepting', true)
  check(
    'the card shows 1/1 seats and the elapsed time',
    (await card(ann.page, solo).innerText()).includes('1/1') &&
      /0:0\d/.test(await card(ann.page, solo).innerText()),
    await card(ann.page, solo).innerText(),
  )

  // 3. A second player waits, with their place and cycles.
  await card(bob.page, solo).getByRole('button', { name: 'Join' }).click()
  await waitText(status(bob.page), `Waiting #1 on ${solo.name}`)
  check('a second player waits, and sees their place at the top', true)
  const bobRow = card(bob.page, solo).getByRole('listitem').filter({ hasText: bob.username })
  check(
    'their row is marked "(you)" with their cycles',
    (await bobRow.innerText()).includes('(you)') && (await bobRow.innerText()).includes('0 cycles'),
    await bobRow.innerText(),
  )

  // 4. Done asks for confirmation.
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('dialog', { name: `End your play on ${solo.name}?` }).waitFor()
  await ann.page.getByRole('button', { name: 'Keep playing' }).click()
  check(
    '"Keep playing" closes the confirmation and the play goes on',
    (await status(ann.page).innerText()).includes(`Playing ${solo.name}`),
    await status(ann.page).innerText(),
  )
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('button', { name: 'End my play' }).click()
  await waitText(status(ann.page), 'You are not in any queue')
  check('confirming Done ends the play', true)
  await turnDialog(bob.page).waitFor({ timeout: TIMEOUT })
  check('the next player gets the "your turn" dialog', true)

  // 5. Skipping with nobody else waiting leaves the queue.
  await turnDialog(bob.page).getByRole('button', { name: 'Skip this turn' }).click()
  await waitText(status(bob.page), 'You are not in any queue')
  check('skipping with nobody else waiting leaves the queue', true)

  // 6. The courtesy cooldown is explained on the card.
  await card(ann.page, solo).getByRole('button', { name: 'Join' }).click()
  await turnDialog(ann.page).getByRole('button', { name: 'Accept my turn' }).click()
  await waitText(status(ann.page), `Playing ${solo.name}`)
  await card(ann.page, solo).getByRole('button', { name: 'Done playing' }).click()
  await ann.page.getByRole('button', { name: 'End my play' }).click()
  await waitText(status(ann.page), 'You are not in any queue')
  const cooldownStartedAt = Date.now()
  await card(ann.page, solo).getByRole('button', { name: 'Join' }).click()
  await waitText(card(ann.page, solo).getByRole('alert'), 'Courtesy cooldown')
  check('rejoining right after Done with nobody waiting explains the cooldown', true)

  // 7. Switching activity: the dialog warns that accepting ends the current play.
  await card(bob.page, duo).getByRole('button', { name: 'Join' }).click()
  await turnDialog(bob.page).getByRole('button', { name: 'Accept my turn' }).click()
  await waitText(status(bob.page), `Playing ${duo.name}`)
  await card(bob.page, solo).getByRole('button', { name: 'Join' }).click()
  await turnDialog(bob.page).waitFor({ timeout: TIMEOUT })
  check(
    'an offer while playing elsewhere says that accepting ends that play',
    (await turnDialog(bob.page).innerText()).includes(
      `You are playing ${duo.name}: accepting ends that play.`,
    ),
    await turnDialog(bob.page).innerText(),
  )
  await turnDialog(bob.page).getByRole('button', { name: 'Accept my turn' }).click()
  await waitText(status(bob.page), `Playing ${solo.name}`)
  check(
    'accepting switches activity: one play only, the other seat is freed',
    !(await status(bob.page).innerText()).includes(duo.name) &&
      (await card(bob.page, duo).innerText()).includes('0/2'),
    await status(bob.page).innerText(),
  )

  // 8. Fairness on screen: Ann (2 cycles) waits; Cid arrives with 0 and goes in front, with his forgiven cycle.
  await new Promise((resolve) => setTimeout(resolve, Math.max(0, 11_000 - (Date.now() - cooldownStartedAt))))
  await card(ann.page, solo).getByRole('button', { name: 'Join' }).click()
  await waitText(status(ann.page), `Waiting #1 on ${solo.name}`)
  await card(cid.page, solo).getByRole('button', { name: 'Join' }).click()
  await waitText(status(cid.page), `Waiting #1 on ${solo.name}`)
  const waiting = card(bob.page, solo).getByRole('listitem')
  await waitText(waiting.first(), cid.username)
  const rows = await waiting.allInnerTexts()
  check(
    'the late arrival goes in front of the player with more cycles',
    rows[0]?.includes(cid.username) && rows[1]?.includes(ann.username),
    rows.join(' | '),
  )
  check(
    'his row shows his forgiven cycle and his catch-up',
    rows[0]?.includes('+1 forgiven') && rows[0]?.includes('1 catch-up'),
    rows[0],
  )
  check('her row shows her 2 cycles', rows[1]?.includes('2 cycles'), rows[1])
  await adminApi.post(
    `${BASE}/api/admin/activities/${solo.id}/queue/prioritize/${(await (await ann.api.get(`${BASE}/api/users/me`)).json()).id}`,
  )
  await waitText(card(bob.page, solo).getByRole('listitem').first(), ann.username)
  check(
    'an admin priority shows as a badge, at the front',
    (await card(bob.page, solo).getByRole('listitem').first().innerText()).includes('Priority'),
    await card(bob.page, solo).getByRole('listitem').first().innerText(),
  )
  await bob.page.screenshot({ path: join(OUT, 'desktop-board.png'), fullPage: true })

  // 9. Pause: banner, actions disabled, timers stand still.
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
  await adminPage.getByRole('button', { name: 'Resume the queues' }).click()
  await bob.page.getByText('The queues are paused').waitFor({ state: 'hidden', timeout: TIMEOUT })
  check('resuming removes the banner', true)

  // 10. Ending the evening empties every queue.
  await adminPage.getByRole('button', { name: 'End the evening' }).click()
  await adminPage
    .getByRole('dialog', { name: 'End the evening?' })
    .getByRole('button', { name: 'End the evening' })
    .click()
  await waitText(bob.page.getByRole('status'), 'The queues are closed')
  await waitText(status(bob.page), 'You are not in any queue')
  check('ending the evening closes the queues and empties them', true)
  await ann.page.screenshot({ path: join(OUT, 'phone-closed.png'), fullPage: true })
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  // What every open page showed when it stopped, to diagnose the failure.
  let index = 0
  for (const context of browser.contexts()) {
    for (const openPage of context.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
      console.log(`  failure screenshot ${index}: ${openPage.url()}`)
    }
  }
} finally {
  await adminApi.post(`${BASE}/api/admin/queue/resume`)
  await adminApi.post(`${BASE}/api/admin/sessions/end`)
  for (const activity of activities) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { name: activity.name, capacity: activity.capacity, minimumCycleSeconds: 0, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('QUEUE SCREENS E2E', OUT))
