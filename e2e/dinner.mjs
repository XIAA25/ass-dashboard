// End-to-end test of the dinner poll, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:dinner      (a test stack)
//
// The admin adds restaurants and runs a poll; two players on phones vote, change their mind, order; one arrives after
// the vote; the orders by restaurant; the achievement for voting first; hiding; the times in Settings. Starting a poll messages the players who are
// around on Discord, so it refuses the default address, where an arcade in use would be, except in CI
// (ALLOW_DINNER_POLL=1 overrides). It switches its restaurants and achievement off at the end.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, openSettings, outDir, RUN } from './lib.mjs'

const OUT = outDir('dinner')
const TIMEOUT = 12_000 // the dinner is polled every 5 s
const PIZZA = `Pizza ${RUN}`
const SUSHI = `Sushi ${RUN}`
const THAI = `Thai ${RUN}`
const HUNGRY = `Hungry ${RUN}`

if (BASE === 'http://localhost' && !process.env.CI && process.env.ALLOW_DINNER_POLL !== '1') {
  console.error('This would message real players on Discord. Use a test stack, or set ALLOW_DINNER_POLL=1.')
  process.exit(1)
}

const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request

async function player(suffix, options, metaGameOptIn = false) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options })
  const username = `n${RUN}${suffix}`
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: 'player-password', metaGameOptIn },
  })
  return { username, page: await context.newPage() }
}

const visible = (locator) =>
  locator.waitFor({ timeout: TIMEOUT }).then(
    () => true,
    () => false,
  )
const fitsWidth = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
const voteButton = (page, name) =>
  page.getByRole('list', { name: 'Restaurants to vote for' }).getByRole('button', { name })
const confirm = async (page, open, yes) => {
  await page.getByRole('button', { name: open }).click()
  await page.getByRole('dialog').getByRole('button', { name: yes, exact: true }).click()
}

try {
  console.log(`Dinner E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const { poll } = await (await adminApi.get(`${BASE}/api/dinner`)).json()
  if (poll && poll.phase !== 'CLOSED') throw new Error('A dinner poll is running. End it first.')

  // 1. The admin's restaurants.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dinner' }).click()
  await page.getByRole('heading', { name: 'Dinner', level: 1 }).waitFor()
  const sheet = page.getByRole('dialog')
  const addRestaurant = async (name, link) => {
    await page.getByRole('button', { name: 'Add a restaurant' }).click()
    await sheet.getByLabel('Name').fill(name)
    await sheet.getByLabel('Map link (optional)').fill(link)
    await sheet.getByRole('button', { name: 'Add the restaurant' }).click()
  }
  await addRestaurant(PIZZA, 'javascript:alert(1)')
  const refusal = await sheet.getByRole('alert').innerText()
  check('a map link that is not a web address is refused', refusal.includes('must be a web address'), refusal)
  await sheet.getByLabel('Map link (optional)').fill('https://maps.example/pizza')
  await sheet.getByRole('button', { name: 'Add the restaurant' }).click()
  await sheet.waitFor({ state: 'hidden' })
  for (const name of [SUSHI, THAI]) {
    await addRestaurant(name, '')
    await sheet.waitFor({ state: 'hidden' })
  }
  const managed = page.getByRole('list', { name: 'Restaurants', exact: true })
  check('the restaurants are listed', (await managed.getByText(RUN).count()) === 3, await managed.innerText())

  // 2. Starting asks first, then everyone sees it on the board.
  const ann = await player('ann', { colorScheme: 'dark' }, true)
  const bob = await player('bob', {}, true)
  await adminApi.post(`${BASE}/api/admin/achievements`, {
    data: {
      name: HUNGRY,
      statistic: 'FIRST_DINNER_VOTER',
      resetsAfterPrestige: false,
      secret: false,
      levels: [{ threshold: 1, reward: 100 }],
    },
  })
  await ann.page.goto(`${BASE}/`)
  await ann.page.getByRole('region', { name: 'Your status' }).waitFor()
  check(
    'without a poll the board says nothing about dinner',
    (await ann.page.getByText(/^Dinner (vote closes|orders close)/).count()) === 0,
  )
  await page.getByRole('button', { name: 'Start a dinner poll' }).click()
  await sheet.getByRole('button', { name: 'Cancel' }).click()
  check(
    'cancelling starts nothing',
    (await (await adminApi.get(`${BASE}/api/dinner`)).json()).poll?.phase !== 'VOTING',
  )
  await confirm(page, 'Start a dinner poll', 'Start the poll')
  check(
    'the board tells players to vote, and until when',
    await visible(ann.page.getByText(/Dinner vote closes at \d+:\d+/)),
  )
  await ann.page.screenshot({ path: join(OUT, 'phone-board-dark.png') })

  // 3. Voting on a phone.
  await ann.page.getByRole('link', { name: 'Vote', exact: true }).click()
  await voteButton(ann.page, SUSHI).click()
  await voteButton(ann.page, PIZZA).click()
  await voteButton(ann.page, THAI).click()
  await voteButton(ann.page, PIZZA).click()
  const ranked = await Promise.all([SUSHI, THAI, PIZZA].map((name) => voteButton(ann.page, name).innerText()))
  check(
    'tapping ranks in order, and taking one away moves the next one up',
    ranked[0].includes('1st') && ranked[1].includes('2nd') && !ranked[2].includes('3rd'),
    ranked.join(' | '),
  )
  await ann.page.getByRole('button', { name: 'Send my vote' }).click()
  check('the page says what was voted', await visible(ann.page.getByText(`You voted: ${SUSHI}, ${THAI}.`)))
  await ann.page.reload()
  check(
    'after a reload the vote is still shown',
    (await visible(ann.page.getByText(`You voted: ${SUSHI}, ${THAI}.`))) &&
      (await voteButton(ann.page, SUSHI).getAttribute('aria-pressed')) === 'true',
  )
  await ann.page.screenshot({ path: join(OUT, 'phone-vote-dark.png'), fullPage: true })
  check('the voting page fits a phone', await fitsWidth(ann.page))

  // 4. "I don't want food" is not final.
  await bob.page.goto(`${BASE}/dinner`)
  await bob.page.getByRole('button', { name: 'I don’t want food' }).click()
  check('wanting no food is confirmed', await visible(bob.page.getByText('You don’t want food.')))
  await voteButton(bob.page, SUSHI).click()
  await bob.page.getByRole('button', { name: 'Send my vote' }).click()
  check('voting afterwards undoes it', await visible(bob.page.getByText(`You voted: ${SUSHI}.`)))

  // The check runs in the background after the vote. By now Bob voted too, so his would show if it were wrong.
  const firstVotes = async (who) =>
    (await (await who.page.request.get(`${BASE}/api/achievements`)).json()).achievements.find(
      (achievement) => achievement.name === HUNGRY,
    )
  let annsFirst = await firstVotes(ann)
  for (let attempt = 0; attempt < 50 && !annsFirst.levels[0].unlockedAt; attempt++) {
    await ann.page.waitForTimeout(100)
    annsFirst = await firstVotes(ann)
  }
  const bobsFirst = await firstVotes(bob)
  check(
    'only the first voter unlocks the achievement for it',
    annsFirst.levels[0].unlockedAt !== null && bobsFirst.levels[0].unlockedAt === null,
    JSON.stringify([annsFirst, bobsFirst]),
  )

  // 5. Who voted for what, by tapping (it used to need a mouse).
  const points = ann.page.getByRole('list', { name: 'Points' })
  check(
    'points add up: 3 and 3',
    await visible(points.getByRole('listitem').filter({ hasText: SUSHI }).getByText('6', { exact: true })),
    await points.innerText(),
  )
  await points.getByRole('button', { name: new RegExp(`^${SUSHI}`) }).click()
  const voters = await ann.page.getByRole('dialog').innerText()
  check(
    'a restaurant shows who chose it',
    voters.includes(ann.username) && voters.includes(bob.username),
    voters,
  )
  await ann.page.keyboard.press('Escape')

  // 6. Hiding.
  await page.getByRole('button', { name: 'Hide from players' }).click()
  check(
    'a hidden poll is gone for players',
    await visible(ann.page.getByText('There is no dinner poll now.')),
  )
  check('the admin still sees it, marked hidden', await visible(page.getByText(/^Hidden:/)))
  await page.getByRole('button', { name: 'Show to players' }).click()
  await visible(ann.page.getByRole('region', { name: 'Your vote' }))

  // 7. Ordering, also for someone who missed the vote.
  await confirm(page, 'End voting now', 'End voting')
  check('ordering opens for players', await visible(ann.page.getByRole('region', { name: 'Your order' })))
  check(
    'only the shortlist can be chosen',
    (await ann.page.getByRole('radio').count()) === 2 &&
      (await ann.page.getByRole('radio', { name: PIZZA }).count()) === 0,
  )
  const orderFood = async (who, restaurant, text) => {
    await who.page.getByRole('radio', { name: restaurant }).check()
    await who.page.getByLabel('What you want').fill(text)
    await who.page.getByRole('button', { name: /my order$/ }).click()
  }
  await orderFood(ann, SUSHI, '8 salmon maki\nno wasabi')
  check('the order is confirmed', await visible(ann.page.getByText(/^Your order is in\./)))
  const cid = await player('cid')
  await cid.page.goto(`${BASE}/`)
  await cid.page.getByRole('link', { name: 'Order', exact: true }).click()
  await orderFood(cid, THAI, 'Green curry')
  check('someone who missed the vote can order', await visible(cid.page.getByText(/^Your order is in\./)))
  check(
    'the admin sees who still has to order',
    await visible(page.getByText(`2 of 3 ordered. Still to order: ${bob.username}.`)),
  )
  await orderFood(bob, SUSHI, 'Miso soup')
  await visible(page.getByText('3 of 3 ordered.'))
  await orderFood(ann, SUSHI, '12 salmon maki')
  const atSushi = page.getByRole('region', { name: `Orders at ${SUSHI}` })
  check(
    'an order can still be changed after everyone ordered',
    await visible(atSushi.getByText('12 salmon maki')),
    await atSushi.innerText(),
  )
  const read = await atSushi.innerText()
  check(
    'orders are grouped by restaurant',
    read.includes('Miso soup') && read.includes('2 orders') && !read.includes('Green curry'),
    read,
  )
  await ann.page.reload()
  await ann.page.getByRole('region', { name: 'Your order' }).waitFor()
  check(
    'after a reload the order is still in the form',
    (await ann.page.getByLabel('What you want').inputValue()) === '12 salmon maki',
  )
  await ann.page.screenshot({ path: join(OUT, 'phone-order-dark.png'), fullPage: true })
  await cid.page.screenshot({ path: join(OUT, 'phone-order-light.png'), fullPage: true })
  await page.screenshot({ path: join(OUT, 'desktop-admin-light.png'), fullPage: true })

  // 8. Closed: the list stays, the board goes quiet.
  await confirm(page, 'End ordering now', 'End ordering')
  check('the list stays after closing', await visible(cid.page.getByText('The poll is closed')))
  check(
    'nobody can order any more',
    (await cid.page.getByRole('region', { name: 'Your order' }).count()) === 0 &&
      (await cid.page.getByRole('region', { name: `Orders at ${THAI}` }).count()) === 1,
  )
  await cid.page.goto(`${BASE}/`)
  await cid.page.getByRole('region', { name: 'Your status' }).waitFor()
  check(
    'the board no longer mentions dinner',
    (await cid.page.getByText(/^Dinner (vote closes|orders close)/).count()) === 0,
  )
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(400) // colours fade when the theme changes
  await page.screenshot({ path: join(OUT, 'desktop-closed-dark.png'), fullPage: true })

  // 9. The times, in Settings; the page still fits a tablet.
  await openSettings(page, 'Dinner')
  const voting = page.getByLabel('Time to vote')
  await voting.waitFor()
  const before = await voting.inputValue()
  await voting.fill('45')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByText('Saved. It counts from the next poll.').waitFor()
  await page.reload()
  await voting.waitFor()
  check('the time to vote is saved', (await voting.inputValue()) === '45', await voting.inputValue())
  await voting.fill(before)
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByText('Saved. It counts from the next poll.').waitFor()
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 900 })
    check(`the settings fit ${width} px`, await fitsWidth(page))
  }
} catch (error) {
  check('the test ran to the end', false, error.stack ?? error)
} finally {
  const all = await (await adminApi.get(`${BASE}/api/admin/restaurants`)).json().catch(() => [])
  for (const restaurant of Array.isArray(all) ? all.filter(({ name }) => name.endsWith(RUN)) : []) {
    await adminApi.put(`${BASE}/api/admin/restaurants/${restaurant.id}`, {
      data: { ...restaurant, enabled: false },
    })
  }
  const rules = await (await adminApi.get(`${BASE}/api/admin/achievements`)).json().catch(() => [])
  for (const rule of Array.isArray(rules) ? rules.filter(({ name }) => name === HUNGRY) : []) {
    await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('Dinner E2E', OUT))
