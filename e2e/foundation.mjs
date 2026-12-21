// End-to-end test of the dashboard foundation, in a real browser against the running stack.
//
//   npm run e2e                                  (stack at http://localhost, admin credentials from ../.env)
//   BASE_URL=http://192.168.1.20 npm run e2e     (another address)
//
// Covers: login and registration, the auth gate, admin-only screens, logout, staying logged in when the
// 15-minute access cookie is gone (refresh), and the branding: name, colour, contrast of text on the colour,
// live preview, logo upload and refusal, favicon and title, persistence, and the login screen. It changes the
// installation's branding and restores the defaults at the end, even when a check fails. Screenshots and a
// JSON report go to e2e/out/.

import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const OUT = join(here, 'out')
const BASE = process.env.BASE_URL ?? 'http://localhost'
const RUN = Date.now().toString(36).slice(-5)
const DEFAULTS = { name: 'Arcade Scheduling System', primaryColor: '#2563eb' }
// A real 2x2 orange PNG, so the browser can actually draw it.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP4n2b5n4EBA4HQBgB3hwPk7ywvHQAAAABJRU5ErkJggg==',
  'base64',
)

const results = []
function check(description, condition, detail = '') {
  results.push({ description, passed: Boolean(condition), detail: condition ? '' : String(detail) })
  console.log(`  [${condition ? 'PASS' : 'FAIL'}] ${description}${condition ? '' : `  -> ${detail}`}`)
}

function adminCredentials() {
  const env = Object.fromEntries(
    readFileSync(join(here, '..', '..', '.env'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  )
  return { username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD }
}

async function logIn(page, username, password) {
  await page.goto(`${BASE}/login`)
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.getByRole('heading', { name: /Welcome/ }).waitFor()
}

const css = (locator, property) =>
  locator.evaluate((element, name) => getComputedStyle(element)[name], property)

mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext()
const adminApi = adminContext.request

try {
  console.log(`Dashboard E2E run ${RUN} against ${BASE}`)
  const page = await (await browser.newContext()).newPage()

  // 1. The gate and the default branding.
  await page.goto(`${BASE}/`)
  await page.waitForURL('**/login')
  check('an anonymous visitor is sent to the login screen', page.url().endsWith('/login'), page.url())
  check(
    'the login screen shows the default arcade name',
    await page.getByText(DEFAULTS.name).isVisible(),
    await page.content(),
  )
  check('the tab title is the arcade name', (await page.title()) === DEFAULTS.name, await page.title())

  // 2. Registration logs the player in.
  const username = `e2e${RUN}`
  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password (at least 8 characters)').fill('player-password')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('heading', { name: `Welcome, ${username}` }).waitFor()
  check('registering logs the player in and shows the home screen', true)
  check(
    'a player has no Branding link',
    !(await page.getByRole('link', { name: 'Branding' }).isVisible()),
    'Branding link visible',
  )
  await page.goto(`${BASE}/admin/branding`)
  await page.getByRole('heading', { name: /Welcome/ }).waitFor()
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
  await page.getByRole('heading', { name: `Welcome, ${username}` }).waitFor({ timeout: 10_000 })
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
    (await css(header, 'backgroundColor')) === 'rgb(37, 99, 235)',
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
} finally {
  // Restore the defaults, whatever happened.
  await adminApi.delete(`${BASE}/api/admin/branding/logo`)
  await adminApi.put(`${BASE}/api/admin/branding`, { data: DEFAULTS })
  await browser.close()
}

const failed = results.filter((result) => !result.passed)
writeFileSync(join(OUT, 'report.json'), JSON.stringify({ run: RUN, base: BASE, results }, null, 2))
console.log(`\n== ${results.length - failed.length}/${results.length} checks passed`)
console.log('DASHBOARD E2E:', failed.length === 0 ? 'PASSED' : 'FAILED')
process.exit(failed.length === 0 ? 0 : 1)
