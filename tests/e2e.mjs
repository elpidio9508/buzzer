import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const baseURL = process.argv[2]
assert.ok(baseURL, 'Uso: node tests/e2e.mjs <baseURL>')
await mkdir('.tmp', { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge' })
const errors = []
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
const names = Array.from({ length: 10 }, (_, i) => `Jugador ${i + 1}`)

async function openPage(label, url, options = {}) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(30_000)
  page.on('pageerror', error => errors.push(`${label}: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') console.warn(label, message.text())
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return page
}

async function expectQueue(page, order, current) {
  await page.waitForFunction(({ order, current }) => {
    const items = [...document.querySelectorAll('#queue li')]
    return items.length === order.length && items.every((item, i) =>
      item.dataset.name === order[i] && item.classList.contains('current') === (i === current)
    )
  }, { order, current }, { timeout: 15_000 })
}

async function expectScores(page, scores) {
  await page.waitForFunction(expected => {
    const items = [...document.querySelectorAll('#scores li')]
    return expected.every(([name, points]) =>
      items.some(item => item.dataset.name === name && item.dataset.points === String(points))
    )
  }, scores, { timeout: 15_000 })
}

const ready = page => page.locator('#buzz:enabled').waitFor()
const shot = (page, name) => page.screenshot({ path: `.tmp/${name}.png`, fullPage: true })

try {
  const host = await openPage('Presentador', baseURL)
  await host.locator('#createName').fill('María')
  await host.locator('#create').click()
  const invite = host.locator('#invite[href]:not([href=""]):not([href="#"])')
  await invite.waitFor({ state: 'attached' })
  const url = await invite.evaluate(link => link.href)
  assert.match(await host.locator('#role').innerText(), /María/)
  await shot(host, 'host')
  await host.setViewportSize({ width: 375, height: 812 })
  const rect = await host.locator('#hostBuzz').boundingBox()
  assert.ok(rect.width >= 240 && rect.height >= 240 && rect.y + rect.height < 812)
  await shot(host, 'host-ready')
  await host.setViewportSize({ width: 1280, height: 800 })
  console.log('Sala creada')
  const players = await Promise.all(names.map(async name => {
    const page = await openPage(name, url, mobile)
    await page.locator('#name').fill(name)
    await page.locator('#join').tap()
    await ready(page)
    return page
  }))
  const all = [host, ...players]
  const initialScores = ['María', ...names].map(name => [name, 0])
  await Promise.all(all.map(page => expectScores(page, initialScores)))
  const roster = page => page.locator('#roster li').evaluateAll(items => items.map(item => item.dataset.name).sort())
  for (const page of all) assert.deepEqual(await roster(page), ['María', ...names].sort())
  console.log('10 móviles conectados')
  await shot(players[0], 'buzzer')

  // El primer jugador toca dos veces. El resto compite por los puestos libres.
  const button = players[0].locator('#buzz')
  await button.scrollIntoViewIfNeeded()
  const { x, y, width, height } = await button.boundingBox()
  for (let i = 0; i < 2; i++) {
    await players[0].touchscreen.tap(x + width / 2, y + height / 2)
  }
  await expectQueue(host, [names[0]], 0)
  await Promise.all(players.slice(1).map(page => page.locator('#buzz').tap()))
  await host.locator('#queue li').nth(9).waitFor({ state: 'attached' })
  const order = await host.locator('#queue li').evaluateAll(items => items.map(item => item.dataset.name))
  assert.deepEqual([...order].sort(), [...names].sort())
  assert.equal(order[0], names[0])
  await Promise.all(all.map(page => expectQueue(page, order, 0)))
  await Promise.all(players.map(page => page.locator('#buzz:disabled').waitFor()))
  console.log('Orden compartido sin duplicados', order)
  await host.locator('#next').click()
  await Promise.all(all.map(page => expectQueue(page, order, 1)))
  await shot(host, 'queue')
  const second = players[names.indexOf(order[1])]
  await second.reload({ waitUntil: 'domcontentloaded' })
  await expectQueue(second, order, 1)
  await second.locator('#buzz:disabled').waitFor()
  await shot(second, 'turn')
  console.log('Turno conservado tras recargar')

  await host.locator('#reset').click()
  await Promise.all(players.map(ready))
  await Promise.all(all.map(page => expectQueue(page, [], -1)))
  await second.locator('#buzz').tap()
  await Promise.all(all.map(page => expectQueue(page, [order[1]], 0)))
  console.log('Nueva pregunta sincronizada en las 11 sesiones')

  const rebound = [order[1], order[0]]
  await players[0].locator('#buzz').tap()
  await expectQueue(host, rebound, 0)
  await host.locator('#wrong').click()
  await Promise.all(all.map(page => expectQueue(page, rebound, 1)))
  await Promise.all(all.map(page => expectScores(page, [[order[1], -1], [order[0], 0]])))
  console.log('Fallo desde cero y rebote al siguiente jugador')

  const scores = [[order[1], -1], [order[0], 1]]
  await host.locator('#correct').click()
  await Promise.all(all.map(page => expectScores(page, scores)))
  await Promise.all(all.map(page => page.locator('#queue li.current').waitFor({ state: 'detached' })))
  await Promise.all(players.map(page => page.locator('#buzz:disabled').waitFor()))
  await host.locator('#hostBuzz:disabled').waitFor()
  await shot(host, 'scored')
  console.log('Acierto y cierre de pregunta en las 11 sesiones')

  await host.reload({ waitUntil: 'domcontentloaded' })
  await invite.waitFor({ state: 'attached' })
  assert.equal(await invite.evaluate(link => link.href), url)
  assert.match(await host.locator('#role').innerText(), /María/)
  await expectScores(host, [...scores, ['María', 0]])
  await host.locator('#reset').click()
  await Promise.all(players.map(ready))
  await Promise.all(all.map(page => expectQueue(page, [], -1)))
  await Promise.all(all.map(page => expectScores(page, scores)))
  await host.locator('#hostBuzz').click()
  await Promise.all(all.map(page => expectQueue(page, ['María'], 0)))
  console.log('Marcador conservado tras recargar y reiniciar. Presentador en turno desde su ventana')

  await host.locator('#correct').click()
  await Promise.all(all.map(page => expectScores(page, [['María', 1]])))
  await host.locator('#editName').click()
  await host.locator('#hostName').fill('María José')
  await host.locator('#saveName').click()
  await Promise.all(all.map(async page => {
    await expectQueue(page, ['María José'], -1)
    await expectScores(page, [...scores, ['María José', 1]])
    const listed = await page.locator('#scores li').evaluateAll(items => items.map(item => item.dataset.name))
    assert.deepEqual(listed.sort(), ['María José', ...names].sort())
    assert.deepEqual(await roster(page), ['María José', ...names].sort())
  }))
  assert.match(await host.locator('#role').innerText(), /María José/)
  await shot(host, 'named')
  await players[0].close()
  await host.waitForFunction(() => document.querySelectorAll('#roster li').length === 10)
  assert.deepEqual(await roster(host), ['María José', ...names.slice(1)].sort())
  await expectScores(host, scores)
  await host.setViewportSize({ width: 375, height: 812 })
  await shot(host, 'host-mobile')
  assert.deepEqual(errors, [])
  console.log('Nombre actualizado en las 11 sesiones sin duplicar la puntuación del presentador')
} catch (error) {
  const pages = browser.contexts().flatMap(context => context.pages())
  await Promise.allSettled(pages.map(async (page, i) => {
    console.error(i, await page.locator('body').innerText({ timeout: 1500 }))
    await shot(page, `error-${i}`)
  }))
  console.error(errors)
  throw error
} finally {
  await browser.close()
}
