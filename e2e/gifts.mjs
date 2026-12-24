// End-to-end test of what the admin gives a player, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:gifts
//
// The player pulls once with a free pull; everything else is given to an account of this run.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('gifts')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const phone = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
  reducedMotion: 'reduce',
})
const laptop = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const player = `g${RUN}`

const noticeOn = (page) => page.getByRole('region', { name: /^You got/ })
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

try {
  console.log(`Gifts E2E run ${RUN} against ${BASE}`)
  const registration = await phone.request.post(`${BASE}/api/authentication/register`, {
    data: { username: player, password: 'player-password', metaGameOptIn: true },
  })
  if (!registration.ok()) throw new Error(`registering: ${registration.status()}`)
  const { id: playerId } = await registration.json()
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  const { currencyName } = await (await adminContext.request.get(`${BASE}/api/branding`)).json()
  const { pullPrice, maxWaitingCreations } = await (
    await adminContext.request.get(`${BASE}/api/admin/settings/gacha`)
  ).json()
  const rarity = (await (await adminContext.request.get(`${BASE}/api/admin/gacha/rarities`)).json()).at(-1)

  // The player has the Gacha page open all along.
  const page = await phone.newPage()
  await page.goto(`${BASE}/gacha`)
  await page.getByText('can’t afford a pull yet').waitFor()

  const open = async (button) => {
    await adminPage.goto(`${BASE}/admin/players`)
    await adminPage.getByRole('button', { name: player }).click()
    await adminPage.getByRole('button', { name: button }).click()
    return adminPage.getByRole('dialog', { name: `${button} to ${player}` })
  }

  // 1. Free pulls.
  let sheet = await open('Give free pulls')
  await sheet.getByLabel('Amount').fill('')
  check(
    'without an amount nothing can be given',
    await sheet.getByRole('button', { name: 'Give', exact: true }).isDisabled(),
  )
  await sheet.getByLabel('Amount').fill('1001')
  check(
    'more than allowed is refused',
    await sheet.getByRole('button', { name: 'Give', exact: true }).isDisabled(),
  )
  await sheet.getByLabel('Amount').fill('3')
  await sheet.getByRole('button', { name: 'Give 3 free pulls' }).click()
  await adminPage.getByRole('dialog', { name: `${player} got 3 free pulls` }).waitFor()
  await page.getByRole('region', { name: 'You got 3 free pulls' }).waitFor({ timeout: 10_000 })
  await page.getByText('You have 3 free pulls, used first.').waitFor()
  check('the open page announces them and has them', true)
  const number = page.getByLabel('Number of pulls')
  const pullForFree = page.getByRole('button', { name: 'Pull for free' })
  await number.fill('1')
  const one = await pullForFree.isEnabled()
  await number.fill('3')
  check('pulls they cover are free', one && (await pullForFree.isEnabled()))

  // 2. The currency, and what a mix costs.
  sheet = await open(`Give ${currencyName}`)
  await sheet.getByLabel('Amount').fill(String(pullPrice * 2))
  await sheet.getByRole('button', { name: /^Give \d/ }).click()
  await adminPage.getByRole('dialog').getByText('They see a notice about it.').waitFor()
  await page.getByRole('region', { name: 'You got gifts' }).waitFor({ timeout: 10_000 })
  await number.fill('4')
  check(
    'only what the free pulls do not cover is paid',
    await page
      .getByRole('button', { name: `Pull for ${pullPrice.toLocaleString('en-US')} ${currencyName}` })
      .isEnabled(),
    await page.locator('main').innerText(),
  )
  await number.fill('1')
  await pullForFree.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click()
  await page.getByText('You have 2 free pulls, used first.').waitFor()
  check('a free pull is used first', true)

  // 3. Creations of a chosen rarity, past the limit.
  sheet = await open('Give creations')
  await sheet.getByLabel('Rarity').selectOption({ label: rarity.name })
  const many = Math.min(100, maxWaitingCreations + 1)
  await sheet.getByLabel('Amount').fill(String(many))
  await adminPage.screenshot({ path: join(OUT, 'give-creations-light.png') })
  await sheet.getByRole('button', { name: `Give ${many} ${rarity.name} creations` }).click()
  await adminPage.getByRole('dialog', { name: `${player} got ${many} ${rarity.name} creations` }).waitFor()
  const notice = noticeOn(page)
  await page.getByText('You can pull again when you have fewer than').waitFor()
  check(
    'past the limit the player cannot pull, but can create',
    (await pullForFree.isDisabled()) &&
      (await page
        .getByRole('region', { name: 'Waiting creations' })
        .getByText('Make your own item')
        .isVisible()),
  )
  check('the notice fits a phone', await fits(page))
  await page.screenshot({ path: join(OUT, 'phone-gacha-dark.png'), fullPage: true })

  // 4. Opened once: everything is listed, and the line is gone everywhere.
  const other = await laptop.newPage()
  await logIn(other, player, 'player-password')
  await noticeOn(other).waitFor()
  await other.screenshot({ path: join(OUT, 'desktop-board-light.png') })
  await notice.getByRole('button', { name: 'You got gifts' }).click()
  const details = page.getByRole('dialog', { name: 'You got gifts' })
  await details.waitFor()
  await notice.waitFor({ state: 'detached' })
  await noticeOn(other).waitFor({ state: 'detached', timeout: 10_000 })
  const all = await details.innerText()
  check(
    'opening the notice lists every gift, and removes it on the laptop too',
    [
      'From the admin',
      '3 free pulls',
      `${(pullPrice * 2).toLocaleString('en-US')} ${currencyName}`,
      `${many} ${rarity.name} creations`,
    ].every((part) => all.includes(part)),
    all,
  )
  await page.screenshot({ path: join(OUT, 'phone-details-dark.png') })
  await details.getByRole('link', { name: 'Go to the gacha' }).click()
  await details.waitFor({ state: 'detached' })

  // Closed without opening it. Two gifts of a kind are added up.
  for (const amount of [1, 3]) {
    const given = await adminContext.request.post(`${BASE}/api/admin/users/${playerId}/free-pulls`, {
      data: { amount },
    })
    if (!given.ok()) throw new Error(`giving free pulls: ${given.status()}`)
  }
  for (const open of [page, other]) {
    await open.getByRole('region', { name: 'You got 4 free pulls' }).waitFor({ timeout: 10_000 })
  }
  await notice.getByRole('button', { name: 'Close' }).click()
  await notice.waitFor({ state: 'detached' })
  await noticeOn(other).waitFor({ state: 'detached', timeout: 10_000 })
  check('closing it on the phone closes it on the laptop', true)

  // 5. The player's sheet on the admin's phone.
  await adminPage.setViewportSize({ width: 390, height: 844 })
  await adminPage.goto(`${BASE}/admin/players`)
  await adminPage.getByRole('button', { name: player }).click()
  await adminPage.getByRole('button', { name: 'Give creations' }).waitFor()
  check('the player’s sheet fits a phone', await fits(adminPage))
  await adminPage.screenshot({ path: join(OUT, 'phone-player-sheet-light.png') })
  await adminPage.setViewportSize({ width: 1024, height: 900 })

  // 6. With the meta-game off there is nothing to give.
  await phone.request.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn: false } })
  await adminPage.goto(`${BASE}/admin/players`)
  await adminPage.getByRole('button', { name: player }).click()
  await adminPage.getByRole('button', { name: 'Create a password reset code' }).waitFor()
  check(
    'with the meta-game off there is no way to give anything',
    (await adminPage.getByRole('button', { name: /^Give / }).count()) === 0,
  )
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const open of context.pages()) {
      await open.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  await browser.close()
}

process.exit(finish('GIFTS E2E', OUT))
