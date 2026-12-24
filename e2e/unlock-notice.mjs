// End-to-end test of the notice about new unlocks, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:unlock-notice      (a test stack)
//
// It appears by itself on an open page, stays until it is opened or closed, is then gone on the player's other device
// too, and with the meta-game off. It uses achievements the admin gives, so it needs no event, and switches them off at the
// end; the player keeps them.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('unlock-notice')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext()
const adminApi = adminContext.request
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
const laptop = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const player = `n${RUN}`
const rules = []

async function post(api, path, data) {
  const response = await api.post(`${BASE}/api${path}`, { data })
  if (!response.ok()) throw new Error(`${path}: ${response.status()} ${await response.text()}`)
  return response
}

async function give(name, reward, userId) {
  const rule = await (
    await post(adminApi, '/admin/achievements', {
      name: `${name} ${RUN}`,
      statistic: 'GIVEN_BY_ADMIN',
      resetsAfterPrestige: false,
      secret: false,
      levels: [{ threshold: 1, reward }],
    })
  ).json()
  rules.push(rule)
  await post(adminApi, `/admin/achievements/${rule.id}/give`, { userId })
}

const noticeOn = (page) => page.getByRole('region', { name: /^You unlocked/ })
const scrollsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

try {
  console.log(`Unlock notice E2E run ${RUN} against ${BASE}`)
  await post(adminApi, '/authentication/login', { username: admin.username, password: admin.password })
  const { currencyName } = await (await adminApi.get(`${BASE}/api/branding`)).json()
  const { id: playerId } = await (
    await post(phone.request, '/authentication/register', {
      username: player,
      password: 'player-password',
      metaGameOptIn: true,
    })
  ).json()

  // 1. It appears by itself, on the page that is open.
  const page = await phone.newPage()
  await page.goto(`${BASE}/achievements`)
  await page.getByText(`0 ${currencyName}`, { exact: true }).waitFor()
  check('without a new unlock there is no notice', (await noticeOn(page).count()) === 0)
  await give('Champion', 500, playerId)
  const notice = noticeOn(page)
  await notice.waitFor({ timeout: 10_000 })
  const one = await notice.innerText()
  check(
    'an unlock is announced by itself, with what it paid',
    [`You unlocked Champion ${RUN}`, `+500 ${currencyName}`].every((part) => one.includes(part)),
    one,
  )
  await page.getByText(`500 ${currencyName}`, { exact: true }).waitFor({ timeout: 5000 })
  check('the balance on the page follows', true)

  // 2. Several.
  for (const [name, reward] of [
    ['Second', 10],
    ['Third', 20],
    ['Fourth', 30],
    ['Fifth', 40],
  ]) {
    await give(name, reward, playerId)
  }
  await page.getByRole('region', { name: 'You unlocked 5 achievements' }).waitFor({ timeout: 10_000 })
  const five = await notice.innerText()
  check('five are one line, with what they paid together', five.includes(`+600 ${currencyName}`), five)
  check(
    'the line is no higher than one to tap',
    (await notice.boundingBox()).height <= 44,
    (await notice.boundingBox()).height,
  )
  await page.goto(`${BASE}/dinner`)
  await notice.waitFor()
  check('it is on other pages too, and fits a phone', !(await scrollsSideways(page)), 'scrolls sideways')
  await page.goto(`${BASE}/`)
  await notice.waitFor()
  await page.screenshot({ path: join(OUT, 'phone-board-dark.png') })

  // 3. Off and on again.
  const metaGame = (metaGameOptIn) =>
    phone.request.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn } })
  await metaGame(false)
  await page.goto(`${BASE}/achievements`)
  await page.getByText('The meta-game is off').waitFor()
  check('with the meta-game off there is no notice', (await notice.count()) === 0)
  await metaGame(true)

  // 4. Closed once, closed everywhere.
  const other = await laptop.newPage()
  await logIn(other, player, 'player-password')
  await noticeOn(other).waitFor()
  await other.screenshot({ path: join(OUT, 'desktop-board-light.png') })
  await page.reload()
  await notice.getByRole('button', { name: 'Close' }).click()
  await notice.waitFor({ state: 'detached' })
  await noticeOn(other).waitFor({ state: 'detached', timeout: 10_000 })
  check('closing it on the phone closes it on the laptop', true)
  await page.reload()
  await page.getByRole('list', { name: 'Permanent' }).waitFor()
  await page.waitForLoadState('networkidle')
  check('it stays closed after a reload', (await notice.count()) === 0)

  // 5. Opening it shows everything, and closes it everywhere too.
  for (const [name, reward] of [
    ['Seventh', 70],
    ['Eighth', 80],
  ]) {
    await give(name, reward, playerId)
  }
  await page.getByRole('region', { name: 'You unlocked 2 achievements' }).waitFor({ timeout: 10_000 })
  await noticeOn(other).waitFor({ timeout: 10_000 })
  await notice.getByRole('button', { name: 'You unlocked 2 achievements' }).click()
  const details = page.getByRole('dialog', { name: 'You unlocked 2 achievements' })
  await details.waitFor()
  await notice.waitFor({ state: 'detached' })
  await noticeOn(other).waitFor({ state: 'detached', timeout: 10_000 })
  check('opening it removes the line, on the laptop too', true)
  // Longer than the page takes to ask again: the details have to survive that.
  await page.waitForTimeout(6000)
  const both = await details.innerText()
  check(
    'the details stay open, with each one and what it paid',
    [
      `150 ${currencyName} together`,
      `Seventh ${RUN}`,
      `+70 ${currencyName}`,
      `Eighth ${RUN}`,
      `+80 ${currencyName}`,
    ].every((part) => both.includes(part)),
    both,
  )
  await page.screenshot({ path: join(OUT, 'phone-details-dark.png') })
  await page.goto(`${BASE}/`)

  // 6. Only what is new.
  await give('Sixth', 60, playerId)
  await notice.waitFor({ timeout: 10_000 })
  const next = await notice.innerText()
  check(
    'the next unlock is announced alone',
    next.includes(`You unlocked Sixth ${RUN}`) && !next.includes('Fifth'),
    next,
  )
  await notice.getByRole('button', { name: `You unlocked Sixth ${RUN}` }).click()
  const alone = page.getByRole('dialog', { name: `You unlocked Sixth ${RUN}` })
  await alone.getByText('Given by the admin').waitFor()
  await alone.getByRole('link', { name: 'See your achievements' }).click()
  await page.getByRole('list', { name: 'Permanent' }).waitFor()
  check('its link opens the achievements and closes the details', (await alone.count()) === 0)
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  for (const rule of rules) {
    await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('UNLOCK NOTICE E2E', OUT))
