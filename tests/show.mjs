import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { mazos } from '../docs/mazos.js'
const preguntas = [...mazos.familiar, ...mazos.mixto]
const pack = process.argv[3] || 'mixto'

const baseURL = process.argv[2]
assert.ok(baseURL, 'Uso: node tests/show.mjs <baseURL>')
await mkdir('.tmp', { recursive: true })
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge' })
const pages = []
const errors = []
const shot = (page, name) => page.screenshot({ path: `.tmp/show-${name}.png`, fullPage: true })

async function mobile(url, name) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  pages.push(page)
  page.setDefaultTimeout(30_000)
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`))
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return page
}

async function expectPoints(selector, points) {
  await Promise.all(pages.map(page => page.waitForFunction(({ selector, points }) => {
    const text = document.querySelector(selector)?.textContent || ''
    return Number(text.match(/\d+/)?.[0]) === points
  }, { selector, points })))
}

async function question() {
  const host = pages[0]
  await host.locator('#race:enabled').waitFor()
  const title = (await host.locator('#question').innerText()).trim()
  await pages[1].waitForFunction(title => document.querySelector('#question')?.innerText.trim() === title, title)
  const entry = preguntas.find(item => item.pregunta === title)
  assert.ok(entry, `Pregunta desconocida: ${title}`)
  return entry.respuestas
}

async function answer(page, text) {
  await page.locator('#race:enabled').tap()
  await page.locator('#guess').fill(text)
  await page.locator('#sendGuess').tap()
  await page.locator('#guess').waitFor({ state: 'hidden' })
}

try {
  const ana = await mobile(new URL('?modo=mayoria&mazo=' + pack, baseURL).href, 'Ana')
  await shot(ana, 'home')
  await ana.locator('#createName').fill('Ana')
  await ana.locator('#createShow').tap()
  const invite = ana.locator('#invite[href]:not([href=""]):not([href="#"])')
  await invite.waitFor({ state: 'attached' })
  const bea = await mobile(await invite.evaluate(link => link.href), 'Bea')
  await bea.locator('#name').fill('Bea')
  await bea.locator('#join').tap()
  await ana.locator('#begin:enabled').waitFor()
  assert.equal(await ana.locator('#pack').inputValue(), pack)
  assert.ok(await bea.locator('#pack').isDisabled())
  await ana.selectOption('#pack', 'familiar')
  await bea.waitForFunction(() => document.getElementById('pack').value === 'familiar')
  await ana.selectOption('#pack', pack)
  await bea.waitForFunction(p => document.getElementById('pack').value === p, pack)
  await shot(ana, 'lobby')
  await ana.locator('#begin').tap()

  const [first, second] = await question()
  assert.equal(await bea.locator('#sourceLink').getAttribute('href'), null)
  await shot(bea, 'board')
  await answer(bea, first[0])
  await expectPoints('#pot', first[1])
  await bea.locator('#race:enabled').waitFor()
  assert.equal(await ana.locator('#race:enabled:visible').count(), 0)
  await shot(bea, 'answer')
  for (const miss of ['Zzuno', 'Zzdos', 'Zztres']) await answer(bea, miss)
  await ana.locator('#race:enabled').waitFor()
  assert.equal(await bea.locator('#race:enabled:visible').count(), 0)
  await answer(ana, second[0])
  let score = first[1] + second[1]
  await expectPoints('#score0', score)
  if (pack === 'encuestas') {
    const survey = mazos.encuestas[0]
    assert.equal(await ana.locator('#sourceLink').getAttribute('href'), survey.fuente.url)
    assert.deepEqual(await bea.locator('#slots small').allTextContents(), survey.percentages.map(n => n.toLocaleString('es-ES') + ' %'))
    await shot(ana, 'survey')
  } else assert.ok(await ana.locator('#source').isHidden())
  console.log('Primer turno, tres fallos y robo sincronizados')

  await ana.reload({ waitUntil: 'domcontentloaded' })
  await expectPoints('#score0', score)
  for (let round = 2; round <= 5; round++) {
    await ana.locator('#advance').tap()
    const choices = await question()
    for (const [label, value] of choices) {
      await answer(ana, label)
      score += value
    }
    await expectPoints('#score0', score)
    console.log(`Ronda ${round} completada, ${score} puntos`)
  }
  await ana.locator('#final:visible, #advance:visible').first().waitFor()
  if (!await ana.locator('#final').isVisible()) await ana.locator('#advance').tap()
  await Promise.all(pages.map(page => page.locator('#final').waitFor()))
  await shot(ana, 'final')
  await ana.locator('#again').tap()
  await ana.locator('#final').waitFor({ state: 'hidden' })
  await ana.locator('#begin:visible, #race:visible').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Final y nueva partida verificados')
} catch (error) {
  await Promise.allSettled(pages.map(async (page, i) => {
    console.error(i, await page.locator('body').innerText({ timeout: 1500 }))
    await shot(page, 'error-' + i)
  }))
  console.error(errors)
  throw error
} finally {
  await browser.close()
}
