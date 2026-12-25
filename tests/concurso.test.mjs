import test from 'node:test'
import assert from 'node:assert/strict'
import { act, assignTeams, lobby, normalizeAnswer } from '../docs/concurso.js'
import { mazos, deal } from '../docs/mazos.js'
const preguntas = [...mazos.familiar, ...mazos.mixto]

function room() {
  const online = ['Ana', 'Bea', 'Leo']
  const state = { hostName: 'Ana', online, scores: online.map(name => ({ name })), show: lobby() }
  assignTeams(state)
  const play = (player, kind, value) => act(state, player, { kind, value, step: state.show.step }, deal)
  return { state, play }
}

test('paneles sin variantes ambiguas, con 100 puntos y fuentes para cada encuesta', () => {
  assert.equal(new Set(preguntas.map(q => q.pregunta)).size, 71)
  for (const { respuestas, fuente, percentages } of preguntas) {
    assert.ok([5, 6].includes(respuestas.length))
    assert.ok(respuestas.every(([, n]) => Number.isInteger(n) && n > 0))
    if (fuente) {
      assert.equal(new URL(fuente.url).protocol, 'https:')
      assert.ok(fuente.entidad && fuente.detalle)
      assert.equal(percentages.length, respuestas.length)
      assert.ok(percentages.every(p => p > 0 && p <= 100))
    }
    assert.equal(respuestas.reduce((sum, a) => sum + a[1], 0), 100)
    const seen = new Map()
    for (const [title, , ...aliases] of respuestas) {
      for (const value of [title, ...aliases]) {
        const key = normalizeAnswer(value)
        assert.ok(key)
        assert.equal(seen.get(key) ?? title, title)
        seen.set(key, title)
      }
    }
  }
  assert.equal(normalizeAnswer(' ¡El Jamón! '), 'jamon')
})

test('solo el presentador puede elegir, no hay repeticiones hasta agotar cada categoría', () => {
  const { state, play } = room()
  assert.equal(play('Bea', 'pack', 'encuestas'), false)
  assert.equal(play('Ana', 'pack', 'otro'), false)
  assert.ok(play('Ana', 'pack', 'encuestas'))
  assert.ok(play('Ana', 'begin'))
  assert.ok(state.deck.every(q => q.fuente))
  assert.equal(play('Ana', 'pack', 'fiesta'), false)
  for (const [pack, cards] of Object.entries(mazos)) {
    const history = []
    const sequence = Array.from({ length: 10 }, () => deal(pack, history, 5))
    for (const hand of sequence) {
      assert.equal(new Set(hand).size, 5)
      assert.ok(hand.every(q => cards.includes(q)))
      if (pack === 'mixto') assert.equal(hand.filter(q => q.fuente).length, 3)
    }
    if (pack !== 'mixto') assert.equal(new Set(sequence.flat().slice(0, cards.length)).size, cards.length)
  }
})

test('equipos, permisos, pulsaciones simultáneas y robo fallido', () => {
  const { state, play } = room()
  assert.equal(play('Bea', 'begin'), false)
  play('Bea', 'switch')
  assert.equal(play('Ana', 'begin'), false)
  play('Bea', 'switch')
  assert.ok(play('Ana', 'begin'))
  assert.equal(new Set(state.deck).size, 5)
  const first = state.show.step
  assert.ok(play('Leo', 'buzz'))
  assert.equal(act(state, 'Bea', { kind: 'buzz', step: first }), false)
  assert.equal(play('Ana', 'guess', 'hola'), false)
  const [title, points, alias] = state.deck[0].respuestas[0]
  assert.ok(play('Leo', 'guess', alias.toUpperCase()))
  assert.equal(state.show.pot, points)
  for (let n = 0; n < 3; n++) {
    assert.equal(play('Bea', 'buzz'), false)
    assert.ok(play('Ana', 'buzz'))
    assert.ok(play('Ana', 'guess', title))
  }
  assert.equal(state.show.stage, 'steal')
  assert.equal(play('Leo', 'buzz'), false)
  assert.ok(play('Bea', 'buzz'))
  assert.ok(play('Bea', 'pass'))
  assert.equal(state.show.stage, 'done')
  assert.deepEqual(state.show.totals, [points, 0])
  assert.equal(play('Bea', 'advance'), false)
  assert.ok(play('Ana', 'advance'))
  assert.equal(state.show.pot, 0)
})
