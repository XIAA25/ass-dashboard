// End-to-end test of the admin's achievements, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:achievements      (a test stack)
//
// Writing an achievement as a sentence for each place it can count, editing its levels, refusals worded by the
// backend, on and off, a phone in the dark theme, players kept out. It switches off what it made.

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

const OUT = outDir('achievements')
const browser = await chromium.launch()
const admin = adminCredentials()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const api = context.request
const activityName = `game-${RUN}`
const regular = `Regular ${RUN}`
const veteran = `Veteran ${RUN}`
const explorer = `Explorer ${RUN}`

const stored = async (name) =>
  (await (await api.get(`${BASE}/api/admin/achievements`)).json()).find((rule) => rule.name === name)

try {
  console.log(`Achievements E2E run ${RUN} against ${BASE}`)
  const page = await context.newPage()
  await logIn(page, admin.username, admin.password)
  const activity = await (
    await api.post(`${BASE}/api/admin/activities`, {
      data: { name: activityName, capacity: 1, minimumCycleSeconds: 0 },
    })
  ).json()

  await openAdminPage(page, 'Achievements')
  await page.getByRole('button', { name: 'Add an achievement' }).waitFor()
  const list = page.getByRole('list', { name: 'Achievements' })
  const onOff = (name) => list.getByRole('switch', { name, exact: true })
  const row = (name) =>
    list.getByRole('listitem').filter({ has: page.getByRole('switch', { name, exact: true }) })
  const sheet = page.getByRole('dialog', { name: 'Add an achievement' })
  const openNew = async () => {
    await page.getByRole('button', { name: 'Add an achievement' }).click()
    await sheet.waitFor()
  }
  const fillLevel = async (dialog, number, threshold, reward) => {
    const level = dialog.getByRole('group', { name: `Level ${number}`, exact: true })
    await level.getByLabel('Reach').fill(String(threshold))
    await level.getByLabel('Reward').fill(String(reward))
  }

  // 1. Any activity, three levels.
  await openNew()
  const add = sheet.getByRole('button', { name: 'Add the achievement' })
  await sheet.getByLabel('Name').fill(regular)
  check('without its levels an achievement cannot be added', await add.isDisabled(), 'enabled')
  await fillLevel(sheet, 1, 1, 100)
  check(
    'the only level cannot be removed',
    await sheet.getByRole('button', { name: 'Remove level 1' }).isDisabled(),
    'enabled',
  )
  await sheet.getByRole('button', { name: 'Add a level' }).click()
  await fillLevel(sheet, 2, 3, 200)
  await sheet.getByRole('button', { name: 'Add a level' }).click()
  await fillLevel(sheet, 3, 10, 500)
  const sentence = sheet.getByRole('status')
  check(
    'the form shows the sentence it makes',
    (await sentence.innerText()).startsWith('1, 3, 10 cycles on any activity.'),
    await sentence.innerText(),
  )
  await sentence.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'desktop-form.png') })
  await add.click()
  await sheet.waitFor({ state: 'hidden' })
  check(
    'it shows in the list, on, with its sentence, and its rewards are stored',
    (await onOff(regular).getAttribute('aria-checked')) === 'true' &&
      (await row(regular).innerText()).includes('1, 3, 10 cycles on any activity') &&
      (await stored(regular)).levels.map((level) => level.reward).join() === '100,200,500',
    await row(regular).innerText(),
  )

  // 2. One activity.
  await openNew()
  await sheet.getByLabel('Name').fill(veteran)
  await sheet.getByLabel('What counts').selectOption({ label: 'Hours played' })
  await sheet.getByLabel('Where').selectOption({ label: 'One activity' })
  await fillLevel(sheet, 1, 1000, 5000)
  check('one activity: it must be chosen', await add.isDisabled(), 'enabled')
  await sheet.getByLabel('Activity', { exact: true }).selectOption({ label: activityName })
  await add.click()
  await sheet.waitFor({ state: 'hidden' })
  const storedVeteran = await stored(veteran)
  check(
    'the chosen activity is stored, and named in the list',
    storedVeteran.activityId === activity.id &&
      storedVeteran.scope === 'ONE_ACTIVITY' &&
      (await row(veteran).innerText()).includes(`1,000 hours played on ${activityName}`),
    JSON.stringify(storedVeteran),
  )

  // 3. Not about particular activities; two equal levels are refused by the backend.
  await openNew()
  await sheet.getByLabel('Name').fill(explorer)
  await sheet.getByLabel('What counts').selectOption({ label: 'Different activities played' })
  check('different activities: no place to choose', (await sheet.getByLabel('Where').count()) === 0, 'shown')
  await fillLevel(sheet, 1, 5, 300)
  await sheet.getByRole('button', { name: 'Add a level' }).click()
  await fillLevel(sheet, 2, 5, 400)
  await add.click()
  await sheet.getByRole('alert').waitFor()
  check(
    'two levels reaching the same number are refused in the sheet, with the reason',
    (await sheet.getByRole('alert').innerText()).includes('the same number'),
    await sheet.getByRole('alert').innerText(),
  )
  await sheet.getByRole('button', { name: 'Remove level 2' }).click()
  await add.click()
  await sheet.waitFor({ state: 'hidden' })
  const storedExplorer = await stored(explorer)
  check(
    'removing one of them fixes it',
    storedExplorer.levels.length === 1 && storedExplorer.levels[0].reward === 300 && !storedExplorer.scope,
    JSON.stringify(storedExplorer),
  )

  // 4. Editing, and all activities together.
  await row(regular).getByRole('button').first().click()
  const edit = page.getByRole('dialog', { name: regular })
  await edit.getByLabel('Where').selectOption({ label: 'All activities together' })
  await edit.getByRole('button', { name: 'Remove level 1' }).click()
  await edit.getByRole('button', { name: 'Save' }).click()
  await edit.waitFor({ state: 'hidden' })
  check(
    'editing changes where it counts and its levels',
    (await row(regular).innerText()).includes('3, 10 cycles on all activities together') &&
      (await stored(regular)).levels.map((level) => level.reward).join() === '200,500',
    await row(regular).innerText(),
  )

  // 5. Off and on.
  await onOff(regular).click()
  await row(regular).getByText(', off').waitFor()
  check('switching off is stored and says so', !(await stored(regular)).enabled, 'still on')
  await onOff(regular).click()
  await row(regular).getByText(', off').waitFor({ state: 'hidden' })
  check('switching on again keeps its levels', (await stored(regular)).levels.length === 2, 'levels lost')

  // An activity that is off still shows its name, and stays chosen in the form.
  await api.put(`${BASE}/api/admin/activities/${activity.id}`, { data: { ...activity, enabled: false } })
  await page.reload()
  await row(veteran).getByRole('button').first().click()
  const chosen = page.getByRole('dialog', { name: veteran }).getByLabel('Activity', { exact: true })
  check(
    'an activity that is off stays chosen',
    (await chosen.inputValue()) === String(activity.id),
    await chosen.inputValue(),
  )
  await page.keyboard.press('Escape')

  // 6. Fits, with every admin page in the sidebar.
  const overflows = () =>
    page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  await page.screenshot({ path: join(OUT, 'desktop.png') })
  await page.setViewportSize({ width: 1024, height: 800 })
  check('the page fits at the width where the sidebar appears', !(await overflows()), 'scrolls sideways')
  await page.screenshot({ path: join(OUT, 'narrow-desktop.png') })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(`${BASE}/`)
  await openAccount(page)
  await page
    .getByRole('navigation', { name: 'Admin pages' })
    .getByRole('link', { name: 'Achievements' })
    .click()
  await row(regular).waitFor()
  check('on a phone, the Account page leads to it, and it fits', !(await overflows()), 'too wide')
  await page.screenshot({ path: join(OUT, 'phone-dark.png') })
  await row(regular).getByRole('button').first().click()
  await edit.waitFor()
  await page.screenshot({ path: join(OUT, 'phone-form-dark.png') })
  await edit.getByRole('status').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'phone-form-end-dark.png') })

  // 7. Players have no access.
  const playerContext = await browser.newContext()
  await playerContext.request.post(`${BASE}/api/authentication/register`, {
    data: { username: `c${RUN}`, password: 'player-password', metaGameOptIn: true },
  })
  const playerPage = await playerContext.newPage()
  await playerPage.goto(`${BASE}/admin/achievements`)
  await playerPage.getByRole('region', { name: 'Your status' }).waitFor()
  const refused = await playerContext.request.get(`${BASE}/api/admin/achievements`)
  check(
    'a player is sent to the board, and refused by the server',
    !playerPage.url().includes('/admin') && refused.status() === 403,
    `${playerPage.url()} ${refused.status()}`,
  )
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const openContext of browser.contexts()) {
    for (const openPage of openContext.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  for (const name of [regular, veteran, explorer]) {
    const rule = await stored(name).catch(() => undefined)
    if (rule?.enabled) {
      await api.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
    }
  }
  const activities = await (await api.get(`${BASE}/api/admin/activities`)).json()
  const made = activities.find((one) => one.name === activityName)
  if (made?.enabled) {
    await api.put(`${BASE}/api/admin/activities/${made.id}`, { data: { ...made, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('ACHIEVEMENTS E2E', OUT))
