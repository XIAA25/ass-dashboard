// Shared helpers of the end-to-end tests: checks that keep going after a failure, the JSON report, the admin
// credentials from the stack's .env, and logging in through the real login screen.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const BASE = process.env.BASE_URL ?? 'http://localhost'
export const RUN = Date.now().toString(36).slice(-5)

export function outDir(name) {
  const dir = join(here, 'out', name)
  mkdirSync(dir, { recursive: true })
  return dir
}

const results = []

export function check(description, condition, detail = '') {
  results.push({ description, passed: Boolean(condition), detail: condition ? '' : String(detail) })
  console.log(`  [${condition ? 'PASS' : 'FAIL'}] ${description}${condition ? '' : `  -> ${detail}`}`)
  return Boolean(condition)
}

/** Writes the report and returns the process exit code. */
export function finish(name, dir) {
  const failed = results.filter((result) => !result.passed)
  writeFileSync(join(dir, 'report.json'), JSON.stringify({ run: RUN, base: BASE, results }, null, 2))
  console.log(`\n== ${results.length - failed.length}/${results.length} checks passed`)
  console.log(`${name}:`, failed.length === 0 ? 'PASSED' : 'FAILED')
  return failed.length === 0 ? 0 : 1
}

export function adminCredentials() {
  const env = Object.fromEntries(
    readFileSync(join(here, '..', '..', '.env'), 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
  )
  return { username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD }
}

export async function logIn(page, username, password) {
  await page.goto(`${BASE}/login`)
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'))
}

/** Opens an admin page from the sidebar (a wide window; on phones the pages are on the Account page). */
export async function openAdminPage(page, name) {
  await page.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name, exact: true }).click()
}

/** Opens a tab of the admin's settings. */
export async function openSettings(page, tab) {
  await openAdminPage(page, 'Settings')
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('link', { name: tab, exact: true })
    .click()
  await page.getByRole('region', { name: tab, exact: true }).waitFor()
}

/** Opens the Account page: at the foot of the sidebar under the player's name, or last in a phone's bar. */
export async function openAccount(page) {
  await page.locator('a[href="/account"]:visible').click()
  await page.getByRole('list', { name: 'Account' }).waitFor()
}

/** A line of the Account page ("Theme", "Meta-game", "Discord messages", "Change my password"). */
export const accountLine = (page, title) =>
  page.getByRole('list', { name: 'Account' }).getByRole('button', { name: new RegExp(`^${title}`) })

export async function logOut(page) {
  await openAccount(page)
  await page.getByRole('button', { name: 'Log out' }).click()
  await page.waitForURL('**/login')
}

export const css = (locator, property) =>
  locator.evaluate((element, name) => getComputedStyle(element)[name], property)
