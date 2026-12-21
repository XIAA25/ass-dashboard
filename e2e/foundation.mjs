// End-to-end test of the dashboard foundation, in a real browser against the running stack.
//
//   npm run e2e                                  (stack at http://localhost, admin credentials from ../.env)
//   BASE_URL=http://192.168.1.20 npm run e2e     (another address)
//
// Covers: login and registration, the auth gate, admin-only screens, logout, staying logged in when the
// 15-minute access cookie is gone (refresh), and the branding: name, colour, contrast of text on the colour,
// live preview, logo upload and refusal, favicon and title, persistence, and the login screen. It changes the
// installation's branding and puts back the branding it found (logo included) at the end, even when a check
// fails. Screenshots and a JSON report go to e2e/out/foundation/.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, css, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('foundation')
// A real 2x2 orange PNG, so the browser can actually draw it.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP4n2b5n4EBA4HQBgB3hwPk7ywvHQAAAABJRU5ErkJggg==',
  'base64',
)

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext()
const adminApi = adminContext.request

// The installation's branding as found: what the first checks expect, and what is put back at the end, logo
// included. The test never assumes a fresh installation: it may run on a stack the admin has already branded.
const original = await (await adminApi.get(`${BASE}/api/branding`)).json()
const originalLogo = original.logoUrl ? await (await adminApi.get(`${BASE}${original.logoUrl}`)).body() : null
const rgb = (hex) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`

try {
  console.log(`Dashboard E2E run ${RUN} against ${BASE}`)
  const page = await (await browser.newContext()).newPage()

  // 1. The gate and the current branding.
  await page.goto(`${BASE}/`)
  await page.waitForURL('**/login')
  check('an anonymous visitor is sent to the login screen', page.url().endsWith('/login'), page.url())
  check(
    'the login screen shows the arcade name',
    await page.getByText(original.name).isVisible(),
    await page.content(),
  )
  check('the tab title is the arcade name', (await page.title()) === original.name, await page.title())

  // 2. Registration logs the player in.
  const username = `e2e${RUN}`
  await page.getByRole('link', { name: 'Create an account' }).click()
  // Route changes render as a transition: the login form stays on screen until the new one is ready, and its
  // "Username" field would take the typing. Wait for the registration form itself.
  await page.getByRole('heading', { name: 'Create an account' }).waitFor()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password (at least 8 characters)').fill('player-password')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check(
    'registering logs the player in and shows the board',
    (await page.locator('header').innerText()).includes(username),
    await page.locator('header').innerText(),
  )
  check(
    'a player has no Branding link',
    !(await page.getByRole('link', { name: 'Branding' }).isVisible()),
    'Branding link visible',
  )
  await page.goto(`${BASE}/admin/branding`)
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check('a player opening the admin screen is sent home', !page.url().includes('/admin'), page.url())
  const board = await page.request.get(`${BASE}/api/board`)
  check(
    'the board is reachable through the dashboard for a logged-in player',
    board.status() === 200,
    board.status(),
  )

  // 3. Staying logged in after the 15-minute access cookie is gone: the client refreshes it once and retries.
  const cookies = await page.context().cookies()
  await page.context().clearCookies()
  await page.context().addCookies(cookies.filter((cookie) => cookie.name !== 'access_token'))
  await page.goto(`${BASE}/`)
  await page.getByRole('region', { name: 'Your status' }).waitFor({ timeout: 10_000 })
  const refreshed = (await page.context().cookies()).some((cookie) => cookie.name === 'access_token')
  check(
    'without the access cookie, the app refreshes the login and stays logged in',
    refreshed,
    'no new access cookie',
  )

  // 4. Logout.
  await page.getByRole('button', { name: 'Log out' }).click()
  await page.waitForURL('**/login')
  await page.goto(`${BASE}/`)
  await page.waitForURL('**/login')
  check('after logging out, the home screen is closed again', page.url().endsWith('/login'), page.url())

  // 5. The admin changes the branding.
  const adminPage = await adminContext.newPage()
  await logIn(adminPage, admin.username, admin.password)
  await adminPage.getByRole('link', { name: 'Branding' }).click()
  await adminPage.getByRole('heading', { name: 'Branding' }).waitFor()
  await adminPage.screenshot({ path: join(OUT, 'branding-default.png'), fullPage: true })

  // The preview follows the unsaved colour; the rest of the app does not change until saving.
  const header = adminPage.locator('header')
  const colourField = adminPage.getByLabel('Main colour as #rrggbb')
  await colourField.fill('#fde047')
  const preview = adminPage.getByTestId('branding-preview')
  check(
    'the preview shows an unsaved colour',
    (await css(preview.locator('.bg-brand').first(), 'backgroundColor')) === 'rgb(253, 224, 71)',
    await css(preview.locator('.bg-brand').first(), 'backgroundColor'),
  )
  check(
    'the header keeps the saved colour until saving',
    (await css(header, 'backgroundColor')) === rgb(original.primaryColor),
    await css(header, 'backgroundColor'),
  )

  const name = 'XIAA-play'
  await adminPage.getByLabel('Arcade name (1 to 40 characters)').fill(name)
  await colourField.fill('#f97316')
  await adminPage.getByRole('button', { name: 'Save name and colour' }).click()
  await adminPage.getByText('Saved. Everyone sees it on their next refresh.').waitFor()
  await adminPage.waitForFunction((expected) => document.title === expected, name)
  check(
    'saving re-themes the header with the new colour',
    (await css(header, 'backgroundColor')) === 'rgb(249, 115, 22)',
    await css(header, 'backgroundColor'),
  )
  check(
    'text on orange is dark, for contrast',
    (await css(header, 'color')) === 'rgb(17, 24, 39)',
    await css(header, 'color'),
  )
  check(
    'the header and the tab title show the new name',
    (await header.innerText()).includes(name) && (await adminPage.title()) === name,
    await header.innerText(),
  )

  // Dark colours get white text.
  await colourField.fill('#1e1b4b')
  await adminPage.getByRole('button', { name: 'Save name and colour' }).click()
  await adminPage.waitForFunction(
    () => getComputedStyle(document.querySelector('header')).backgroundColor === 'rgb(30, 27, 75)',
  )
  check(
    'text on a dark colour is white',
    (await css(header, 'color')) === 'rgb(255, 255, 255)',
    await css(header, 'color'),
  )
  await colourField.fill('#f97316')
  await adminPage.getByRole('button', { name: 'Save name and colour' }).click()
  await adminPage.waitForFunction(
    () => getComputedStyle(document.querySelector('header')).backgroundColor === 'rgb(249, 115, 22)',
  )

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
  const headerLogo = header.locator('img')
  await headerLogo.waitFor()
  await adminPage.waitForFunction(() => document.querySelector('header img')?.complete)
  const logoSrc = await headerLogo.getAttribute('src')
  check(
    'the uploaded logo shows in the header',
    /^\/api\/images\/\d+$/.test(logoSrc ?? '') &&
      (await headerLogo.evaluate((img) => img.naturalWidth)) === 2,
    logoSrc,
  )
  check(
    'the logo becomes the tab icon',
    (await adminPage.locator('link[rel="icon"]').getAttribute('href')) === logoSrc,
    await adminPage.locator('link[rel="icon"]').getAttribute('href'),
  )
  await adminPage.screenshot({ path: join(OUT, 'branding-xiaa-play.png'), fullPage: true })

  // Persistence: a reload shows the branding at once (remembered on the device), and the backend agrees.
  await adminPage.reload()
  await adminPage.getByRole('heading', { name: 'Branding' }).waitFor()
  check(
    'after a reload the branding is still applied',
    (await css(header, 'backgroundColor')) === 'rgb(249, 115, 22)',
    await css(header, 'backgroundColor'),
  )
  const remembered = await adminPage.evaluate(() =>
    JSON.parse(localStorage.getItem('ass.branding') ?? 'null'),
  )
  check(
    'the branding is remembered on the device',
    remembered?.name === name && remembered?.primaryColor === '#f97316',
    JSON.stringify(remembered),
  )

  // 6. Everyone sees it: the login screen of a fresh visitor, on a phone-sized screen.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const phonePage = await phone.newPage()
  await phonePage.goto(`${BASE}/login`)
  await phonePage.getByText(name).waitFor()
  check('a new visitor sees the new name on the login screen', true)
  check(
    'a new visitor sees the logo on the login screen',
    (await phonePage.locator('img').first().getAttribute('src')) === logoSrc,
    await phonePage.locator('img').first().getAttribute('src'),
  )
  // A first visit has nothing remembered: the page starts with the default colour and the buttons' colour
  // transition fades to the arcade's colour when the branding arrives. Wait for the fade to end.
  const loginButton = phonePage.getByRole('button', { name: 'Log in' })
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
  check('the login button uses the new colour', settled === 'rgb(249, 115, 22)', settled)
  await phonePage.screenshot({ path: join(OUT, 'login-phone.png'), fullPage: true })
  await phone.close()

  // 7. Removing the logo.
  await adminPage.getByRole('button', { name: 'Remove logo' }).click()
  await adminPage.getByText('Saved. Everyone sees it on their next refresh.').waitFor()
  await adminPage.waitForFunction(() => !document.querySelector('header img'))
  check(
    'removing the logo takes it out of the header',
    (await header.locator('img').count()) === 0,
    'logo still shown',
  )
  check(
    'the old logo URL is gone',
    (await adminApi.get(`${BASE}${logoSrc}`)).status() === 404,
    'still served',
  )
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
  // Put the branding back as it was found, whatever happened (a re-uploaded logo gets a new URL, same bytes).
  // Logged in here rather than at the start: an admin already logged in would skip the login screen the test
  // drives. Harmless if the test already logged in through the screen.
  await adminApi.post(`${BASE}/api/authentication/login`, { data: admin })
  await adminApi.put(`${BASE}/api/admin/branding`, {
    data: { name: original.name, primaryColor: original.primaryColor },
  })
  if (originalLogo) {
    await adminApi.put(`${BASE}/api/admin/branding/logo`, {
      multipart: { file: { name: 'logo', mimeType: 'application/octet-stream', buffer: originalLogo } },
    })
  } else {
    await adminApi.delete(`${BASE}/api/admin/branding/logo`)
  }
  await browser.close()
}

process.exit(finish('DASHBOARD FOUNDATION E2E', OUT))
