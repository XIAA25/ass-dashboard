// End-to-end test of passwords, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:passwords      (a test stack)
//
// A player changes their password; forgets it; the admin finds them on the Players page and creates a reset code; the
// player sets a new password with it, which works once. The admin's own password cannot be changed. Only touches the account it registers.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('passwords')
const USERNAME = `p${RUN}`
const [FIRST, SECOND, THIRD] = ['first-password', 'second-password', 'third-password']

const browser = await chromium.launch()

async function loginStatus(password) {
  const context = await browser.newContext()
  const response = await context.request.post(`${BASE}/api/authentication/login`, {
    data: { username: USERNAME, password },
  })
  await context.close()
  return response.status()
}

try {
  console.log(`Passwords E2E run ${RUN} against ${BASE}`)
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  await phone.request.post(`${BASE}/api/authentication/register`, {
    data: { username: USERNAME, password: FIRST, metaGameOptIn: false },
  })
  const page = await phone.newPage()
  await page.goto(`${BASE}/`)
  await page.getByRole('region', { name: 'Your status' }).waitFor()

  // 1. Changing it.
  await page.getByRole('button', { name: 'Account' }).click()
  await page.getByRole('menuitem', { name: 'Change my password' }).click()
  const sheet = page.getByRole('dialog', { name: 'Change my password' })
  const submit = sheet.getByRole('button', { name: 'Change my password' })
  await sheet.getByLabel('Current password').fill('not-my-password')
  await sheet.getByLabel('New password', { exact: true }).fill(SECOND)
  await sheet.getByLabel('New password again').fill('second-passwort')
  check(
    'two different new passwords are pointed out and cannot be sent',
    (await sheet.getByText('The two passwords are not the same.').isVisible()) && (await submit.isDisabled()),
    await sheet.innerText(),
  )
  await sheet.getByLabel('New password again').fill(SECOND)
  await submit.click()
  const refusal = await sheet.getByRole('alert').innerText()
  check('a wrong current password is refused', refusal === 'Your current password is not right', refusal)
  await page.screenshot({ path: join(OUT, 'phone-change-dark.png') })
  await sheet.getByLabel('Current password').fill(FIRST)
  await submit.click()
  await page.getByRole('dialog', { name: 'Password changed' }).waitFor()
  check(
    'after changing it, only the new password logs in',
    (await loginStatus(FIRST)) === 401 && (await loginStatus(SECOND)) === 200,
    `${await loginStatus(FIRST)}, ${await loginStatus(SECOND)}`,
  )
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).last().click()
  await page.getByRole('button', { name: 'Account' }).click()
  check(
    'a player is not offered the Players page',
    (await page.getByRole('menuitem', { name: 'Players' }).count()) === 0,
    'offered',
  )
  await page.getByRole('menuitem', { name: 'Log out' }).click()

  // 2. The admin creates a code.
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const adminPage = await desktop.newPage()
  const admin = adminCredentials()
  await logIn(adminPage, admin.username, admin.password)
  await adminPage.getByRole('button', { name: 'Account' }).click()
  await adminPage.getByRole('menuitem', { name: 'Log out' }).waitFor()
  check(
    'the admin is not offered to change their password',
    (await adminPage.getByRole('menuitem', { name: 'Change my password' }).count()) === 0,
    'offered',
  )
  await adminPage.keyboard.press('Escape')
  await adminPage.getByRole('link', { name: 'Players' }).click()
  await adminPage.getByLabel('Find a player').fill(admin.username)
  await adminPage
    .getByRole('list', { name: 'Players' })
    .getByRole('listitem')
    .filter({ hasText: /Admin$/ })
    .first()
    .getByRole('button')
    .click()
  const adminSheet = adminPage.getByRole('dialog', { name: admin.username })
  await adminSheet.getByText('.env').waitFor()
  check(
    'the admin’s own sheet offers no reset code',
    (await adminSheet.getByRole('button', { name: 'Create a reset code' }).count()) === 0,
    await adminSheet.innerText(),
  )
  await adminPage.screenshot({ path: join(OUT, 'desktop-admin.png') })
  await adminPage.keyboard.press('Escape')
  const own = await (await desktop.request.get(`${BASE}/api/users/me`)).json()
  const refusals = [
    await desktop.request.post(`${BASE}/api/admin/users/${own.id}/password-reset-code`),
    await desktop.request.put(`${BASE}/api/users/me/password`, {
      data: { currentPassword: admin.password, newPassword: `${admin.password}-new` },
    }),
  ].map((response) => response.status())
  check('the backend refuses both as well', refusals.join() === '409,409', refusals.join())
  await adminPage.getByLabel('Find a player').fill(USERNAME.toUpperCase())
  const rows = adminPage.getByRole('list', { name: 'Players' }).getByRole('listitem')
  check('the admin finds the player by name', (await rows.count()) === 1, await rows.count())
  await adminPage.screenshot({ path: join(OUT, 'desktop-players.png') })
  await rows.getByRole('button').click()
  await adminPage.getByRole('button', { name: 'Create a reset code' }).click()
  const codeSheet = adminPage.getByRole('dialog', { name: `Reset code for ${USERNAME}` })
  await codeSheet.waitFor()
  const code = (await codeSheet.innerText()).match(/[A-Z2-9]{4}-[A-Z2-9]{4}/)?.[0] ?? ''
  check('the admin gets a code to pass on', code !== '', await codeSheet.innerText())
  await adminPage.screenshot({ path: join(OUT, 'desktop-code.png') })

  // 3. The player uses it.
  const useCode = async (typed, password) => {
    await page.getByRole('link', { name: 'Forgot your password?' }).click()
    await page.getByRole('heading', { name: 'Forgot your password?' }).waitFor()
    await page.getByLabel('Username').fill(USERNAME)
    await page.getByLabel('Reset code').fill(typed)
    await page.getByLabel('New password', { exact: true }).fill(password)
    await page.getByLabel('New password again').fill(password)
  }
  await useCode('AAAA-2222', THIRD)
  await page.getByLabel('New password again').fill('another-password')
  check(
    'two different new passwords cannot be sent here either',
    await page.getByRole('button', { name: 'Save and log in' }).isDisabled(),
    'enabled',
  )
  await page.getByLabel('New password again').fill(THIRD)
  await page.getByRole('button', { name: 'Save and log in' }).click()
  const wrong = await page.getByRole('alert').innerText()
  check(
    'a wrong code is refused and changes nothing',
    wrong.includes('the code is not right') && (await loginStatus(SECOND)) === 200,
    wrong,
  )
  await page.getByRole('link', { name: 'Back to log in' }).click()
  await useCode(code.toLowerCase().replace('-', ''), THIRD)
  await page.screenshot({ path: join(OUT, 'phone-forgot-dark.png'), fullPage: true })
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  check('the page fits a phone, whatever the length of the arcade’s name', width <= 390, width)
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  check('the code (typed in lower case, without the dash) logs the player in', true)
  check(
    'only the newest password logs in',
    (await loginStatus(SECOND)) === 401 && (await loginStatus(THIRD)) === 200,
    `${await loginStatus(SECOND)}, ${await loginStatus(THIRD)}`,
  )
  await page.getByRole('button', { name: 'Account' }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await useCode(code, 'fourth-password')
  await page.getByRole('button', { name: 'Save and log in' }).click()
  const used = await page.getByRole('alert').innerText()
  check('a used code is refused, and says to ask for a new one', used.includes('Ask the admin'), used)
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const openPage of context.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  await browser.close()
}

process.exit(finish('PASSWORDS E2E', OUT))
