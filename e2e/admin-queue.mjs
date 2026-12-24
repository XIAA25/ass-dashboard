// End-to-end test of the admin's actions on players, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:admin-queue      (a test stack)
//
// Everything is done through the admin's screen: the player picker (search, where everyone is, adding, setting
// playing, the warning that it ends a play elsewhere), and in the queue sheet putting first, setting playing,
// removing and ending a play with their question; the pause; Escape closing one sheet at a time; a player seeing
// none of it. It refuses to run while an event is running (ALLOW_ENDING_SESSION=1 overrides on a test stack), ends
// the event it started, and switches its activities off.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('admin-queue')
const TIMEOUT = 10_000 // the board is polled every 2 s

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request
const activities = []
let startedEvent = false

async function createActivity(name, capacity) {
  const response = await adminApi.post(`${BASE}/api/admin/activities`, {
    data: { name, capacity, minimumCycleSeconds: 0 },
  })
  const activity = await response.json()
  activities.push(activity)
  return activity
}

async function register(suffix) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const username = `k${RUN}${suffix}`
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: 'player-password', metaGameOptIn: false },
  })
  return { context, username }
}

/** The activity's queue as the backend has it, as names. */
async function queue(activity) {
  const board = await (await adminApi.get(`${BASE}/api/board`)).json()
  const { playing, offered, waiting } = board.activities.find((one) => one.id === activity.id)
  const names = (players) => players.map((player) => player.username).join()
  return { playing: names(playing), offered: names(offered), waiting: names(waiting) }
}

try {
  console.log(`Admin queue actions E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running.ok()) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  const solo = await createActivity(`ksolo-${RUN}`, 1)
  const duo = await createActivity(`kduo-${RUN}`, 2)
  const [ann, bob, cid] = await Promise.all(['ann', 'bob', 'cid'].map(register))
  await adminApi.post(`${BASE}/api/admin/sessions/start`)
  startedEvent = true

  const sheetOf = (activity) => page.getByRole('dialog', { name: activity.name })
  const picker = page.getByRole('dialog', { name: 'Add a player' })
  const openSheet = async (activity) => {
    await page.getByRole('button', { name: activity.name, exact: true }).click()
    await sheetOf(activity).waitFor()
  }
  const sheet = sheetOf(solo)
  const rowOf = (player, within = sheet) => within.getByRole('button', { name: new RegExp(player.username) })
  const actionsOn = (player) => sheet.getByRole('group', { name: `Admin actions for ${player.username}` })
  const questionOn = (player) => sheet.getByRole('group', { name: `Confirm for ${player.username}` })
  const inSection = (name, player) =>
    sheet.getByRole('region', { name }).getByRole('button', { name: new RegExp(player.username) })
  const buttons = async (group) => (await group.getByRole('button').allInnerTexts()).join()

  async function pick(player, action) {
    await page.getByRole('button', { name: 'Add a player' }).click()
    await picker.getByLabel('Find a player').fill(player.username.toUpperCase())
    await rowOf(player, picker).click()
    await picker.getByRole('button', { name: action }).click()
    await picker.waitFor({ state: 'hidden' })
  }

  // 1. The picker.
  await openSheet(solo)
  await sheet.getByRole('button', { name: 'Add a player' }).click()
  await picker.getByLabel('Find a player').fill(ann.username.toUpperCase())
  await rowOf(ann, picker).waitFor() // the accounts are loaded when the picker opens
  check(
    'the picker finds a player whatever the case, and says where they are',
    (await picker.getByRole('listitem').count()) === 1 &&
      (await rowOf(ann, picker).innerText()).includes('Not in a queue'),
    await picker.innerText(),
  )
  check(
    'nothing can be done before someone is picked',
    (await picker.getByRole('button', { name: 'Add to the queue' }).isDisabled()) &&
      (await picker.getByRole('button', { name: 'Set playing now' }).isDisabled()),
    'enabled',
  )
  await page.keyboard.press('Escape')
  await sheet.waitFor()
  check('closing the picker goes back to the queue', (await picker.count()) === 0, 'still open')
  await pick(ann, 'Add to the queue')
  await inSection('Playing', ann).waitFor({ timeout: TIMEOUT })
  check(
    'adding someone to a free activity offers them the seat',
    (await queue(solo)).offered === ann.username,
  )

  // 2. In the queue sheet: set playing the player who was offered the seat.
  await rowOf(ann).click()
  check(
    'an offered player can be set playing or removed',
    (await buttons(actionsOn(ann))) === 'Set playing,Remove from the queue',
    await buttons(actionsOn(ann)),
  )
  await actionsOn(ann).getByRole('button', { name: 'Set playing' }).click()
  await actionsOn(ann).getByRole('button', { name: 'End their play' }).waitFor({ timeout: TIMEOUT })
  check('"Set playing" starts their play', (await queue(solo)).playing === ann.username)

  // 3. A line forms; the picker knows the seats are taken.
  await pick(bob, 'Add to the queue')
  await pick(cid, 'Add to the queue')
  await inSection('Waiting', cid).waitFor({ timeout: TIMEOUT })
  await sheet.getByRole('button', { name: 'Add a player' }).click()
  await picker.getByLabel('Find a player').fill(RUN)
  check(
    'players already here are disabled, with their place',
    (await rowOf(ann, picker).isDisabled()) &&
      (await rowOf(ann, picker).innerText()).includes('Playing here') &&
      (await rowOf(cid, picker).innerText()).includes('#2 in line here'),
    await picker.innerText(),
  )
  check(
    'with every seat taken, the picker says they can only join the queue',
    (await picker.innerText()).includes('Every seat is taken: they can only join the queue.'),
    await picker.innerText(),
  )
  await page.keyboard.press('Escape')

  // 4. Put first.
  await rowOf(cid).click()
  check(
    'a waiting player without a free seat can be put first or removed, not set playing',
    (await buttons(actionsOn(cid))) === 'Put first,Remove from the queue',
    await buttons(actionsOn(cid)),
  )
  await actionsOn(cid).getByRole('button', { name: 'Put first' }).click()
  await rowOf(cid).filter({ hasText: 'Priority' }).waitFor({ timeout: TIMEOUT })
  check(
    '"Put first" moves them to the front; the button is gone',
    (await queue(solo)).waiting === `${cid.username},${bob.username}` &&
      (await buttons(actionsOn(cid))) === 'Remove from the queue',
    JSON.stringify(await queue(solo)),
  )
  await page.screenshot({ path: join(OUT, 'desktop-actions.png') })

  // 5. Removing asks first, naming the player.
  await rowOf(bob).click()
  await actionsOn(bob).getByRole('button', { name: 'Remove from the queue' }).click()
  check(
    'removing asks first and names the player, with the focus on Cancel',
    (await questionOn(bob).innerText()).includes(`Remove ${bob.username} from the queue?`) &&
      (await page.evaluate(() => document.activeElement?.textContent)) === 'Cancel',
    await questionOn(bob).innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-confirm.png') })
  await questionOn(bob).getByRole('button', { name: 'Cancel' }).click()
  check('"Cancel" keeps them in line', (await queue(solo)).waiting.includes(bob.username))
  await actionsOn(bob).getByRole('button', { name: 'Remove from the queue' }).click()
  await questionOn(bob).getByRole('button', { name: 'Remove' }).click()
  await rowOf(bob).waitFor({ state: 'hidden', timeout: TIMEOUT })
  check('confirming removes them', (await queue(solo)).waiting === cid.username)

  // 6. Ending a play: the seat goes to the next in line.
  await rowOf(ann).click()
  await actionsOn(ann).getByRole('button', { name: 'End their play' }).click()
  await questionOn(ann).getByRole('button', { name: 'End their play' }).click()
  await inSection('Playing', cid).waitFor({ timeout: TIMEOUT })
  check(
    'ending a play frees the seat, offered to the next player',
    (await queue(solo)).playing === '' && (await queue(solo)).offered === cid.username,
    JSON.stringify(await queue(solo)),
  )
  await rowOf(cid).click()
  await actionsOn(cid).getByRole('button', { name: 'Set playing' }).click()
  await actionsOn(cid).getByRole('button', { name: 'End their play' }).waitFor({ timeout: TIMEOUT })
  await page.keyboard.press('Escape')

  // 7. Set playing from the picker ends a play elsewhere, and says so.
  await openSheet(duo)
  await page.getByRole('button', { name: 'Add a player' }).click()
  await picker.getByLabel('Find a player').fill(cid.username)
  await rowOf(cid, picker)
    .filter({ hasText: `Playing ${solo.name}` })
    .click()
  check(
    'the picker warns that setting playing ends the play elsewhere',
    (await picker.innerText()).includes(`Set playing now ends ${cid.username}’s play on ${solo.name}.`),
    await picker.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-picker.png') })
  await picker.getByRole('button', { name: 'Set playing now' }).click()
  await picker.waitFor({ state: 'hidden' })
  check(
    'they play on the new activity only',
    (await queue(duo)).playing === cid.username && (await queue(solo)).playing === '',
    JSON.stringify([await queue(duo), await queue(solo)]),
  )
  await page.keyboard.press('Escape')

  // 8. The question about ending a play takes the place of the queue; Escape changes nothing.
  await openSheet(solo)
  await pick({ username: admin.username }, 'Set playing now')
  await sheet.getByRole('button', { name: 'Done playing' }).click()
  const donePrompt = page.getByRole('dialog', { name: 'End your play?' })
  await donePrompt.waitFor()
  await page.keyboard.press('Escape')
  await donePrompt.waitFor({ state: 'hidden' })
  check(
    'Escape closes the question, and the play goes on',
    (await queue(solo)).playing === admin.username,
    JSON.stringify(await queue(solo)),
  )
  await openSheet(solo)

  // 9. Paused: nothing can be done.
  await rowOf({ username: 'You' }).click()
  await adminApi.post(`${BASE}/api/admin/queue/pause`)
  const addButton = sheet.getByRole('button', { name: 'Add a player' })
  await addButton.and(page.locator(':disabled')).waitFor({ timeout: TIMEOUT })
  check(
    'while paused, the admin actions are disabled',
    await actionsOn({ username: admin.username }).getByRole('button').first().isDisabled(),
    'enabled',
  )
  await adminApi.post(`${BASE}/api/admin/queue/resume`)
  await addButton.and(page.locator(':enabled')).waitFor({ timeout: TIMEOUT })

  // 10. A phone in the dark theme.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await pick(bob, 'Add to the queue')
  await rowOf(bob).click()
  await page.screenshot({ path: join(OUT, 'phone-actions-dark.png') })
  await addButton.click()
  await picker.getByLabel('Find a player').fill(RUN)
  await rowOf(ann, picker).click()
  await page.screenshot({ path: join(OUT, 'phone-picker-dark.png') })

  // 11. A player sees none of it.
  const playerPage = await bob.context.newPage()
  await playerPage.goto(`${BASE}/`)
  await playerPage.getByRole('button', { name: solo.name, exact: true }).click()
  const playerSheet = playerPage.getByRole('dialog', { name: solo.name })
  await rowOf({ username: 'You' }, playerSheet).click()
  await playerSheet.getByLabel(`${bob.username}'s details`).waitFor()
  check(
    'a player sees no admin action',
    // Only the group with the player's numbers.
    (await playerSheet.getByRole('group').count()) === 1 &&
      (await playerSheet.getByRole('button', { name: 'Remove from the queue' }).count()) === 0 &&
      (await playerSheet.getByRole('button', { name: 'Add a player' }).count()) === 0,
    await playerSheet.innerText(),
  )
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
  // Only clean up an event this run started.
  if (startedEvent) {
    await adminApi.post(`${BASE}/api/admin/queue/resume`)
    await adminApi.post(`${BASE}/api/admin/sessions/end`)
  }
  for (const activity of activities) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { ...activity, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('ADMIN QUEUE ACTIONS E2E', OUT))
