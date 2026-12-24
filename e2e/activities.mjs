// End-to-end test of the admin's Activities page, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:activities      (a test stack)
//
// Adding, editing and switching activities on and off through the screens; refusals worded by the backend; the
// question before switching off an activity people are on; the hint when lowering the seats below those taken; the
// page while the queues are paused; a phone in the dark theme, through the Account page; players kept out. Like the queue test, it runs its
// own event: it refuses to run while one is running (ALLOW_ENDING_SESSION=1 overrides on a test stack), ends the
// event it started, and switches its activities off.

import { chromium } from 'playwright'
import { join } from 'node:path'
import {
  adminCredentials,
  BASE,
  check,
  finish,
  logIn,
  openAccount,
  openAdminPage,
  outDir,
  RUN,
} from './lib.mjs'

const OUT = outDir('activities')
const TIMEOUT = 10_000 // the board is polled every 2 s

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request
let startedEvent = false

const first = `arcade-${RUN}`
const renamed = `arcade-${RUN}-b`
const second = `other-${RUN}`

/** This run's activities, as the backend stores them. */
async function stored(name) {
  const all = await (await adminApi.get(`${BASE}/api/admin/activities`)).json()
  return all.find((activity) => activity.name === name)
}

async function player(suffix) {
  const context = await browser.newContext()
  const response = await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username: `a${RUN}${suffix}`, password: 'player-password', metaGameOptIn: false },
  })
  return { context, id: (await response.json()).id }
}

const setPlaying = (activity, user) =>
  adminApi.post(`${BASE}/api/admin/activities/${activity.id}/queue/set-playing/${user.id}`)
const add = (activity, user) =>
  adminApi.post(`${BASE}/api/admin/activities/${activity.id}/queue/add/${user.id}`)

try {
  console.log(`Activities page E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running.ok()) await adminApi.post(`${BASE}/api/admin/sessions/end`)

  // 1. Adding, without an event: the admin prepares the arcade.
  await openAdminPage(page, 'Activities')
  await page.getByRole('heading', { name: 'Activities', level: 1 }).waitFor()
  const list = page.getByRole('list', { name: 'Activities' })
  const row = (name) =>
    list.getByRole('listitem').filter({ has: page.getByRole('switch', { name, exact: true }) })
  const onOff = (name) => list.getByRole('switch', { name, exact: true })
  const open = (name) => row(name).getByRole('button').first().click()

  async function addThroughTheSheet(name, seats, seconds) {
    await page.getByRole('button', { name: 'Add an activity' }).click()
    const sheet = page.getByRole('dialog', { name: 'Add an activity' })
    await sheet.getByLabel('Name').fill(name)
    await sheet.getByLabel('Seats').fill(String(seats))
    await sheet.getByLabel('Shortest play that counts').fill(String(seconds))
    await sheet.getByRole('button', { name: 'Add the activity' }).click()
    return sheet
  }

  await page.getByRole('button', { name: 'Add an activity' }).click()
  const emptySheet = page.getByRole('dialog', { name: 'Add an activity' })
  check(
    'an activity without a name cannot be added',
    await emptySheet.getByRole('button', { name: 'Add the activity' }).isDisabled(),
    'enabled',
  )
  await page.keyboard.press('Escape')
  await emptySheet.waitFor({ state: 'hidden' })

  await (await addThroughTheSheet(first, 2, 0)).waitFor({ state: 'hidden' })
  await row(first).waitFor()
  check(
    'a new activity shows in the list, on, with its seats, and keeps its minimum cycle time',
    (await onOff(first).getAttribute('aria-checked')) === 'true' &&
      (await row(first).innerText()).includes('2 seats') &&
      (await stored(first)).minimumCycleSeconds === 0,
    await row(first).innerText(),
  )
  await (await addThroughTheSheet(second, 1, 60)).waitFor({ state: 'hidden' })
  await row(second).waitFor()

  const refused = await addThroughTheSheet(first.toUpperCase(), 1, 60)
  await refused.getByRole('alert').waitFor()
  check(
    'a name already taken (ignoring case) is refused in the sheet, with the reason',
    (await refused.getByRole('alert').innerText()).toLowerCase().includes('already'),
    await refused.getByRole('alert').innerText(),
  )
  await page.keyboard.press('Escape')
  await refused.waitFor({ state: 'hidden' })

  // 2. Editing.
  await open(first)
  const edit = page.getByRole('dialog', { name: first })
  check(
    'the edit sheet shows the saved values',
    (await edit.getByLabel('Name').inputValue()) === first &&
      (await edit.getByLabel('Seats').inputValue()) === '2' &&
      (await edit.getByLabel('Shortest play that counts').inputValue()) === '0',
    await edit.innerText(),
  )
  await edit.getByLabel('Name').fill(renamed)
  await edit.getByLabel('Shortest play that counts').fill('45')
  await edit.getByRole('button', { name: 'Save' }).click()
  await edit.waitFor({ state: 'hidden' })
  const afterEdit = await stored(renamed)
  check(
    'saving stores the changes and shows them in the list',
    afterEdit?.minimumCycleSeconds === 45 &&
      afterEdit.capacity === 2 &&
      afterEdit.enabled &&
      (await row(renamed).innerText()).includes('2 seats'),
    JSON.stringify(afterEdit),
  )

  // 3. Switching off with nobody on it: at once, and the row stays in its place.
  const namesBefore = await list.getByRole('switch').evaluateAll((all) => all.map((one) => one.ariaLabel))
  await onOff(renamed).click()
  await row(renamed).getByText(', off').waitFor({ timeout: TIMEOUT })
  const namesAfter = await list.getByRole('switch').evaluateAll((all) => all.map((one) => one.ariaLabel))
  check(
    'switching off an activity nobody is on asks nothing, and the row stays in its place',
    !(await stored(renamed)).enabled && namesBefore.join() === namesAfter.join(),
    namesAfter.join(),
  )
  await open(renamed)
  await page.getByLabel('Shortest play that counts').fill('0')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  check('editing an activity that is off keeps it off', !(await stored(renamed)).enabled, 'switched on')
  await onOff(renamed).click()
  await row(renamed).getByText(', off').waitFor({ state: 'hidden', timeout: TIMEOUT })
  check('switching it on again shows it to players', (await stored(renamed)).enabled, 'still off')

  // 4. With people on it: two play, one waits.
  await adminApi.post(`${BASE}/api/admin/sessions/start`)
  startedEvent = true
  const activity = await stored(renamed)
  const players = [await player('x'), await player('y'), await player('z')]
  await setPlaying(activity, players[0])
  await setPlaying(activity, players[1])
  await add(activity, players[2])
  await onOff(renamed).waitFor()
  await page.waitForTimeout(2500) // the page's next board read
  await open(renamed)
  const lower = page.getByRole('dialog', { name: renamed })
  await lower.getByLabel('Seats').fill('1')
  check(
    'lowering the seats below those taken says that nobody is removed',
    (await lower.innerText()).includes('2 seats are taken now. Nobody is removed'),
    await lower.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-edit.png') })
  await page.keyboard.press('Escape')
  await lower.waitFor({ state: 'hidden' })

  await onOff(renamed).click()
  const question = page.getByRole('dialog', { name: `Switch off ${renamed}?` })
  await question.waitFor()
  check(
    'switching off an activity in use says what happens to the people on it',
    (await question.innerText()).includes('2 plays end and 1 player leaves the queue.'),
    await question.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-switch-off.png') })
  await question.getByRole('button', { name: 'Keep it on' }).click()
  await question.waitFor({ state: 'hidden' })
  check('"Keep it on" changes nothing', (await stored(renamed)).enabled, 'switched off')

  // 5. Paused: nothing can be changed, but an activity can still be added.
  await adminApi.post(`${BASE}/api/admin/queue/pause`)
  await page.getByRole('status').filter({ hasText: 'The queues are paused' }).waitFor({ timeout: TIMEOUT })
  check(
    'while paused, rows and switches are disabled and adding is not',
    (await onOff(renamed).isDisabled()) &&
      (await row(renamed).getByRole('button').first().isDisabled()) &&
      (await page.getByRole('button', { name: 'Add an activity' }).isEnabled()),
    'wrong state',
  )
  await page.screenshot({ path: join(OUT, 'desktop-paused.png') })
  await adminApi.post(`${BASE}/api/admin/queue/resume`)
  await page
    .getByRole('status')
    .filter({ hasText: 'The queues are paused' })
    .waitFor({ state: 'hidden', timeout: TIMEOUT })

  await onOff(renamed).click()
  await question.getByRole('button', { name: 'Switch it off' }).click()
  await row(renamed).getByText(', off').waitFor({ timeout: TIMEOUT })
  const board = await (await adminApi.get(`${BASE}/api/board`)).json()
  check(
    'confirming switches it off and takes it off the board',
    !(await stored(renamed)).enabled && !board.activities.some((one) => one.id === activity.id),
    JSON.stringify(board.activities.map((one) => one.name)),
  )
  await page.screenshot({ path: join(OUT, 'desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 640, height: 800 })
  await page.screenshot({ path: join(OUT, 'narrow.png') })
  const overflows = () =>
    page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  check('at 640 px the page fits', !(await overflows()), 'the page scrolls sideways')

  // 6. A phone, in the dark theme, through the Account page.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(`${BASE}/`)
  await openAccount(page)
  await page
    .getByRole('navigation', { name: 'Admin pages' })
    .getByRole('link', { name: 'Activities' })
    .click()
  await row(second).waitFor()
  check('on a phone, the Account page leads to it, which fits the screen', !(await overflows()), 'too wide')
  await page.screenshot({ path: join(OUT, 'phone-dark.png') })
  await open(second)
  await page.getByRole('dialog', { name: second }).waitFor()
  await page.screenshot({ path: join(OUT, 'phone-edit-dark.png') })

  // 7. Players have no access.
  const playerPage = await players[0].context.newPage()
  await playerPage.goto(`${BASE}/admin/activities`)
  await playerPage.getByRole('region', { name: 'Your status' }).waitFor()
  check(
    'a player opening the page is sent to the board',
    !playerPage.url().includes('/admin'),
    playerPage.url(),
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
  for (const name of [first, renamed, second]) {
    const activity = await stored(name).catch(() => undefined)
    if (activity?.enabled) {
      await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
        data: { ...activity, enabled: false },
      })
    }
  }
  await browser.close()
}

process.exit(finish('ACTIVITIES PAGE E2E', OUT))
