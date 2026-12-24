// End-to-end test of the QR code that opens the dashboard on a phone, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:join      (a test stack)
//
// The code is read back from a screenshot, as a phone's camera would. It puts the address for phones back as it was.

import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('join')
const ADDRESS = `${BASE}/api/admin/branding/player-address`
const jsqr = createRequire(import.meta.url).resolve('jsqr')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const playerContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
})
// A page of its own, only to decode in.
const decoder = await (await browser.newContext()).newPage()
await decoder.addScriptTag({ path: jsqr })
let addressBefore

/** What a phone would read from this screenshot, or null. */
const scan = (screenshot) =>
  decoder.evaluate(async (base64) => {
    const image = new Image()
    image.src = `data:image/png;base64,${base64}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    return window.jsQR(data, image.width, image.height)?.data ?? null
  }, screenshot.toString('base64'))

async function fitsWithoutScrolling(page) {
  return page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement
    return scrollWidth <= clientWidth && scrollHeight <= clientHeight
  })
}

try {
  console.log(`Join E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  addressBefore = (await (await adminContext.request.get(`${BASE}/api/branding`)).json()).playerAddress ?? ''
  await adminContext.request.put(ADDRESS, { data: { playerAddress: '' } })
  await playerContext.request.post(`${BASE}/api/authentication/register`, {
    data: { username: `j${RUN}`, password: 'player-password', metaGameOptIn: false },
  })
  const playerPage = await playerContext.newPage()
  const openFromMenu = async (somePage) => {
    await somePage.goto(`${BASE}/`)
    await somePage.getByRole('button', { name: 'Account' }).click()
    await somePage.getByRole('menuitem', { name: 'Join by QR code' }).click()
    await somePage.getByRole('heading', { name: 'Join by QR code' }).waitFor()
  }
  const code = (somePage) => somePage.getByRole('img', { name: /^QR code for/ })

  // 1. On localhost, a code would send the phone to itself.
  if (new URL(BASE).hostname === 'localhost') {
    await openFromMenu(playerPage)
    const player = await playerPage.locator('main').innerText()
    check(
      'on localhost a player sees a warning and no code',
      player.includes('only works on this device') &&
        player.includes('Ask the admin') &&
        (await code(playerPage).count()) === 0,
      player,
    )
    await openFromMenu(page)
    await page.getByRole('main').getByRole('link', { name: 'settings' }).click()
    await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor()
    check('the admin is led to the settings', page.url().endsWith('/admin/settings'), page.url())
  } else {
    await page.goto(`${BASE}/admin/settings`)
  }

  // 2. The setting.
  const field = page.getByLabel('Address for phones')
  const save = page.getByRole('button', { name: 'Save the address' })
  await field.fill('localhost')
  await save.click()
  const refusal = page.getByText('is the phone itself')
  await refusal.waitFor()
  check('localhost is refused, saying why', await refusal.isVisible(), 'no message')
  await field.fill('192.168.1.20:8081')
  await save.click()
  await page.getByText('Saved. The code has it on the next visit.').waitFor()
  check(
    'the address is completed with http://',
    (await field.inputValue()) === 'http://192.168.1.20:8081',
    await field.inputValue(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-settings.png') })

  // 3. The code itself, on a phone in the dark theme and on a large screen.
  await openFromMenu(playerPage)
  await code(playerPage).waitFor()
  const phone = await playerPage.screenshot({ path: join(OUT, 'phone-dark.png') })
  check(
    'a phone reads the address from the code',
    (await scan(phone)) === 'http://192.168.1.20:8081',
    await scan(phone),
  )
  check(
    'the address is also written under it',
    await playerPage.getByText('http://192.168.1.20:8081', { exact: true }).isVisible(),
    'not visible',
  )
  check('it fits a phone', await fitsWithoutScrolling(playerPage), 'scrolls')
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto(`${BASE}/join`)
  await code(page).waitFor()
  const television = await page.screenshot({ path: join(OUT, 'tv-light.png') })
  const width = (await code(page).boundingBox()).width
  check(
    'on a TV it is large, fits and can be read',
    width > 600 &&
      (await fitsWithoutScrolling(page)) &&
      (await scan(television)) === 'http://192.168.1.20:8081',
    `${width} px, ${await scan(television)}`,
  )
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  if (addressBefore !== undefined) {
    await adminContext.request.put(ADDRESS, { data: { playerAddress: addressBefore } })
  }
  await browser.close()
}

process.exit(finish('JOIN E2E', OUT))
