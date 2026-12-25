import test from 'node:test'
import assert from 'node:assert/strict'
import { act, assignTeams, lobby, normalizeAnswer } from '../docs/concurso.js'
import { preguntas } from '../docs/preguntas.js'

function room() {
  const online = ['Ana', 'Bea', 'Leo']
  const state = { hostName: 'Ana', online, scores: online.map(name => ({ name })), show: lobby() }
  assignTeams(state)
  const play = (player, kind, value) => act(state, player, { kind, value, step: state.show.step }, preguntas)
  return { state, play }
}

test('paneles con seis respuestas distintas, sin variantes ambiguas y 100 puntos', () => {
  assert.equal(new Set(preguntas.map(q => q.pregunta)).size, 20)
  for (const { respuestas } of preguntas) {
    assert.equal(respuestas.length, 6)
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
