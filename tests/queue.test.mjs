import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, press, next, reset, cleanName, register, setHostName } from '../docs/queue.js'

test('renombrar al presentador de una sala abierta conserva el turno y los puntos', () => {
  const state = initial()
  press(state, 'Presentador', 1)
  next(state, 1)
  reset(state)
  press(state, 'Leo', 2)
  press(state, 'Presentador', 2)
  next(state, -1)
  assert.equal(setHostName(state, ' leo '), false)
  assert.equal(setHostName(state, '  '), false)
  assert.equal(setHostName(state, '  Lucía '), true)
  assert.equal(state.order[state.cursor], 'Lucía')
  assert.equal(press(state, 'Lucía', 2), false)
  assert.deepEqual(state.scores, [{ name: 'Lucía', points: 1 }, { name: 'Leo', points: -1 }])
})

test('normaliza el apodo y rechaza entradas inválidas', () => {
  assert.equal(cleanName('  Mari\u0301a  \t José '), 'María José')
  assert.equal(cleanName('a'.repeat(20)), 'a'.repeat(20))
  for (const value of ['a'.repeat(21), '\t  ', 'A\0B', null, [], 42]) {
    assert.equal(cleanName(value), '')
    assert.equal(press(initial(), value, 1), false)
  }
})

test('conserva el orden de diez pulsaciones sin duplicados al pasar de turno', () => {
  const state = initial()
  const names = Array.from({ length: 10 }, (_, i) => 'Jugador ' + (10 - i))
  for (const name of names) {
    assert.equal(press(state, name, 1), true)
    assert.equal(press(state, name + ' ', 1), false)
  }
  assert.equal(next(state), true)
  assert.equal(press(state, names[0], 1), false)
  assert.deepEqual(state.order, names)
  assert.equal(state.cursor, 1)
  assert.ok(state.scores.every(entry => entry.points === 0))
  assert.deepEqual(initial().order, [])
})

test('al agotarse la cola, quien pulse después recibe el turno', () => {
  const state = initial()
  assert.equal(next(state), false)
  press(state, 'Ana', 1)
  assert.equal(next(state), true)
  assert.equal(next(state), false)
  assert.equal(press(state, 'Ana', 1), false)
  assert.equal(press(state, 'Mar', 1), true)
  assert.equal(state.order[state.cursor], 'Mar')
})

test('la siguiente pregunta permite repetir y descarta mensajes de otras rondas', () => {
  const state = initial()
  press(state, 'A', 1)
  next(state)
  reset(state)
  assert.equal(press(state, 'B', 1), false)
  assert.equal(press(state, 'C', 3), false)
  assert.deepEqual(state, { ...initial(), round: 2, scores: [{ name: 'A', points: 0 }] })
  assert.equal(press(state, 'A', 2), true)
})

test('solo se puntúa el turno activo y el acierto cierra la pregunta', () => {
  const state = initial()
  assert.equal(next(state, 1), false)
  const ana = register(state, 'Ana')
  const eva = register(state, 'Eva')
  press(state, 'ANA', 1)
  press(state, 'Eva', 1)
  assert.equal(next(state, -1), true)
  assert.equal(ana.points, -1)
  assert.equal(state.order[state.cursor], 'Eva')
  assert.equal(next(state, 1), true)
  assert.equal(next(state, 1), false)
  assert.equal(next(state, -1), false)
  assert.equal(press(state, 'Leo', 1), false)
  assert.equal(eva.points, 1)
  assert.deepEqual(state.results, [-1, 1])
  reset(state)
  assert.deepEqual(state.results, [])
  assert.equal(press(state, 'Ana', 2), true)
  assert.equal(next(state, 1), true)
  assert.equal(ana.points, 0)
  assert.equal(eva.points, 1)
  assert.equal(state.scores.length, 2)
})
