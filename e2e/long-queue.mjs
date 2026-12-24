// End-to-end test of the one line a row of the board has for its queue, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:long-queue      (a test stack)
//
// Twelve players with long names wait for one seat. On a small phone, a phone and a desktop: a player always sees
// themselves with their real position, "+N" counts everyone who is not shown, and nothing wraps or runs over the edge.
// Tapping the row opens the whole queue, its action doesn't, and reading the board again closes nothing. Like the queue
// test, it runs its own event: it refuses to run while one is running (ALLOW_ENDING_SESSION=1 overrides on a test
// stack), ends the event it started, and switches its activities off.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, outDir, RUN } from './lib.mjs'

const OUT = outDir('long-queue')
const WAITING = 12

const browser = await chromium.launch()
const adminContext = await browser.newContext()
const adminApi = adminContext.request
const activities = []
let startedEvent = false

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
async function createActivity(name) {
  const response = await adminApi.post(`${BASE}/api/admin/activities`, {
    data: { name, capacity: 1, minimumCycleSeconds: 0 },
  })
  const activity = await (await ok(response)).json()
  activities.push(activity)
  return activity
}
/** Thirty characters each: "player-07-wwwwww..." */
async function player(number) {
  const context = await browser.newContext()
  const username = `p${RUN}-${String(number).padStart(2, '0')}-`.padEnd(30, 'w')
  await ok(
    await context.request.post(`${BASE}/api/authentication/register`, {
      data: { username, password: 'player-password', metaGameOptIn: false },
    }),
  )
  return { context, username }
}

/** What the line shows, and whether it fits on its one line. */
const readLine = (row, name) =>
  row.getByRole('group', { name }).evaluate((line) => {
    const edge = line.getBoundingClientRect()
    return {
      parts: [...line.children].map((part) => part.textContent.trim()),
      height: edge.height,
      // A cut name ends in "…" inside its own part: no part may reach past the line itself.
      inside: [...line.children].every((part) => {
        const box = part.getBoundingClientRect()
        return box.right <= edge.right + 0.5 && box.height <= edge.height + 0.5
      }),
    }
  })

try {
  console.log(`Long queue E2E run ${RUN} against ${BASE}`)
  await ok(await adminApi.post(`${BASE}/api/authentication/login`, { data: adminCredentials() }))
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running.ok()) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  await ok(await adminApi.post(`${BASE}/api/admin/sessions/start`))
  startedEvent = true
  const busy = await createActivity(`a-busy-${RUN}`)
  const quiet = await createActivity(`b-quiet-${RUN}`)
  const players = []
  for (let number = 0; number <= WAITING; number++) players.push(await player(number))
  const queue = `${BASE}/api/activities/${busy.id}/queue`
  for (const { context } of players) await ok(await context.request.post(`${queue}/join`))
  await ok(await players[0].context.request.post(`${queue}/accept`))

  const widths = [360, 390, 1280]
  for (const [who, position] of [
    ['the last in line', 12],
    ['someone in the middle', 6],
    ['the first in line', 1],
    ['whoever plays', 0],
  ]) {
    const page = await players[position].context.newPage()
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto(`${BASE}/`)
    const row = page.getByRole('article', { name: busy.name })
    await row.waitFor()
    for (const width of widths) {
      await page.setViewportSize({ width, height: 780 })
      await page.waitForTimeout(300) // the line measures its room again
      const line = await readLine(row, 'Waiting')
      const more = line.parts.at(-1).startsWith('+') ? Number(line.parts.at(-1).slice(1)) : 0
      const shown = more > 0 ? line.parts.slice(0, -1) : line.parts
      check(
        `${width} px, ${who}: everyone is shown or counted, on one line that fits`,
        shown.length + more === WAITING && line.inside && line.height <= 24,
        JSON.stringify(line),
      )
      if (position > 0) {
        check(
          `${width} px, ${who}: they see themselves with their real position`,
          shown.includes(`${position}You`),
          line.parts.join(' | '),
        )
      }
      const heights = await Promise.all(
        [busy, quiet].map(async ({ name }) =>
          Math.round((await page.getByRole('article', { name }).boundingBox()).height),
        ),
      )
      const playing = await readLine(row, 'Playing')
      check(
        `${width} px, ${who}: the row is as high as one without a queue, and the page doesn't scroll sideways`,
        heights[0] === heights[1] &&
          playing.inside &&
          (await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)),
        `${heights} ${JSON.stringify(playing)}`,
      )
      if (position > 0) {
        const status = page.getByRole('region', { name: 'Your status' }).locator('p').last()
        check(
          `${width} px, ${who}: what is said about whoever plays stays on one line`,
          (await status.boundingBox()).height <= 21 &&
            /has been playing for \d+:\d\d$/.test(await status.innerText()),
          await status.innerText(),
        )
      }
      if (position === 6 || position === 12) {
        await page.screenshot({ path: join(OUT, `${width}-place-${position}.png`) })
      }
    }
    if (position !== 6) await page.close()
  }

  // The whole row opens the queue; its action does not.
  const middle = players[6].context.pages()[0]
  await middle.setViewportSize({ width: 390, height: 500 })
  const row = middle.getByRole('article', { name: busy.name })
  const popup = middle.getByRole('dialog', { name: busy.name })
  check(
    'no button is inside another one',
    (await middle.locator('button button, a button, button a').count()) === 0,
    'nested',
  )
  const target = await row.getByRole('button', { name: `Leave ${busy.name}` }).evaluate((button) => {
    const box = button.getBoundingClientRect()
    const hit = (x, y) => button.contains(document.elementFromPoint(x, y))
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    return hit(x, y - 21) && hit(x, y + 21)
  })
  check('the action can be tapped over 44 px', target, 'smaller')
  const { width, height } = await row.boundingBox()
  await row.click({ position: { x: width / 2, y: height - 20 } }) // on the queue line, not on the name
  await popup.waitFor()
  check(
    'tapping the row anywhere opens the whole queue',
    (await popup.getByRole('region', { name: 'Waiting' }).getByRole('listitem').count()) === WAITING,
    await popup.innerText(),
  )
  const third = popup.getByRole('button', { name: new RegExp(players[3].username) })
  await third.click()
  const scroller = popup
    .locator('div')
    .filter({ has: middle.getByText('How is the order decided?') })
    .last()
  await scroller.evaluate((element) => {
    element.scrollTop = 120
  })
  await middle.waitForTimeout(5000) // two more reads of the board
  check(
    'reading the board again closes nothing and moves nothing',
    (await third.getAttribute('aria-expanded')) === 'true' &&
      (await scroller.evaluate((element) => element.scrollTop)) === 120,
    `${await third.getAttribute('aria-expanded')} ${await scroller.evaluate((element) => element.scrollTop)}`,
  )
  await middle.screenshot({ path: join(OUT, 'popup-390.png') })
  await middle.keyboard.press('Escape')
  await popup.waitFor({ state: 'hidden' })
  await row.getByRole('button', { name: `Leave ${busy.name}` }).click()
  await row.getByRole('button', { name: `Join ${busy.name}` }).waitFor()
  check('the action leaves the queue without opening it', (await popup.count()) === 0, 'opened')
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
  // Only clean up an event this run started.
  if (startedEvent) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  for (const activity of activities) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { ...activity, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('LONG QUEUE E2E', OUT))
