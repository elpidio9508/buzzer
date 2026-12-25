import { canBuzz, members, rounds, teamOf, teams, turnTeam } from './concurso.js'

const $ = id => document.getElementById(id)

export function bindPanel(send) {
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
