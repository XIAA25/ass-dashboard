// End-to-end test of pulling and the player's collection, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:pulls
//
// One rarity gets every pull while this runs, so nothing is left to chance; the rarities and settings are put back. Not
// for an installation in use: everybody's pulls would change meanwhile.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, openSettings, outDir, RUN } from './lib.mjs'

const OUT = outDir('pulls')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const api = adminContext.request
const playerContext = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const phoneContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
  reducedMotion: 'reduce',
})
const player = { username: `g${RUN}`, password: 'player-password' }
const alpha = `Alpha ${RUN}`
const omega = `Omega ${RUN}`
const hidden = `Hidden ${RUN}`

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
const rarities = async () => (await ok(await api.get(`${BASE}/api/admin/gacha/rarities`))).json()
const saveRarities = (list) =>
  api.put(`${BASE}/api/admin/gacha/rarities`, { data: { rarities: list } }).then(ok)
const onlyPull = (id) =>
  saveRarities(
    original.map((rarity) => ({
      ...rarity,
      pullChance: rarity.id === id ? 10_000 : 0,
      maxCreationChance: 0,
    })),
  )
const gacha = async () => (await ok(await playerContext.request.get(`${BASE}/api/gacha`))).json()
let original
let originalSettings
const itemIds = []

try {
  console.log(`Pulls E2E run ${RUN} against ${BASE}`)
  const adminPage = await adminContext.newPage()
  await adminPage.setContent('<body style="margin:0;background:linear-gradient(135deg,teal,gold)">')
  const picture = await adminPage.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } })
  await logIn(adminPage, admin.username, admin.password)
  original = await rarities()
  originalSettings = await (await ok(await api.get(`${BASE}/api/admin/settings/gacha`))).json()
  const [first, second] = original
  const rarest = original.at(-1)
  async function addItem(name, rarityId, description) {
    const response = await ok(
      await api.post(`${BASE}/api/admin/gacha/items`, {
        multipart: {
          name,
          description,
          rarityId: String(rarityId),
          image: { name: 'item.png', mimeType: 'image/png', buffer: picture },
        },
      }),
    )
    itemIds.push((await response.json()).id)
  }
  await addItem(alpha, first.id, 'The first of them.')
  await addItem(hidden, second.id, 'Nobody found it.')
  await onlyPull(first.id)
  const { id: playerId } = await (
    await ok(
      await playerContext.request.post(`${BASE}/api/authentication/register`, {
        data: { ...player, metaGameOptIn: true },
      }),
    )
  ).json()
  const giveCoins = (amount) =>
    api.post(`${BASE}/api/admin/users/${playerId}/coins`, { data: { amount } }).then(ok)

  // 1. Without coins.
  const page = await playerContext.newPage()
  await page.goto(`${BASE}/`)
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Gacha' }).click()
  const once = page.getByRole('button', { name: /^Pull for 100 / })
  await once.waitFor()
  check(
    'without coins nothing can be pulled, and the page says why',
    (await once.isDisabled()) && (await page.locator('main').innerText()).includes('can’t afford a pull yet'),
  )

  // 2. One pull, with its build-up.
  await giveCoins(1000)
  await page.reload()
  const number = page.getByLabel('Number of pulls')
  await number.waitFor()
  check('it proposes as many as they can afford, ten at most', (await number.inputValue()) === '10')
  await number.fill('1')
  await once.click()
  const reveal = page.getByRole('dialog', { name: 'Your pulls' })
  await reveal.getByRole('img', { name: 'Pulling…' }).waitFor()
  check('a pull starts with the build-up', true)
  await reveal.getByRole('status').waitFor()
  check(
    'then it shows the new item',
    (await reveal.innerText()).includes(alpha) && (await reveal.innerText()).includes('New!'),
    await reveal.innerText(),
  )
  await page.waitForTimeout(1000)
  await page.screenshot({ path: join(OUT, 'result-light.png') })
  await reveal.getByRole('button', { name: 'Done' }).click()
  await page.getByText(/^900 /).waitFor()
  check('and the balance went down', (await gacha()).balance === 900)

  // 3. Several, one by one, then skipping: the recap holds all of them.
  await addItem(omega, first.id, 'The last of them.')
  await number.fill('50')
  await page.getByText(/You can afford 9 pulls\./).waitFor()
  check(
    'more than one can afford is refused before asking',
    await page.getByRole('button', { name: /^Pull for 5.?000 / }).isDisabled(),
  )
  await number.fill('3')
  await page.screenshot({ path: join(OUT, 'pull-light.png') })
  const before = (await gacha()).balance
  await page.getByRole('button', { name: /^Pull for 300 / }).click()
  await reveal.getByText('1 of 3', { exact: true }).waitFor()
  await reveal.getByRole('button', { name: 'Show it' }).click()
  await reveal.getByRole('status').waitFor()
  await reveal.getByRole('button', { name: 'Next' }).click()
  await reveal.getByText('2 of 3', { exact: true }).waitFor()
  await reveal.getByRole('button', { name: 'Skip all' }).click()
  const recap = page.getByRole('dialog', { name: /^You pulled \d/ })
  await recap.waitFor()
  const counts = await recap.getByRole('list', { name: 'Per rarity' }).innerText()
  const total = [...counts.matchAll(/(\d+) (?:new|duplicates?)/g)].reduce((sum, [, n]) => sum + Number(n), 0)
  check(
    'skipping halfway shows a recap of all three',
    counts.includes(first.name) && total === 3 && (await recap.innerText()).includes('You pulled 3'),
    counts,
  )
  await page.screenshot({ path: join(OUT, 'recap-light.png') })
  await page.keyboard.press('Escape')
  await recap.waitFor({ state: 'hidden' })
  check('three pulls were paid', (await gacha()).balance < before)

  // 4. They also move on by themselves, up to the recap.
  await number.fill('2')
  await page.getByRole('button', { name: /^Pull for 200 / }).click()
  await reveal.getByRole('button', { name: 'See the recap' }).waitFor({ timeout: 15_000 })
  check('they play one after the other without a tap', true)
  await reveal.getByRole('button', { name: 'See the recap' }).click()
  await recap.getByRole('button', { name: 'Close' }).click()

  // 5. The rarest plays the whole build-up. The answer is made up: a real one takes a thousand pulls.
  await saveRarities(original)
  await page.route('**/api/gacha/pulls', async (route) => {
    const state = await gacha()
    await route.fulfill({
      json: { pulls: [{ kind: 'CREATION', rarityId: rarest.id, item: null, coins: 0 }], gacha: state },
    })
  })
  await number.fill('1')
  const started = Date.now()
  await once.click()
  for (const stage of [1, 2, 3, 4, 5]) {
    await page.locator(`.pull-capsule[data-stage="${stage}"]`).waitFor()
    await page.waitForTimeout(450)
    await page.screenshot({ path: join(OUT, `stage-${stage}.png`) })
  }
  /** Where the image is, or will be: the square the capsule falls into. */
  const square = () =>
    page.locator('.pull-capsule').evaluate((canvas) => canvas.parentElement.getBoundingClientRect().toJSON())
  const closed = await square()
  await reveal.getByRole('status').waitFor()
  check(
    'the rarest plays all five stages',
    Date.now() - started > 5000 && (await reveal.innerText()).includes(rarest.name),
    `${Date.now() - started} ms`,
  )
  await page.screenshot({ path: join(OUT, 'opening.png') })
  const opened = await square()
  check(
    'the capsule opens where the image appears',
    Math.abs(closed.y - opened.y) < 1 && Math.abs(closed.width - opened.width) < 1,
    `${closed.y} then ${opened.y}`,
  )
  await page.waitForTimeout(1000)
  await page.screenshot({ path: join(OUT, 'result-rarest.png') })
  await reveal.getByRole('button', { name: 'Done' }).click()
  await page.unroute('**/api/gacha/pulls')

  // 6. The collection. Both items for sure: enough pulls of a rarity with only these two.
  await onlyPull(first.id)
  await giveCoins(5000)
  await page.reload()
  await page.getByRole('button', { name: /^or use everything, / }).click()
  await reveal.getByRole('button', { name: 'Skip all' }).click()
  await recap.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('link', { name: 'My items' }).click()
  const group = page.getByRole('region', { name: first.name, exact: true })
  await group.getByRole('button', { name: alpha }).waitFor()
  const collection = await page.locator('main').innerText()
  const state = await gacha()
  check(
    'the collection counts per rarity, and names nothing the player misses',
    (await group.innerText()).includes(`2 of ${state.rarities[0].items}`) && !collection.includes(hidden),
    collection,
  )
  /** A small menu on a computer (on a phone it is a popup). */
  const sortBy = async (option) => {
    await page.getByRole('button', { name: /^Sort by/ }).click()
    await page.getByRole('menuitemradio', { name: option, exact: true }).click()
  }
  const names = async () =>
    (await page.getByRole('list', { name: 'Items' }).getByRole('button').allInnerTexts()).join()
  await sortBy('Name, A to Z')
  const byName = await names()
  await sortBy('Name, Z to A')
  check(
    'it sorts by name, both ways',
    byName === `${alpha},${omega}` && (await names()) === `${omega},${alpha}`,
    byName,
  )
  await sortBy('Oldest first')
  check('and by when they were found', (await names()) === `${alpha},${omega}`, await names())
  await page.screenshot({ path: join(OUT, 'items-light.png') })
  await page.getByLabel('Search your items').fill('THE LAST')
  check('searching looks in the description too', (await names()) === omega, await names())
  await page.getByLabel('Search your items').fill('nothing like this')
  await page.getByText('None of your items match.').waitFor()
  await page.getByLabel('Search your items').fill('')
  await page.getByRole('button', { name: alpha }).click()
  const item = page.getByRole('dialog', { name: alpha })
  check('an item opens with its description', (await item.innerText()).includes('The first of them.'))
  await page.waitForFunction(() => document.querySelector('dialog img')?.naturalWidth === 200)
  check('and its image', true)
  await page.screenshot({ path: join(OUT, 'item-light.png') })

  // 7. Creations wait, and too many of them stop the pulls. On a phone in the dark, without motion.
  await onlyPull(rarest.id)
  await giveCoins(2000)
  await ok(await phoneContext.request.post(`${BASE}/api/authentication/login`, { data: player }))
  const phone = await phoneContext.newPage()
  await phone.goto(`${BASE}/gacha`)
  await phone.getByLabel('Number of pulls').fill('10')
  await phone.getByRole('button', { name: /^Pull for 1.?000 / }).click()
  const phoneReveal = phone.getByRole('dialog', { name: 'Your pulls' })
  await phoneReveal.getByRole('status').waitFor()
  check(
    'without motion the result is there at once',
    (await phone.locator('.pull-capsule').count()) === 0 &&
      (await phoneReveal.innerText()).includes('A creation'),
  )
  await phone.screenshot({ path: join(OUT, 'phone-result-dark.png') })
  await phoneReveal.getByRole('button', { name: 'Skip all' }).click()
  await phone.getByRole('dialog', { name: 'You pulled 10' }).getByText('10 creations').first().waitFor()
  await phone.screenshot({ path: join(OUT, 'phone-recap-dark.png') })
  await phone.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await phone.getByText(/You have 10 creations waiting/).waitFor()
  check(
    'with ten creations waiting the player cannot pull',
    await phone.getByRole('button', { name: /^Pull for / }).isDisabled(),
  )
  check(
    'the page fits a phone',
    await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  )
  await phone.screenshot({ path: join(OUT, 'phone-full-dark.png'), fullPage: true })
  await phone.goto(`${BASE}/gacha?tab=items`)
  await phone.getByRole('button', { name: alpha }).waitFor()
  await phone.screenshot({ path: join(OUT, 'phone-items-dark.png') })

  // 8. The admin: what removing a rarity would lose, and the settings.
  await adminPage.goto(`${BASE}/admin/items/rarities`)
  await adminPage.getByRole('list', { name: 'Rarities' }).getByText(rarest.name).click()
  const sheet = adminPage.getByRole('dialog', { name: 'Edit the rarity' })
  check(
    'the rarity says how many creations removing it loses',
    /Players have \d+ creations of it waiting\. Removing it loses them/.test(await sheet.innerText()),
    await sheet.innerText(),
  )
  await adminPage.screenshot({ path: join(OUT, 'rarity-waiting-light.png') })
  await sheet.getByRole('button', { name: 'Done' }).click()
  await openSettings(adminPage, 'Gacha')
  const average = adminPage.getByText('A player who has every item gets back')
  const base = (await (await ok(await api.get(`${BASE}/api/admin/settings/gacha`))).json())
    .averageDuplicateReturn
  await adminPage.getByLabel('Bonus per prestige').fill('1')
  await adminPage.getByLabel('Prestiges that count').fill('200')
  // Between what a pull returns without a bonus, and three times that.
  await adminPage.getByLabel('Price of a pull').fill(String(Math.ceil(base * 2)))
  check(
    'the warning counts the highest prestige bonus',
    /With that bonus, pulling costs them nothing/.test(await average.innerText()),
    await average.innerText(),
  )
  await adminPage.getByLabel('Prestiges that count').fill('0')
  check(
    'and is gone without that bonus',
    !/costs them nothing|highest/.test(await average.innerText()),
    await average.innerText(),
  )
  await adminPage.getByLabel('Prestiges that count').fill('200')
  await adminPage.getByLabel('Price of a pull').fill('1')
  await adminPage.getByLabel('Limit on waiting creations').fill('11')
  const card = adminPage.getByText('A player who has every item gets back')
  check(
    'a price below what duplicates pay is warned about',
    /costs them nothing/.test(await card.innerText()),
  )
  const nsfw = adminPage.getByRole('switch', { name: 'Allow NSFW pictures' })
  const nsfwBefore = (await nsfw.getAttribute('aria-checked')) === 'true'
  if (!nsfwBefore) await nsfw.click()
  check(
    'allowing NSFW pictures says that everyone can pull these items',
    await adminPage.getByText(/can include nudity .* Everyone can pull these items\./).isVisible(),
  )
  await card.scrollIntoViewIfNeeded()
  await adminPage.screenshot({ path: join(OUT, 'settings-light.png') })
  await adminPage.getByRole('button', { name: 'Save' }).click()
  await adminPage.getByText('Saved.', { exact: true }).waitFor()
  await adminPage.reload()
  await nsfw.waitFor()
  const nsfwStored = await nsfw.getAttribute('aria-checked')
  await nsfw.click()
  await adminPage.getByRole('button', { name: 'Save' }).click()
  await adminPage.getByText('Saved.', { exact: true }).waitFor()
  const { nsfwPicturesAllowed } = await (await ok(await api.get(`${BASE}/api/admin/settings/gacha`))).json()
  check(
    'whether NSFW pictures are allowed is saved, on and off',
    nsfwStored === 'true' && nsfwPicturesAllowed === false,
    `${nsfwStored} ${nsfwPicturesAllowed}`,
  )
  await phone.goto(`${BASE}/gacha`)
  await phone.getByLabel('Number of pulls').fill('1')
  const cheap = phone.getByRole('button', { name: /^Pull for 1 / })
  await cheap.waitFor()
  check('the new price and limit count at once', await cheap.isEnabled())
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const open of browser.contexts()) {
    for (const page of open.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  for (const id of itemIds) await api.delete(`${BASE}/api/admin/gacha/items/${id}`)
  if (original) await saveRarities(original)
  if (originalSettings) await api.put(`${BASE}/api/admin/settings/gacha`, { data: originalSettings })
  await browser.close()
}

process.exit(finish('PULLS E2E', OUT))
