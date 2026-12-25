export const teams = ['Coral', 'Menta']
export const rounds = 5
export const categories = {
  mixto: 'Sobremesa · 3 encuestas y 2 de fiesta',
  encuestas: 'Solo encuestas reales',
  fiesta: 'Fiesta · Humor incómodo',
  familiar: 'Familiar · Para todos'
}

export function lobby() {
  return { stage: 'lobby', pack: 'mixto', step: 0, number: 0, totals: [0, 0], owner: null, active: null }
}

export function teamOf(state, player) {
  return state.scores.find(entry => entry.name === player)?.team
}

export function members(state, team) {
  return (state.online || []).filter(player => teamOf(state, player) === team)
}

export function assignTeams(state) {
  for (const entry of state.scores) {
    if (entry.team == null) entry.team = Number(members(state, 0).length > members(state, 1).length)
  }
}

export function turnTeam(show) {
  return show.stage === 'steal' ? 1 - show.owner : show.owner
}

export function canBuzz(state, player) {
  const game = state.show
  const team = turnTeam(game)
  return ['play', 'steal'].includes(game.stage) && !game.active && state.online.includes(player) &&
    (team === null || team === teamOf(state, player))
}

function nextQuestion(state) {
  const game = state.show
  const card = state.deck[game.number++]
  Object.assign(game, {
    stage: 'play', question: card.pregunta, slots: card.respuestas.map(() => null),
    survey: !!card.fuente, source: null,
    pot: 0, strikes: 0, owner: null, active: null, message: '¡Pulsa primero para que empiece tu equipo!'
  })
}

export function normalizeAnswer(text) {
  return text.toLocaleLowerCase('es').normalize('NFD').replace(/n\u0303/g, 'ñ')
    .replace(/\p{M}/gu, '').replace(/[^a-zñ0-9]+/g, ' ').trim()
    .replace(/^(el|la|los|las|un|una|unos|unas) /, '')
}

function settle(state, winner) {
  const game = state.show
  game.totals[winner] += game.pot
  game.message = teams[winner] + (game.stage === 'steal' && winner !== game.owner ? ' roba ' : ' se lleva ') + game.pot + ' puntos'
  game.stage = game.number === rounds ? 'final' : 'done'
  const card = state.deck[game.number - 1]
  game.source = card.fuente || null
  game.slots = game.slots.map((slot, i) => ({
    ...(slot || { title: card.respuestas[i][0], points: card.respuestas[i][1], missed: true }),
    percent: card.percentages?.[i] ?? null
  }))
}

function resolve(state, input) {
  const game = state.show
  const answers = state.deck[game.number - 1].respuestas
  const text = normalizeAnswer(input)
  const index = answers.findIndex(([title, , ...aliases]) => [title, ...aliases].some(v => normalizeAnswer(v) === text))
  const player = game.active || teams[turnTeam(game)]
  game.active = null
  if (index >= 0 && !game.slots[index]) {
    const [title, points] = answers[index]
    game.slots[index] = { title, points }
    game.pot += points
    game.message = player + ' acertó · ' + title + ' +' + points
    if (game.stage === 'steal' || game.slots.every(Boolean)) settle(state, turnTeam(game))
  } else if (game.stage === 'steal') {
    settle(state, game.owner)
  } else {
    game.strikes++
    game.message = player + (index >= 0 ? ' repitió una respuesta' : ' falló') + ' · ' + game.strikes + ' de 3'
    if (game.strikes === 3) {
      game.stage = 'steal'
      game.message = '¡Robo! ' + teams[turnTeam(game)] + ' tiene un intento para llevarse el bote.'
    }
  }
}

// El anfitrión decide en orden de llegada. Cada acción pertenece a un único turno.
export function act(state, player, action, deal) {
  const game = state.show
  if (!game || action.step !== game.step || !state.online.includes(player)) return false
  const host = player === state.hostName
  switch (action.kind) {
    case 'pack':
      if (!host || game.stage !== 'lobby' || !Object.hasOwn(categories, action.value)) return false
      game.pack = action.value
      return true
    case 'switch': {
      if (game.stage !== 'lobby') return false
      const entry = state.scores.find(p => p.name === player)
      entry.team = 1 - entry.team
      return true
    }
    case 'begin': {
      if (!host || game.stage !== 'lobby' || !members(state, 0).length || !members(state, 1).length) return false
      state.deck = deal(game.pack || 'familiar', state.history ??= [], rounds)
      nextQuestion(state)
      break
    }
    case 'buzz':
      if (!canBuzz(state, player)) return false
      game.active = player
      game.owner ??= teamOf(state, player)
      game.message = 'Responde ' + player
      break
    case 'guess':
      if (game.active !== player || typeof action.value !== 'string' || !action.value.trim() || action.value.length > 80) return false
      resolve(state, action.value)
      break
    case 'pass':
      if (game.active !== player && !host) return false
      if (!['play', 'steal'].includes(game.stage) || game.owner === null) return false
      resolve(state, '')
      break
    case 'advance':
      if (!host || game.stage !== 'done') return false
      nextQuestion(state)
      break
    case 'again':
      if (!host || game.stage !== 'final') return false
      state.show = { ...lobby(), pack: game.pack || 'familiar', step: game.step + 1 }
      delete state.deck
      return true
    default: return false
  }
  game.step++
  return true
}
