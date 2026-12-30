// End-to-end test of the admin's items and rarities, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:items
//
// Adding, moving and deleting items with a real image, names that exist, and changing the rarities: chances that must
// add up, colours and effects, the ideal number of items, and a rarity that can only go once it is empty. Puts the
// rarities back.

import { chromium } from 'playwright'
import { join } from 'node:path'
import {
  adminCredentials,
  BASE,
  check,
  css,
  chosenPicture,
  dragPicture,
  fakePictureSearch,
  finish,
  logIn,
  openAdminPage,
  outDir,
  RUN,
  suggestedPictures,
} from './lib.mjs'

const OUT = outDir('items')
const browser = await chromium.launch()
const admin = adminCredentials()
const context = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const api = context.request
const phoneContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
  reducedMotion: 'reduce',
})
const kirby = `Kirby ${RUN}`
const tier = `Tier ${RUN}`

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
const rarities = async () => (await ok(await api.get(`${BASE}/api/admin/gacha/rarities`))).json()
const itemsOf = async (id) => (await ok(await api.get(`${BASE}/api/admin/gacha/rarities/${id}/items`))).json()
let original

try {
  console.log(`Items E2E run ${RUN} against ${BASE}`)
  const page = await context.newPage()
  // A real picture, drawn by the browser itself.
  await page.setContent('<body style="margin:0;background:linear-gradient(135deg,hotpink,gold)">')
  const picture = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 200 } })
  await logIn(page, admin.username, admin.password)
  original = await rarities()
  const [first, second] = original

  // 1. The overview gives nothing away.
  await openAdminPage(page, 'Items')
  const overview = page.getByRole('list', { name: 'Rarities' })
  await overview.waitFor()
  check(
    'the overview lists every rarity',
    (await overview.getByRole('listitem').count()) === original.length,
    await overview.innerText(),
  )

  // 2. Adding an item.
  await fakePictureSearch(page, picture)
  await page.getByRole('button', { name: 'Add an item' }).click()
  const form = page.getByRole('dialog', { name: 'Add an item' })
  await form.getByLabel('Name').fill(kirby)
  await form.getByLabel('Description').fill('Eats everything.')
  await form.getByLabel('Rarity').selectOption(String(second.id))
  const add = form.getByRole('button', { name: 'Add the item' })
  await suggestedPictures(form).nth(5).waitFor()
  check('an item needs an image', await add.isDisabled())
  await suggestedPictures(form).nth(0).click()
  await chosenPicture(form).waitFor()
  check('a picture from the web will do', await add.isEnabled())
  await form.locator('input[type=file]').setInputFiles({
    name: 'kirby.png',
    mimeType: 'image/png',
    buffer: picture,
  })
  await chosenPicture(form).waitFor()
  await page.screenshot({ path: join(OUT, 'item-form-light.png') })
  await add.click()
  await form.waitFor({ state: 'hidden' })
  const row = overview.getByRole('listitem').filter({ hasText: second.name })
  check(
    'the overview counts it without naming it',
    (await row.innerText()).includes(`${second.items + 1} item`) &&
      !(await page.locator('main').innerText()).includes(kirby),
    await row.innerText(),
  )

  // 3. Opening the rarity.
  await row.getByRole('link').click()
  const tile = page.getByRole('list', { name: 'Items' }).getByRole('button', { name: kirby })
  await tile.waitFor()
  await tile.scrollIntoViewIfNeeded()
  // Its square of 200 x 200, cut out of 300 x 200.
  await page.waitForFunction((name) => {
    const image = [...document.querySelectorAll('li button')].find((b) => b.innerText.includes(name))
    return image?.querySelector('img')?.naturalWidth === 200
  }, kirby)
  check('its page shows the item with its image', true)
  await page.screenshot({ path: join(OUT, 'rarity-items-light.png') })

  // 4. A name that exists.
  await page.getByRole('button', { name: 'Add an item' }).click()
  await form.getByLabel('Name').fill(` ${kirby.toUpperCase()} `)
  await form.getByLabel('Description').fill('Another one.')
  await form.locator('input[type=file]').setInputFiles({
    name: 'other.png',
    mimeType: 'image/png',
    buffer: picture,
  })
  await add.click()
  await form.getByText(/already exists/).waitFor()
  check('a name that exists in other capitals is refused', true)
  await page.keyboard.press('Escape')

  // 5. The rarities: a new one, in both themes.
  await page.getByRole('main').getByRole('link', { name: 'Items', exact: true }).click()
  await page.getByRole('link', { name: 'Change the rarities' }).click()
  await page.getByRole('heading', { name: 'Rarities', level: 1 }).waitFor()
  await page.getByRole('button', { name: 'Add a rarity' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add a rarity' })
  await sheet.getByLabel('Name').fill(tier)
  await sheet.getByLabel('Colour as #rrggbb').fill('#ffee00')
  await sheet.getByLabel('Effect').selectOption('GLOW')
  const preview = sheet.getByRole('region', { name: 'Preview' })
  const label = preview.getByText(tier).first().locator('..')
  check(
    'the preview shows the colour with dark text and the glow',
    (await css(label, 'backgroundColor')) === 'rgb(255, 238, 0)' &&
      (await css(label, 'color')) === 'rgb(23, 23, 28)' &&
      (await css(label, 'animationName')) === 'rarity-glow',
    `${await css(label, 'backgroundColor')} ${await css(label, 'color')} ${await css(label, 'animationName')}`,
  )
  await page.screenshot({ path: join(OUT, 'rarity-sheet-light.png') })
  await sheet.getByRole('button', { name: 'Done' }).click()

  // The ideal numbers follow what is typed. The sums themselves are tested by `npm test`.
  const rows = page.getByRole('list', { name: 'Rarities' }).getByRole('listitem')
  const idealOf = async (name) =>
    (await rows.filter({ hasText: name }).first().innerText()).match(/ideally\s+(\S+)/)?.[1]
  check(
    'a rarity that is never pulled has no ideal number',
    (await idealOf(tier)) === '–',
    await idealOf(tier),
  )
  const planned = page.getByLabel(/^Planned items in /)
  const rarest = (await page.getByText(/^Planned items in /).innerText()).replace('Planned items in ', '')
  await planned.fill('2')
  await page.getByText(`as ${rarest} with 2 items: about`).waitFor()
  const idealWithTwo = await idealOf(first.name)
  await planned.fill('4')
  await page.getByText(`as ${rarest} with 4 items: about`).waitFor()
  const idealWithFour = await idealOf(first.name)
  const digits = (text) => Number(text.replace(/\D/g, ''))
  check(
    'planning more of the rarest rarity asks for more of the others',
    (await idealOf(rarest)) === '4' && digits(idealWithFour) > digits(idealWithTwo),
    `${idealWithTwo}, then ${idealWithFour}`,
  )
  const totals = await page.getByRole('region', { name: 'Pulls to get every item' }).innerText()
  check('it says how many pulls everything takes', (totals.match(/about \d/g) ?? []).length === 2, totals)
  await page.screenshot({ path: join(OUT, 'rarities-planned-light.png'), fullPage: true })
  await planned.fill('')

  const save = page.getByRole('button', { name: 'Save', exact: true })
  await page.getByLabel(`Pull chance of ${tier}`).fill('0,5')
  await page.getByText('Adds up to 100.5%. Take away 0.5% to reach 100%.').waitFor()
  check('chances that do not add up cannot be saved', await save.isDisabled())
  await page.getByLabel(`Pull chance of ${first.name}`).fill(String((first.pullChance - 50) / 100))
  for (let place = original.length; place > 0; place--) {
    await page.getByRole('button', { name: `Move ${tier}` }).press('ArrowUp')
  }
  await page.screenshot({ path: join(OUT, 'rarities-light.png'), fullPage: true })
  await save.click()
  await page.getByText('Saved. It counts from now on.').waitFor()
  const changed = await rarities()
  check(
    'saving stores the new one, first in line, and the changed chance',
    changed[0].name === tier &&
      changed[0].pullChance === 50 &&
      changed[0].effect === 'GLOW' &&
      changed[1].id === first.id &&
      changed[1].pullChance === first.pullChance - 50,
    JSON.stringify(changed.slice(0, 2)),
  )

  // 6. On a phone in the dark, without motion: moving the item, and removing the rarity.
  await ok(await phoneContext.request.post(`${BASE}/api/authentication/login`, { data: admin }))
  const phone = await phoneContext.newPage()
  const searchedWhileEditing = await fakePictureSearch(phone, picture)
  await phone.goto(`${BASE}/admin/items/${second.id}`)
  await phone.getByRole('button', { name: kirby }).click()
  const edit = phone.getByRole('dialog', { name: kirby })
  // Its own name is typed again: by then a search for it would have started.
  await edit.getByLabel('Name').fill('Potato')
  await suggestedPictures(edit).nth(5).waitFor()
  await edit.getByLabel('Name').fill(kirby)
  await suggestedPictures(edit).nth(0).waitFor({ state: 'hidden' })
  check(
    'editing suggests pictures only once the name is changed',
    searchedWhileEditing.join() === 'Potato',
    searchedWhileEditing.join(),
  )
  await edit.getByLabel('Rarity').selectOption(String(changed[0].id))
  // A large WebP, which the server stores smaller and as another type.
  const webp = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 2000
    canvas.height = 1000
    const drawing = canvas.getContext('2d')
    drawing.fillStyle = 'teal'
    drawing.fillRect(0, 0, 2000, 1000)
    drawing.fillStyle = 'crimson'
    drawing.fillRect(0, 0, 1000, 1000)
    return canvas.toDataURL('image/webp').split(',')[1]
  })
  await edit.locator('input[type=file]').setInputFiles({
    name: 'large.webp',
    mimeType: 'image/webp',
    buffer: Buffer.from(webp, 'base64'),
  })
  // Half teal, half crimson: the crimson part is dragged into the square.
  await chosenPicture(edit).locator('img:not(.invisible)').waitFor()
  await dragPicture(phone, edit, 0.45, 0)
  await dragPicture(phone, edit, 0.45, 0)
  await phone.screenshot({ path: join(OUT, 'phone-item-dark.png') })
  await edit.getByRole('button', { name: 'Save' }).click()
  await edit.waitFor({ state: 'hidden' })
  const moved = (await itemsOf(changed[0].id)).find((item) => item.name === kirby)
  check(
    'an item moves to another rarity',
    moved && !(await itemsOf(second.id)).some((item) => item.name === kirby),
  )
  const stored = await ok(await api.get(`${BASE}${moved.imageUrl}`))
  const size = await phone.evaluate(async (address) => {
    const image = new Image()
    image.src = address
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const drawing = canvas.getContext('2d')
    drawing.drawImage(image, 0, 0)
    const reds = [5, canvas.width - 5].map((x) => drawing.getImageData(x, 400, 1, 1).data[0] > 200)
    return `${canvas.width} x ${canvas.height}, red: ${reds}`
  }, moved.imageUrl)
  check(
    'only the square it was dragged to is stored, at 800 pixels, as a JPEG or PNG',
    size === '800 x 800, red: true,true' && /image\/(png|jpeg)/.test(stored.headers()['content-type']),
    `${size} ${stored.headers()['content-type']}`,
  )
  await phone.goto(`${BASE}/admin/items/rarities`)
  const phoneLabel = phone.getByRole('list', { name: 'Rarities' }).getByText(tier).locator('..')
  await phoneLabel.waitFor()
  check('without motion the label stands still', (await css(phoneLabel, 'animationName')) === 'none')
  check(
    'the page fits a phone',
    await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  )
  await phone.screenshot({ path: join(OUT, 'phone-rarities-dark.png'), fullPage: true })
  await phoneLabel.click()
  const rarity = phone.getByRole('dialog', { name: 'Edit the rarity' })
  check(
    'a rarity with an item cannot be removed',
    (await rarity.getByRole('button', { name: 'Remove this rarity' }).isDisabled()) &&
      (await rarity.innerText()).includes('It still has 1 item.'),
    await rarity.innerText(),
  )
  await phone.screenshot({ path: join(OUT, 'phone-rarity-dark.png') })

  // 7. Deleting the item, then the rarity.
  await phone.goto(`${BASE}/admin/items/${changed[0].id}`)
  await phone.getByRole('button', { name: kirby }).click()
  await edit.getByRole('button', { name: 'Delete', exact: true }).click()
  await phone
    .getByRole('dialog', { name: `Delete ${kirby}?` })
    .getByRole('button', { name: 'Delete it' })
    .click()
  await phone.getByText('No items yet.').waitFor()
  check('a deleted item is gone', (await itemsOf(changed[0].id)).length === 0)
  await phone.goto(`${BASE}/admin/items/rarities`)
  await phoneLabel.click()
  await rarity.getByRole('button', { name: 'Remove this rarity' }).click()
  await phone.getByLabel(`Pull chance of ${first.name}`).fill(String(first.pullChance / 100))
  await phone.getByRole('button', { name: 'Save', exact: true }).click()
  await phone.getByText('Saved. It counts from now on.').waitFor()
  check(
    'an empty rarity can be removed, and all is as before',
    JSON.stringify(await rarities()) === JSON.stringify(original),
    JSON.stringify(await rarities()),
  )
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
    for (const { id } of await rarities().catch(() => [])) {
      for (const item of (await itemsOf(id)).filter(({ name }) => name === kirby)) {
        await api.delete(`${BASE}/api/admin/gacha/items/${item.id}`)
      }
    }
    await api.put(`${BASE}/api/admin/gacha/rarities`, { data: { rarities: original } })
  }
  await browser.close()
}

process.exit(finish('ITEMS E2E', OUT))
