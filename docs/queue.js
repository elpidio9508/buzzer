export function initial() {
  return { round: 1, order: [], cursor: 0 }
}

export function cleanName(input) {
  if (typeof input !== 'string') return ''
  const name = input.normalize('NFC').trim().replace(/\s+/gu, ' ')
  return name.length <= 20 && !/\p{Cc}/u.test(name) ? name : ''
}

export function press(state, name, round) {
  if (round !== state.round) return false
  const player = cleanName(name)
  if (!player || state.order.includes(player)) return false
  state.order.push(player)
  return true
}

export function next(state) {
  if (state.cursor >= state.order.length) return false
  state.cursor++
  return true
}

export function reset(state) {
  state.round++
  state.order = []
  state.cursor = 0
}
