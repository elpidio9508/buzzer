export function initial() {
  return { round: 1, order: [], cursor: 0, scores: [], results: [], closed: false }
}

export function register(state, name) {
  const key = name.toLocaleLowerCase('es')
  const existing = state.scores.find(entry => entry.name.toLocaleLowerCase('es') === key)
  if (existing) return existing
  const entry = { name, points: 0 }
  state.scores.push(entry)
  return entry
}

export function cleanName(input) {
  if (typeof input !== 'string') return ''
  const name = input.normalize('NFC').trim().replace(/\s+/gu, ' ')
  return name.length <= 20 && !/\p{Cc}/u.test(name) ? name : ''
}

export function setHostName(state, input) {
  const name = cleanName(input)
  if (!name) return false
  const previous = state.hostName || 'Presentador'
  const key = name.toLocaleLowerCase('es')
  if (state.scores.some(entry => entry.name !== previous && entry.name.toLocaleLowerCase('es') === key)) return false
  register(state, previous).name = name
  state.order = state.order.map(player => player === previous ? name : player)
  state.hostName = name
  return true
}

export function press(state, name, round) {
  if (state.closed || round !== state.round) return false
  const clean = cleanName(name)
  if (!clean) return false
  const player = register(state, clean).name
  if (state.order.includes(player)) return false
  state.order.push(player)
  return true
}

export function next(state, points = 0) {
  const name = state.order[state.cursor]
  if (state.closed || !name || ![-1, 0, 1].includes(points)) return false
  register(state, name).points += points
  state.results[state.cursor] = points
  if (points === 1) state.closed = true
  else state.cursor++
  return true
}

export function reset(state) {
  state.round++
  state.order = []
  state.cursor = 0
  state.results = []
  state.closed = false
}
