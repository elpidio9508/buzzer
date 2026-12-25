import { canBuzz, members, rounds, teamOf, teams, turnTeam, categories } from './concurso.js?v=2'

const $ = id => document.getElementById(id)

export function bindPanel(send) {
  for (const [value, label] of Object.entries(categories)) $('pack').add(new Option(label, value))
  $('pack').onchange = () => send('pack', $('pack').value)
  for (const [id, kind] of Object.entries({
    switchTeam: 'switch', begin: 'begin', pass: 'pass', advance: 'advance', again: 'again'
  })) $(id).onclick = () => send(kind)
  $('race').onpointerdown = event => {
    if (event.button === 0 && !$('race').disabled) send('buzz')
  }
  $('race').onclick = () => { if (!$('race').disabled) send('buzz') }
  $('answer').onsubmit = event => {
    event.preventDefault()
    const text = $('guess').value.trim()
    if (text) send('guess', text)
  }
}

export function drawPanel(state, player, host, connected) {
  const game = state.show
  const lobby = game.stage === 'lobby'
  const final = game.stage === 'final'
  const ended = final || game.stage === 'done'
  const mine = teamOf(state, player)
  const active = turnTeam(game)
  $('role').textContent = player
  $('round').textContent = lobby ? 'Sala ' + $('room').textContent : 'Ronda ' + game.number + ' de ' + rounds
  $('lobby').hidden = !lobby
  $('stage').hidden = lobby
  $('keepOpen').hidden = !host || !lobby
  $('shareShow').hidden = !host || !lobby
  if (host && !$('shareShow').firstChild) $('shareShow').append(document.querySelector('.sharing'))
  for (const t of [0, 1]) {
    const players = members(state, t)
    $('score' + t).textContent = game.totals[t]
    $('team' + t).classList.toggle('playing', !ended && !lobby && active === t)
    $('members' + t).textContent = players.map(p => p === player ? p + ' (tú)' : p).join(' · ') || 'Sin jugadores'
  }
  if (lobby) {
    const pack = game.pack || 'familiar'
    $('pack').value = pack
    $('pack').disabled = !host
    $('packInfo').textContent = ({
      mixto: 'Tres encuestas reales y dos preguntas de humor con puntos simulados.',
      encuestas: 'Resultados publicados. Al cerrar cada ronda veréis la fuente y los porcentajes.',
      fiesta: 'Citas, meteduras de pata y sobremesas incómodas. Puntos simulados.',
      familiar: 'Preguntas para todas las edades. Puntos simulados.'
    })[pack]
    const valid = members(state, 0).length && members(state, 1).length
    $('switchTeam').textContent = 'Cambiar a ' + teams[1 - mine]
    $('switchTeam').disabled = !connected
    $('begin').hidden = !host
    $('begin').disabled = !valid
    $('waiting').textContent = !valid ? 'Hace falta un jugador en cada equipo.' :
      host ? 'Cuando estéis todos, empieza la partida.' : 'Esperando a que ' + state.hostName + ' empiece.'
    return
  }

  $('final').hidden = !final
  if (final) {
    const [a, b] = game.totals
    $('final').textContent = a === b ? '¡Empate!' : '¡Gana ' + teams[Number(b > a)] + '!'
  }
  $('question').textContent = game.question
  $('origin').textContent = game.survey ? 'Encuesta real · Puntos adaptados' : 'Puntos simulados'
  $('source').hidden = !ended || !game.source
  if (ended && game.source) {
    $('sourceLink').textContent = 'Ver encuesta · ' + game.source.entidad + ' ↗'
    $('sourceLink').href = game.source.url
    $('method').textContent = game.source.detalle
  } else {
    $('sourceLink').removeAttribute('href')
    $('sourceLink').textContent = $('method').textContent = ''
  }
  $('pot').textContent = game.pot
  $('control').textContent = ended ? 'Fin de ronda' : active === null ? 'Duelo' :
    (game.stage === 'steal' ? 'Robo · ' : 'Turno · ') + teams[active]
  $('strikes').textContent = '✕ '.repeat(game.strikes) + '○ '.repeat(3 - game.strikes)
  $('strikes').setAttribute('aria-label', game.strikes + ' fallos de tres')
  $('slots').replaceChildren(...game.slots.map((slot, index) => {
    const card = document.createElement('div')
    card.className = slot ? slot.missed ? 'missed' : 'found' : 'mystery'
    const label = document.createElement('span')
    label.textContent = slot?.title ?? index + 1
    if (slot?.percent != null) {
      const percent = document.createElement('small')
      percent.textContent = slot.percent.toLocaleString('es-ES') + ' %'
      label.append(percent)
    }
    card.append(label)
    if (slot) {
      const points = document.createElement('b')
      points.textContent = slot.points
      card.append(points)
    }
    return card
  }))
  const answering = game.active === player
  $('message').textContent = !connected ? 'Reconectando…' : answering ? '¡Te toca! Escribe una respuesta.' : game.message
  $('race').hidden = !canBuzz(state, player)
  $('race').disabled = !connected || $('race').hidden
  $('race').textContent = game.stage === 'steal' ? 'ROBA' : 'PULSA'
  const newTurn = $('answer').hidden && answering
  $('answer').hidden = !answering
  $('sendGuess').disabled = !connected
  if (newTurn) {
    $('guess').value = ''
    $('guess').focus({ preventScroll: true })
  }
  const abandoned = active !== null && !members(state, active).length
  $('pass').hidden = ended || !(answering || (host && (game.active || abandoned)))
  $('pass').disabled = !connected
  $('pass').textContent = game.stage === 'steal' ? 'Renunciar al robo' : 'Pasar y contar fallo'
  $('advance').hidden = !host || game.stage !== 'done'
  $('again').hidden = !host || !final
}
