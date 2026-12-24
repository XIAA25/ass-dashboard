// End-to-end test of the navigation and the Account page, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:navigation      (a test stack)
//
// The sidebar on a computer and the bar at the bottom of a phone: which pages they have for a player and for the admin,
// that they mark the page that is open, and that every one can be tapped. The Account page: what it says and what each
// line opens. The tabs of the settings, each with its own address. Escape closes the top popup only, and the focus goes
// back to what opened it. It changes nothing but the theme on its own device.

import { chromium } from 'playwright'
import { join } from 'node:path'
import {
  accountLine,
  adminCredentials,
  BASE,
  check,
  finish,
  logIn,
  openAccount,
  outDir,
  RUN,
} from './lib.mjs'

const OUT = outDir('navigation')
const browser = await chromium.launch()
const admin = adminCredentials()

const texts = async (locator) => (await locator.allInnerTexts()).map((text) => text.trim()).join()
const main = (page) => page.getByRole('navigation', { name: 'Main' })
// Only where it leads: a test doesn't open GitHub.
const FEEDBACK = 'https://github.com/XIAA25/arcade-scheduling-system/issues/new'
const leadsToFeedback = async (link) =>
  (await link.getAttribute('href')) === FEEDBACK && (await link.getAttribute('target')) === '_blank'
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

try {
  console.log(`Navigation E2E run ${RUN} against ${BASE}`)
  const phone = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true })
  const username = `v${RUN}`.padEnd(32, 'w')
  await phone.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: 'player-password', metaGameOptIn: true },
  })

  // 1. A player's phone.
  const page = await phone.newPage()
  await page.goto(`${BASE}/`)
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  const bar = main(page).getByRole('link')
  check(
    'the bar has the pages of a player, then Account',
    (await texts(bar)) === 'Board,Dinner,Achievements,Gacha,Account',
    await texts(bar),
  )
  const boxes = await bar.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON()))
  check(
    'it is at the bottom, and each can be tapped over 44 px or more',
    boxes.every((box) => box.bottom <= 780 && box.top > 700 && box.height >= 44 && box.width >= 44),
    JSON.stringify(boxes),
  )
  check(
    'a phone has no sidebar',
    (await page.getByRole('navigation', { name: 'Account' }).count()) === 0,
    'shown',
  )
  for (const [name, path] of [
    ['Dinner', '/dinner'],
    ['Achievements', '/achievements'],
    ['Gacha', '/gacha'],
    ['Board', '/'],
  ]) {
    await main(page).getByRole('link', { name }).click()
    await page.waitForURL(`${BASE}${path}`)
    await main(page).locator('[aria-current=page]', { hasText: name }).waitFor()
    check(
      `${name} opens, is the only one marked, and fits 360 px`,
      (await main(page).locator('[aria-current=page]').count()) === 1 && (await fits(page)),
    )
  }

  // 2. The Account page of a player.
  await openAccount(page)
  const account = page.getByRole('list', { name: 'Account' })
  check(
    'it has the name as its title, and a line per setting with its value',
    (await page.getByRole('heading', { level: 1 }).innerText()) === username &&
      /Theme\s+Same as device/.test(await account.innerText()) &&
      /Meta-game\s+On/.test(await account.innerText()) &&
      (await account.innerText()).includes('Join by QR code') &&
      (await account.innerText()).includes('Change my password'),
    await account.innerText(),
  )
  check('a long name fits', await fits(page), 'scrolls sideways')
  const feedbackLine = account.getByRole('link', { name: 'Give feedback' })
  check(
    'it has the link for feedback, high enough to tap',
    (await leadsToFeedback(feedbackLine)) && (await feedbackLine.boundingBox()).height >= 44,
    await feedbackLine.getAttribute('href'),
  )
  check(
    'a player finds no admin page there',
    (await page.locator('a[href^="/admin"]').count()) === 0,
    'found one',
  )
  await page.screenshot({ path: join(OUT, 'phone-player.png') })
  for (const title of ['Theme', 'Meta-game', 'Change my password']) {
    await accountLine(page, title).click()
    const popup = page.getByRole('dialog', { name: title })
    await popup.waitFor()
    const focusInside = await popup.evaluate((dialog) => dialog.contains(document.activeElement))
    await page.keyboard.press('Escape')
    await popup.waitFor({ state: 'hidden' })
    check(
      `"${title}" opens a popup with the focus in it; Escape closes it and gives the focus back`,
      focusInside && (await accountLine(page, title).evaluate((line) => line === document.activeElement)),
      await page.evaluate(() => document.activeElement?.textContent),
    )
  }
  await account.getByRole('link', { name: 'Join by QR code' }).click()
  await page.getByRole('heading', { name: 'Join by QR code' }).waitFor()
  check(
    'Account stays marked on a page that is reached from it',
    (await texts(main(page).locator('[aria-current=page]'))) === 'Account',
    await texts(main(page).locator('[aria-current=page]')),
  )
  await page.getByRole('main').getByRole('link', { name: 'Account' }).click()
  await account.waitFor()
  check('and it leads back', page.url().endsWith('/account'), page.url())

  // 3. The admin, on a phone and on a computer.
  const ADMIN_PAGES = 'Activities,Achievements,Items,Players,Settings,Branding'
  const adminContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  await openAccount(adminPage)
  const onAccount = adminPage.getByRole('navigation', { name: 'Admin pages' })
  check(
    'on a phone the admin finds the admin pages on the Account page',
    (await texts(onAccount.getByRole('link'))) === ADMIN_PAGES,
    await texts(onAccount.getByRole('link')),
  )
  await adminPage.screenshot({ path: join(OUT, 'phone-admin.png'), fullPage: true })
  await adminPage.setViewportSize({ width: 1280, height: 900 })
  const sidebar = adminPage.getByRole('navigation', { name: 'Admin', exact: true })
  check(
    'on a computer they are in the sidebar instead',
    (await texts(sidebar.getByRole('link'))) === ADMIN_PAGES && !(await onAccount.isVisible()),
    await texts(sidebar.getByRole('link')),
  )
  check(
    'the sidebar has the pages of a player too, and the account under their name',
    (await texts(main(adminPage).getByRole('link'))) === 'Board,Dinner,Achievements,Gacha' &&
      (await texts(adminPage.getByRole('navigation', { name: 'Account' }).getByRole('link'))) ===
        admin.username,
    await texts(main(adminPage).getByRole('link')),
  )
  // The one in the sidebar; the Account page that is open has its own.
  const feedback = adminPage.getByRole('link', { name: 'Give feedback' }).first()
  check(
    'and the link for feedback',
    (await feedback.isVisible()) && (await leadsToFeedback(feedback)),
    await feedback.getAttribute('href'),
  )
  await adminPage.screenshot({ path: join(OUT, 'desktop-account.png') })
  for (const name of ADMIN_PAGES.split(',')) {
    await sidebar.getByRole('link', { name }).click()
    await adminPage.getByRole('heading', { name, level: 1 }).waitFor()
    await sidebar.locator('[aria-current=page]', { hasText: name }).waitFor()
    check(
      `the sidebar opens ${name} and marks it`,
      (await sidebar.locator('[aria-current=page]').count()) === 1,
    )
  }

  // 4. The settings: one address per tab, all of them reachable on a phone.
  await sidebar.getByRole('link', { name: 'Settings' }).click()
  const tabs = adminPage.getByRole('navigation', { name: 'Settings' })
  await tabs.waitFor()
  await adminPage.setViewportSize({ width: 360, height: 780 })
  for (const [name, path] of [
    ['Dinner', '/dinner'],
    ['Prestige', '/prestige'],
    ['Gacha', '/gacha'],
    ['QR code', '/qr-code'],
    ['Backup', '/backup'],
    ['Queue', ''],
  ]) {
    await tabs.getByRole('link', { name, exact: true }).click()
    await adminPage.waitForURL(`${BASE}/admin/settings${path}`)
    await adminPage.reload()
    const region = adminPage.getByRole('region', { name, exact: true })
    await region.getByRole('button').first().waitFor()
    const tab = await tabs
      .locator('[aria-current=page]')
      .evaluate((link) => link.getBoundingClientRect().toJSON())
    check(
      `the settings of ${name} have their own address, and their tab is in view`,
      (await texts(tabs.locator('[aria-current=page]'))) === name &&
        tab.left >= 0 &&
        tab.right <= 360 &&
        (await fits(adminPage)),
      JSON.stringify(tab),
    )
  }
  await adminPage.goto(`${BASE}/admin/settings/nothing`)
  await adminPage.waitForURL(`${BASE}/admin/settings`)
  check('an unknown tab leads to the first', true)
  await adminPage.goto(`${BASE}/nothing`)
  await adminPage.getByRole('heading', { name: 'Page not found' }).waitFor()
  check('an unknown address says so', true)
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
  await browser.close()
}

process.exit(finish('NAVIGATION E2E', OUT))
