// End-to-end test of the dashboard foundation, in a real browser against the running stack.
//
//   npm run e2e:foundation                       (stack at http://localhost, admin credentials from ../.env)
//
// Covers: login and registration, the auth gate, admin-only screens, logout from the account menu, staying
// logged in when the 15-minute access cookie is gone (refresh), each player's theme (light, dark, same as the
// device, remembered on the device), and the branding: name, primary and secondary colours, text contrast on
// them, the live previews, logo upload and refusal, favicon and title, persistence, the login screen; and the
// admin's queue settings (shown, refused when invalid, saved, sent to players with the board). It changes the
// installation's branding and queue settings and puts back what it found (logo included) at the end, even when a
// check fails. Screenshots and a JSON report go to e2e/out/foundation/.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('foundation')
// A real 2x2 orange PNG, so the browser can actually draw it.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP4n2b5n4EBA4HQBgB3hwPk7ywvHQAAAABJRU5ErkJggg==',
  'base64',
)

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
const adminApi = adminContext.request

// The installation's branding as found: what the first checks expect, and what is put back at the end.
const original = await (await adminApi.get(`${BASE}/api/branding`)).json()
const originalLogo = original.logoUrl ? await (await adminApi.get(`${BASE}${original.logoUrl}`)).body() : null
// The queue settings as found: admin only, so read once the admin is logged in (step 9), put back at the end.
let originalSettings = null

const cssVar = (page, name) =>
  page.evaluate(
    (variable) => getComputedStyle(document.documentElement).getPropertyValue(variable).trim(),
    name,
  )
const background = (locator) => locator.evaluate((element) => getComputedStyle(element).backgroundColor)
const rgb = (hex) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`

async function waitForVar(page, name, expected) {
  await page.waitForFunction(
    ([variable, value]) =>
      getComputedStyle(document.documentElement).getPropertyValue(variable).trim().toLowerCase() === value,
    [name, expected.toLowerCase()],
    { timeout: 5000 },
  )
}

try {
  console.log(`Dashboard foundation E2E run ${RUN} against ${BASE}`)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' })
  const page = await context.newPage()

  // 1. The gate and the current branding.
  await page.goto(`${BASE}/`)
  await page.waitForURL('**/login')
  check('an anonymous visitor is sent to the login screen', page.url().endsWith('/login'), page.url())
  check(
    'the login screen shows the arcade name',
    await page.getByText(original.name).first().isVisible(),
    original.name,
  )
  check('the tab title is the arcade name', (await page.title()) === original.name, await page.title())

  // 2. Registration logs the player in and opens the board.
  const username = `e2e${RUN}`
  await page.getByRole('link', { name: 'Create an account' }).click()
  // Route changes render as a transition: wait for the registration form itself before typing.
  await page.getByRole('heading', { name: 'Create an account' }).waitFor()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill('player-password')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check('registering logs the player in and shows the board', true)
  await page.getByRole('button', { name: 'Account' }).click()
  const accountMenu = await page.getByRole('menu', { name: 'Account' }).innerText()
  check(
    'the account menu names the player and offers no admin screen',
    accountMenu.includes(username) && !accountMenu.includes('Branding'),
    accountMenu,
  )
  await page.keyboard.press('Escape')
  await page.goto(`${BASE}/admin/branding`)
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check('a player opening the admin screen is sent to the board', !page.url().includes('/admin'), page.url())
  const board = await page.request.get(`${BASE}/api/board`)
  check('the board is reachable through the dashboard', board.status() === 200, board.status())

  // 3. Each player's theme, remembered on their device.
  check(
    'by default the theme follows the device (light here)',
    (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light',
    await page.evaluate(() => document.documentElement.dataset.theme),
  )
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  check(
    'choosing Dark switches the page to the dark theme',
    (await page.evaluate(() => document.documentElement.dataset.theme)) === 'dark' &&
      (await background(page.locator('body'))) === 'rgb(15, 15, 19)',
    await background(page.locator('body')),
  )
  await page.reload()
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check(
    'the choice is remembered on the device after a reload',
    (
      await page.evaluate(() => [document.documentElement.dataset.theme, localStorage.getItem('ass.theme')])
    ).join() === 'dark,dark',
    await page.evaluate(() => localStorage.getItem('ass.theme')),
  )
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'Same as my device' }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light', null, {
    timeout: 3000,
  })
  check('"Same as my device" follows the device when it changes', true)
  await page.screenshot({ path: join(OUT, 'board-phone.png') })

  // 4. Staying logged in after the 15-minute access cookie is gone: the client refreshes it once and retries.
  const cookies = await context.cookies()
  await context.clearCookies()
  await context.addCookies(cookies.filter((cookie) => cookie.name !== 'access_token'))
  await page.goto(`${BASE}/`)
  await page.getByRole('region', { name: 'Your status' }).waitFor({ timeout: 10_000 })
  check(
    'without the access cookie, the app refreshes the login and stays logged in',
    (await context.cookies()).some((cookie) => cookie.name === 'access_token'),
    'no new access cookie',
  )

  // 5. Logout from the account menu.
  await page.getByRole('button', { name: 'Account' }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await page.waitForURL('**/login')
  await page.goto(`${BASE}/`)
  await page.waitForURL('**/login')
  check('after logging out, the board is closed again', page.url().endsWith('/login'), page.url())

  // 6. The admin changes the branding.
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  await adminPage.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Branding' }).click()
  await adminPage.getByRole('heading', { name: 'Branding' }).waitFor()

  // The previews follow the unsaved colours; the rest of the app does not change until saving.
  const primaryField = adminPage.getByLabel('Primary colour as #rrggbb')
  const secondaryField = adminPage.getByLabel('Secondary colour as #rrggbb')
  await primaryField.fill('#fde047')
  const lightPreview = adminPage.getByTestId('branding-preview-light')
  const darkPreview = adminPage.getByTestId('branding-preview-dark')
  check(
    'both previews show an unsaved primary colour',
    (await background(lightPreview.getByText('Join the queue'))) === 'rgb(253, 224, 71)' &&
      (await background(darkPreview.getByText('Join the queue'))) === 'rgb(253, 224, 71)',
    await background(lightPreview.getByText('Join the queue')),
  )
  check(
    'the dark preview is dark, the light one light',
    (await background(darkPreview)) === 'rgb(15, 15, 19)' &&
      (await background(lightPreview)) === 'rgb(247, 247, 248)',
    `${await background(darkPreview)} / ${await background(lightPreview)}`,
  )
  check(
    'the app keeps the saved colour until saving',
    (await cssVar(adminPage, '--brand-primary')).toLowerCase() === original.primaryColor.toLowerCase(),
    await cssVar(adminPage, '--brand-primary'),
  )

  const name = 'XIAA-play'
  await adminPage.getByLabel('Arcade name').fill(name)
  await primaryField.fill('#f97316')
  await secondaryField.fill('#0ea5e9')
  await adminPage.getByLabel('Currency name').fill('burgers')
  await adminPage.getByRole('button', { name: 'Save', exact: true }).click()
  await adminPage.getByText('Saved. Everyone sees it on their next refresh.').waitFor()
  await waitForVar(adminPage, '--brand-primary', '#f97316')
  await adminPage.waitForFunction((expected) => document.title === expected, name)
  check('saving applies the primary colour everywhere', true)
  const currency = (await (await adminApi.get(`${BASE}/api/branding`)).json()).currencyName
  check('saving stores the name of the currency', currency === 'burgers', currency)
  check(
    'saving applies the secondary colour everywhere',
    (await cssVar(adminPage, '--brand-secondary')).toLowerCase() === '#0ea5e9',
    await cssVar(adminPage, '--brand-secondary'),
  )
  const mark = adminPage.locator('header a[aria-label="Board"] span[aria-hidden="true"]')
  check(
    'the header mark uses the primary colour',
    (await background(mark)) === rgb('#f97316'),
    await background(mark),
  )
  check(
    'text on orange is dark, for contrast',
    (await cssVar(adminPage, '--brand-on-primary')) === '#17171c',
    await cssVar(adminPage, '--brand-on-primary'),
  )
  check(
    'the header and the tab title show the new name',
    (await adminPage.locator('header').innerText()).includes(name) && (await adminPage.title()) === name,
    await adminPage.locator('header').innerText(),
  )
  await primaryField.fill('#1e1b4b')
  await adminPage.getByRole('button', { name: 'Save', exact: true }).click()
  await waitForVar(adminPage, '--brand-primary', '#1e1b4b')
  check(
    'text on a dark colour is white',
    (await cssVar(adminPage, '--brand-on-primary')) === '#ffffff',
    await cssVar(adminPage, '--brand-on-primary'),
  )
  await primaryField.fill('#f97316')
  await adminPage.getByRole('button', { name: 'Save', exact: true }).click()
  await waitForVar(adminPage, '--brand-primary', '#f97316')

  // Logo: refused when not an image, shown and used as the tab icon when it is.
  await adminPage.getByLabel('Upload logo').setInputFiles({
    name: 'logo.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  })
  await adminPage.getByRole('alert').waitFor()
  check(
    'an SVG logo is refused with a clear message',
    (await adminPage.getByRole('alert').innerText()).includes('Only PNG, JPEG and WebP images are accepted'),
    await adminPage.getByRole('alert').innerText(),
  )
  await adminPage
    .getByLabel('Upload logo')
    .setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: PNG })
  const headerLogo = adminPage.locator('header img')
  await headerLogo.waitFor()
  await adminPage.waitForFunction(() => document.querySelector('header img')?.complete)
  const logoSrc = await headerLogo.getAttribute('src')
  check(
    'the uploaded logo replaces the mark in the header',
    /^\/api\/images\/\d+$/.test(logoSrc ?? '') &&
      (await headerLogo.evaluate((img) => img.naturalWidth)) === 2,
    logoSrc,
  )
  check(
    'the logo becomes the tab icon',
    (await adminPage.locator('link[rel="icon"]').getAttribute('href')) === logoSrc,
    await adminPage.locator('link[rel="icon"]').getAttribute('href'),
  )
  await adminPage.screenshot({ path: join(OUT, 'branding.png'), fullPage: true })

  // Persistence: remembered on the device, and the backend agrees after a reload.
  await adminPage.reload()
  await adminPage.getByRole('heading', { name: 'Branding' }).waitFor()
  const remembered = await adminPage.evaluate(() =>
    JSON.parse(localStorage.getItem('ass.branding') ?? 'null'),
  )
  check(
    'the branding is remembered on the device',
    remembered?.name === name &&
      remembered?.primaryColor === '#f97316' &&
      remembered?.secondaryColor === '#0ea5e9',
    JSON.stringify(remembered),
  )

  // 7. Everyone sees it: a new visitor's login screen, on a phone, in the dark theme.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  const phonePage = await phone.newPage()
  await phonePage.goto(`${BASE}/login`)
  await phonePage.getByText(name).waitFor()
  check(
    'a new visitor sees the new name and logo on the login screen',
    (await phonePage.locator('img').first().getAttribute('src')) === logoSrc,
    await phonePage.locator('img').first().getAttribute('src'),
  )
  await waitForVar(phonePage, '--brand-primary', '#f97316')
  const loginButton = phonePage.getByRole('button', { name: 'Log in' })
  // A first visit starts with the defaults and fades to the arcade's colour when the branding arrives.
  const settled = await loginButton.evaluate(
    (button) =>
      new Promise((resolve) => {
        const deadline = Date.now() + 3000
        const poll = () => {
          const colour = getComputedStyle(button).backgroundColor
          if (colour === 'rgb(249, 115, 22)' || Date.now() > deadline) resolve(colour)
          else requestAnimationFrame(poll)
        }
        poll()
      }),
  )
  check('the login button uses the new primary colour', settled === 'rgb(249, 115, 22)', settled)
  check(
    'the new visitor gets the dark theme of their device',
    (await phonePage.evaluate(() => document.documentElement.dataset.theme)) === 'dark',
    await phonePage.evaluate(() => document.documentElement.dataset.theme),
  )
  await phonePage.screenshot({ path: join(OUT, 'login-phone-dark.png'), fullPage: true })
  await phone.close()

  // 8. Removing the logo.
  await adminPage.getByRole('button', { name: 'Remove' }).click()
  await adminPage.getByText('Saved. Everyone sees it on their next refresh.').waitFor()
  await adminPage.waitForFunction(() => !document.querySelector('header img'))
  check(
    'removing the logo brings the mark back in the header',
    (await adminPage.locator('header img').count()) === 0,
    'logo shown',
  )
  check(
    'the old logo URL is gone',
    (await adminApi.get(`${BASE}${logoSrc}`)).status() === 404,
    'still served',
  )

  // 9. The admin's queue settings.
  const settingsApi = `${BASE}/api/admin/settings/queue`
  originalSettings = await (await adminApi.get(settingsApi)).json()
  await adminPage.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click()
  await adminPage.getByRole('heading', { name: 'Settings' }).waitFor()
  const turnField = adminPage.getByLabel('Time to accept a turn')
  const crossField = adminPage.getByLabel('Time to accept while playing elsewhere')
  const cooldownField = adminPage.getByLabel('Courtesy cooldown')
  const catchUpField = adminPage.getByLabel('Maximum catch-up')
  const saveSettings = adminPage.getByRole('button', { name: 'Save queue settings' })
  await turnField.waitFor()
  check(
    'the settings page shows the saved queue settings',
    (await turnField.inputValue()) === String(originalSettings.turnOfferSeconds) &&
      (await crossField.inputValue()) === String(originalSettings.crossActivityTurnOfferSeconds) &&
      (await cooldownField.inputValue()) === String(originalSettings.courtesyCooldownSeconds) &&
      (await catchUpField.inputValue()) === String(originalSettings.maxCatchUpCycles),
    JSON.stringify(originalSettings),
  )
  await adminPage.screenshot({ path: join(OUT, 'settings-desktop.png'), fullPage: true })

  await cooldownField.fill('')
  check('an empty field cannot be saved', await saveSettings.isDisabled(), 'save enabled')

  // Refused by the backend, which words the reason; nothing is stored.
  await turnField.fill('40')
  await crossField.fill('50')
  await cooldownField.fill('0')
  await catchUpField.fill('2')
  await saveSettings.click()
  const refusal = adminPage.getByRole('alert')
  await refusal.waitFor()
  check(
    'an invalid combination is refused with the reason',
    (await refusal.textContent()).includes('cannot be longer than the time to accept a turn'),
    await refusal.textContent(),
  )
  check(
    'a refused change stores nothing',
    (await (await adminApi.get(settingsApi)).json()).turnOfferSeconds === originalSettings.turnOfferSeconds,
    'stored anyway',
  )

  await crossField.fill('20')
  await saveSettings.click()
  await adminPage.getByText('Saved. Players see the new values within a few seconds.').waitFor()
  const stored = await (await adminApi.get(settingsApi)).json()
  check(
    'saving stores the queue settings',
    stored.turnOfferSeconds === 40 &&
      stored.crossActivityTurnOfferSeconds === 20 &&
      stored.courtesyCooldownSeconds === 0 &&
      stored.maxCatchUpCycles === 2,
    JSON.stringify(stored),
  )
  const boardSettings = (await (await adminApi.get(`${BASE}/api/board`)).json()).queueSettings
  check(
    'players get the new settings with the board',
    JSON.stringify(boardSettings) === JSON.stringify(stored),
    JSON.stringify(boardSettings),
  )
  await adminPage.reload()
  await turnField.waitFor()
  check(
    'after a reload the page shows the saved values',
    (await turnField.inputValue()) === '40',
    await turnField.inputValue(),
  )
  await adminPage.emulateMedia({ colorScheme: 'dark' })
  await adminPage.screenshot({ path: join(OUT, 'settings-desktop-dark.png'), fullPage: true })
  await adminPage.emulateMedia({ colorScheme: 'light' })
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
  // Put the branding back as it was found, whatever happened. Logged in here: harmless if already logged in.
  await adminApi.post(`${BASE}/api/authentication/login`, { data: admin })
  const restored = await adminApi.put(`${BASE}/api/admin/branding`, {
    data: {
      name: original.name,
      primaryColor: original.primaryColor,
      secondaryColor: original.secondaryColor,
      currencyName: original.currencyName,
    },
  })
  if (!restored.ok()) console.log(`  WARNING: the branding could not be put back (HTTP ${restored.status()})`)
  if (originalLogo) {
    await adminApi.put(`${BASE}/api/admin/branding/logo`, {
      multipart: { file: { name: 'logo', mimeType: 'application/octet-stream', buffer: originalLogo } },
    })
  } else {
    await adminApi.delete(`${BASE}/api/admin/branding/logo`)
  }
  if (originalSettings) {
    const settingsRestored = await adminApi.put(`${BASE}/api/admin/settings/queue`, {
      data: originalSettings,
    })
    if (!settingsRestored.ok()) {
      console.log(`  WARNING: the queue settings could not be put back (HTTP ${settingsRestored.status()})`)
    }
  }
  await browser.close()
}

process.exit(finish('DASHBOARD FOUNDATION E2E', OUT))
