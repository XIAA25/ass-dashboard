// End-to-end test of creating items from waiting creations, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:creations
//
// The rarest rarity gets every pull while this runs, so a pull of it (empty at the start) is a creation; the rarities are
// put back. Not for an installation in use: everybody's pulls would change meanwhile.

import { chromium } from 'playwright'
import { join } from 'node:path'
import {
  adminCredentials,
  BASE,
  check,
  chosenPicture,
  dragPicture,
  fakePictureSearch,
  finish,
  logIn,
  outDir,
  RUN,
  shownPart,
  suggestedPictures,
} from './lib.mjs'

const OUT = outDir('creations')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const api = adminContext.request
const authorContext = await browser.newContext({
  viewport: { width: 1024, height: 900 },
  reducedMotion: 'reduce',
})
const finderContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
  reducedMotion: 'reduce',
})
const author = `m${RUN}`
const finder = `f${RUN}`
const existing = `Existing ${RUN}`
const mine = `Mine ${RUN}`

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
const rarities = async () => (await ok(await api.get(`${BASE}/api/admin/gacha/rarities`))).json()
const saveRarities = (list) =>
  api.put(`${BASE}/api/admin/gacha/rarities`, { data: { rarities: list } }).then(ok)
const itemsOf = async (id) => (await ok(await api.get(`${BASE}/api/admin/gacha/rarities/${id}/items`))).json()
async function register(context, username, coins) {
  const { id } = await (
    await ok(
      await context.request.post(`${BASE}/api/authentication/register`, {
        data: { username, password: 'player-password', metaGameOptIn: true },
      }),
    )
  ).json()
  await ok(await api.post(`${BASE}/api/admin/users/${id}/coins`, { data: { amount: coins } }))
}
let original
let rarest

try {
  console.log(`Creations E2E run ${RUN} against ${BASE}`)
  const adminPage = await adminContext.newPage()
  await adminPage.setContent('<body style="margin:0;background:linear-gradient(135deg,crimson,gold)">')
  const picture = await adminPage.screenshot({ clip: { x: 0, y: 0, width: 300, height: 200 } })
  await logIn(adminPage, admin.username, admin.password)
  original = await rarities()
  rarest = original.at(-1)
  if (rarest.items > 0) throw new Error(`${rarest.name} has items, so a pull of it is not always a creation`)
  await ok(
    await api.post(`${BASE}/api/admin/gacha/items`, {
      multipart: {
        name: existing,
        description: 'Was here first.',
        rarityId: String(original[0].id),
        image: { name: 'item.png', mimeType: 'image/png', buffer: picture },
      },
    }),
  )
  await saveRarities(
    original.map((rarity) => ({
      ...rarity,
      pullChance: rarity.id === rarest.id ? 10_000 : 0,
      maxCreationChance: 0,
    })),
  )
  await register(authorContext, author, 200)

  // 1. Two creations wait.
  const page = await authorContext.newPage()
  await page.goto(`${BASE}/gacha`)
  await page.getByLabel('Number of pulls').fill('2')
  await page.getByRole('button', { name: /^Pull for 200 / }).click()
  await page.getByRole('button', { name: 'Skip all' }).click()
  await page.getByRole('dialog', { name: 'You pulled 2' }).getByRole('button', { name: 'Close' }).click()
  const waiting = page.getByRole('region', { name: 'Waiting creations' })
  const create = waiting.getByRole('link', { name: 'Make your own item' })
  check(
    'the waiting creations are a sentence with their rarity',
    (await waiting.innerText()).replace(/\s+/g, ' ').startsWith(`You found 2 ${rarest.name} creations.`),
    await waiting.innerText(),
  )
  await create.click()
  const form = page.getByRole('form', { name: 'Create an item' })

  // 2. A name that exists is told while typing, without saying anything about that item.
  await form.getByLabel('Name').fill(`  ${existing.toUpperCase()} `)
  await form.getByText('An item with this name already exists.').waitFor()
  await form.getByLabel('Description').fill('Made by a player.')
  await form.locator('input[type=file]').setInputFiles({
    name: 'mine.png',
    mimeType: 'image/png',
    buffer: picture,
  })
  await chosenPicture(form).waitFor()
  const add = form.getByRole('button', { name: 'Add it to the gacha' })
  check(
    'a name in use is told while typing, and cannot be saved',
    (await add.isDisabled()) && !(await form.innerText()).includes(original[0].name),
    await form.innerText(),
  )

  // 3. Leaving keeps the creation.
  await page.getByRole('main').getByRole('link', { name: 'Gacha', exact: true }).click()
  await waiting.waitFor()
  check(
    'leaving the page keeps the creation',
    /^You found 2 /.test(await waiting.innerText()),
    await waiting.innerText(),
  )

  // 4. Creating, first with a picture from the web.
  const searched = await fakePictureSearch(page, picture)
  const suggestions = suggestedPictures(form)
  await create.click()
  await form.getByLabel('Name').fill('Potato')
  await form.getByText('Pick a picture, or choose your own.').waitFor()
  await suggestions.nth(5).waitFor()
  check('a name gets six pictures, and one that fails is replaced', (await suggestions.count()) === 6)
  await form.getByLabel('Description').fill('Made by a player.')
  check(
    'none is picked by itself, and an item needs an image',
    (await add.isDisabled()) && (await form.getByRole('button', { pressed: true }).count()) === 0,
  )
  await suggestions.nth(2).click()
  const shownPicture = chosenPicture(form)
  await shownPicture.waitFor()
  check(
    'the picked picture is shown as the item’s, and marked in the row',
    (await suggestions.nth(2).getAttribute('aria-pressed')) === 'true' && (await add.isEnabled()),
  )
  await page.screenshot({ path: join(OUT, 'form-suggestions-light.png') })
  // The picture is 300 x 200: half a square wider than it is high.
  const near = (part, ...expected) => part.every((value, index) => Math.abs(value - expected[index]) < 0.02)
  const start = await shownPart(form)
  await dragPicture(page, form, 0.1, 0.4)
  const moved = await shownPart(form)
  await dragPicture(page, form, 0.6, 0)
  await dragPicture(page, form, -0.1, 0)
  const back = await shownPart(form)
  check(
    'the picture starts in its middle, and can be dragged up to its edges',
    near(start, 0.25, 0, 1.5, 1) && near(moved, 0.15, 0, 1.5, 1) && near(back, 0.1, 0, 1.5, 1),
    JSON.stringify([start, moved, back]),
  )
  await form.getByLabel('Zoom').fill('2')
  const larger = await shownPart(form)
  await shownPicture.press('ArrowUp')
  const byKey = await shownPart(form)
  check(
    'it zooms around its middle, and the arrow keys move it',
    near(larger, 0.7, 0.5, 3, 2) && near(byKey, 0.7, 0.47, 3, 2),
    JSON.stringify([larger, byKey]),
  )
  await suggestions.nth(3).click()
  await form.locator('input[type=range][value="1"]').waitFor()
  await page.waitForFunction(
    (picture) => picture.style.left === '-25%',
    await shownPicture.locator('img').elementHandle(),
  )
  check('another picture starts in its middle again', near(await shownPart(form), 0.25, 0, 1.5, 1))
  await form.getByRole('button', { name: 'Other pictures' }).click()
  await form.getByRole('button', { name: 'Picture 1 of 1' }).waitFor()
  check('“Other pictures” shows the next ones without a new search', searched.length === 1, searched.join())
  await form.getByLabel('Name').fill(mine)
  await form.getByText('This name is free.').waitFor()
  await suggestions.nth(5).waitFor()
  check(
    'another name gets new pictures, and the picked one stays',
    searched.join() === `Potato,${mine}` && (await shownPicture.isVisible()),
    searched.join(),
  )
  await form.locator('input[type=file]').setInputFiles({
    name: 'mine.png',
    mimeType: 'image/png',
    buffer: picture,
  })
  await shownPicture.waitFor()
  check('their own picture replaces it', (await form.getByRole('button', { pressed: true }).count()) === 0)
  await suggestions.nth(0).click()
  check(
    'the item is shown as it will be: its name where it is typed, and its rarity',
    (await form.getByLabel('Name').inputValue()) === mine &&
      (await form.getByText(rarest.name, { exact: true }).isVisible()),
  )
  await page.screenshot({ path: join(OUT, 'form-light.png') })
  await add.click()
  await page.getByText(`${mine} is in the gacha now, and in your items.`).waitFor()
  check(
    'creating uses one creation',
    /^You found a /.test(await waiting.innerText()),
    await waiting.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'created-light.png') })

  // 5. The author owns it.
  await page.getByRole('link', { name: 'My items' }).click()
  await page.getByRole('button', { name: mine }).click()
  check(
    'the author has it, with their name on it',
    (await page.getByRole('dialog', { name: mine }).innerText()).includes(`Created by ${author}`),
  )

  // 6. Someone else pulls it. On a phone in the dark.
  await register(finderContext, finder, 100)
  const phone = await finderContext.newPage()
  await phone.goto(`${BASE}/gacha`)
  await phone.getByRole('button', { name: /^Pull for / }).click()
  const result = phone.getByRole('dialog', { name: 'Your pulls' })
  await result.getByRole('status').waitFor()
  check(
    'another player finds it, and sees who made it',
    (await result.innerText()).includes(mine) && (await result.innerText()).includes(`Created by ${author}`),
    await result.innerText(),
  )
  await phone.screenshot({ path: join(OUT, 'phone-found-dark.png') })

  // 7. The admin sees the author; an item the admin added has none.
  await adminPage.goto(`${BASE}/admin/items/${rarest.id}`)
  await adminPage.getByRole('button', { name: mine }).click()
  const edit = adminPage.getByRole('dialog', { name: mine })
  check('the admin sees who made it', (await edit.innerText()).includes(`Created by ${author}`))
  await adminPage.goto(`${BASE}/admin/items/${original[0].id}`)
  await adminPage.getByRole('button', { name: existing }).click()
  check(
    'an item the admin added has no author',
    !(await adminPage.getByRole('dialog', { name: existing }).innerText()).includes('Created by'),
  )

  // 8. The form on a phone.
  await ok(
    await finderContext.request.post(`${BASE}/api/authentication/login`, {
      data: { username: author, password: 'player-password' },
    }),
  )
  await fakePictureSearch(phone, picture)
  await phone.goto(`${BASE}/gacha`)
  await phone.getByRole('link', { name: 'Make your own item' }).click()
  const phoneForm = phone.getByRole('form', { name: 'Create an item' })
  await phoneForm.getByLabel('Name').fill('Potato')
  await suggestedPictures(phoneForm).nth(5).waitFor()
  await suggestedPictures(phoneForm).nth(0).click()
  await chosenPicture(phoneForm).waitFor()
  // Two fingers, moving from a quarter of the square apart to half of it.
  await chosenPicture(phoneForm).scrollIntoViewIfNeeded()
  const box = await chosenPicture(phoneForm).boundingBox()
  const touch = await phone.context().newCDPSession(phone)
  const fingers = (apart) =>
    [-1, 1].map((way, id) => ({
      id,
      x: box.x + box.width / 2 + (way * apart * box.width) / 2,
      y: box.y + box.height / 2,
    }))
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(0.25) })
  for (const apart of [0.3, 0.4, 0.5]) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(apart) })
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const pinched = Number(await phoneForm.getByLabel('Zoom').inputValue())
  check('two fingers zoom', Math.abs(pinched - 2) < 0.1, String(pinched))
  check(
    'the form fits a phone',
    await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  )
  await phone.screenshot({ path: join(OUT, 'phone-form-dark.png') })
  await phone.unroute('**/api/gacha/picture-suggestions?*')
  await phone.route('**/api/gacha/picture-suggestions?*', (route) => route.fulfill({ json: [] }))
  await phoneForm.getByLabel('Name').fill('Nothing like it')
  await phoneForm.getByText('No pictures found. Choose your own.').waitFor()
  check('a name without pictures says so', (await suggestedPictures(phoneForm).count()) === 0)
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const open of browser.contexts()) {
    for (const page of open.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  if (original) {
    for (const id of [original[0].id, rarest.id]) {
      for (const item of (await itemsOf(id)).filter(({ name }) => [existing, mine].includes(name))) {
        await api.delete(`${BASE}/api/admin/gacha/items/${item.id}`)
      }
    }
    await saveRarities(original)
  }
  await browser.close()
}

process.exit(finish('CREATIONS E2E', OUT))
