import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, press, next, reset, cleanName } from '../docs/queue.js'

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
  assert.deepEqual(state, { round: 1, order: names, cursor: 1 })
  assert.deepEqual(initial(), { round: 1, order: [], cursor: 0 })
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
  assert.deepEqual(state, { round: 2, order: [], cursor: 0 })
  assert.equal(press(state, 'A', 2), true)
})
