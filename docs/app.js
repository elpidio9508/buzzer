import { initial, press, next, reset, cleanName, register, setHostName } from './queue.js?v=3'
import { lobby, assignTeams, act, categories } from './concurso.js?v=2'
import { bindPanel, drawPanel } from './panel.js?v=2'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const code = (params.get('s') || '').toUpperCase()
const isRoom = /^[A-Z0-9]{6}$/.test(code)
const hostKey = 'host:' + code
const playerKey = 'player:' + code
const hosting = params.has('presentar') && isRoom && !!sessionStorage.getItem(hostKey)
const prefix = 'es-buzzer-v1-'
const address = prefix + code
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
let state = initial()
let name = ''
let peer, link, retry, pending, lastSeen
let ready = false
const clients = new Map()
const preferredName = 'buzzer:presenterName'
let locked = false
let deal

function status(text, connected = false) {
  $('status').textContent = text
  $('status').classList.toggle('live', connected)
}

function notice(text = '') {
  $('notice').textContent = text
  $('notice').hidden = !text
}

function game() {
  $('home').hidden = true
  $('game').hidden = false
  $('host').hidden = !hosting
  $('player').hidden = hosting
  $('editName').hidden = !hosting
  $('role').textContent = name
  render()
  keepAwake()
}

async function keepAwake() {
  if (!document.hidden && !$('game').hidden && navigator.wakeLock) {
    try { await navigator.wakeLock.request('screen') } catch { /* Optional on mobile. */ }
  }
}
document.addEventListener('visibilitychange', keepAwake)

function row(player, values, style) {
  const item = document.createElement('li')
  item.dataset.name = player
  item.className = style
  for (const value of values) {
    const span = document.createElement('span')
    span.textContent = value
    item.append(span)
  }
  return item
}

function render() {
  $('classic').hidden = !!state.show
  $('show').hidden = !state.show
  if (state.show) {
    $('room').textContent = code
    drawPanel(state, hosting ? state.hostName : name, hosting, hosting || ready)
    return
  }
  const { order, cursor, round, scores = [], results = [], closed, hostName, online = [] } = state
  $('rosterBox').hidden = !online.length
  $('online').textContent = online.length
  $('roster').replaceChildren(...online.map(player => {
    const item = document.createElement('li')
    item.dataset.name = player
    item.textContent = player
    if (player === hostName) {
      item.className = 'presenter'
      if (player !== 'Presentador') item.textContent += ' · Presentador'
    }
    return item
  }))
  $('round').textContent = 'Pregunta ' + round
  $('total').textContent = order.length
  $('empty').hidden = !!order.length
  $('board').hidden = !scores.length
  const ranking = [...scores].sort((a, b) => b.points - a.points)
  $('scores').replaceChildren(...ranking.map(({ name: player, points }, index) => {
    const item = row(player, [index + 1, player, points], player === (hosting ? hostName : name) ? 'own' : '')
    if (player === hostName && player !== 'Presentador') item.classList.add('presenter')
    item.dataset.points = points
    item.lastChild.className = points < 0 ? 'negative' : points > 0 ? 'positive' : ''
    return item
  }))
  $('queue').replaceChildren(...order.map((player, index) => {
    const [label, style] = results[index] === 1 ? ['Acertó +1', 'won'] :
      results[index] === -1 ? ['Falló −1', 'lost'] :
      index < cursor ? ['Pasó', 'past'] : closed ? ['Sin turno', 'past'] :
      index === cursor ? ['Responde', 'current'] : ['En espera', '']
    return row(player, [index + 1, player, label], style)
  }))
  if (hosting) {
    $('role').textContent = hostName
    const position = order.indexOf(hostName)
    $('hostBuzz').setAttribute('aria-label', 'Pulsar como ' + hostName)
    $('hostBuzz').classList.toggle('mine', position === cursor)
    $('hostBuzz').textContent = closed ? position === cursor ? '+1' : 'FIN' :
      results[position] === -1 ? '−1' : position >= 0 ? (position + 1) + '.º' : 'PULSA'
    for (const id of ['next', 'correct', 'wrong']) {
      $(id).disabled = locked || closed || !order[cursor]
    }
    $('hostBuzz').disabled = closed || position >= 0
    $('active').textContent = closed ? order[cursor] + ' acertó (+1)' :
      order[cursor] ? 'Responde ' + order[cursor] : 'Esperando pulsaciones…'
    return
  }
  const index = order.indexOf(name)
  $('buzz').disabled = !ready || !!closed || index >= 0 || !!pending
  $('buzz').classList.toggle('mine', ready && index === cursor)
  $('buzz').textContent = !ready ? '…' : closed ? index === cursor ? '+1' : 'FIN' :
    results[index] === -1 ? '−1' : index >= 0 ? (index + 1) + '.º' : pending ? '…' : 'PULSA'
  $('position').textContent = !ready ? 'Conectando con la sala…' :
    closed ? order[cursor] + ' acertó la pregunta' : results[index] === -1 ? 'Has perdido un punto' :
    index < 0 ? pending ? 'Enviando…' : 'Pulsa cuando sepas la respuesta' :
    index === cursor ? '¡Es tu turno!' : index < cursor ? 'Tu turno ha pasado' :
    'Tu posición en la cola es la ' + (index + 1) + '.ª'
}

function sendState(conn) {
  // Las soluciones de las rondas se quedan en la pestaña que organiza la partida.
  const { deck, history, ...visible } = state
  if (conn.open) conn.send({ type: 'state', state: visible, name: conn.player })
}

function broadcast() {
  state.online = [state.hostName, ...Array.from(clients.values(), conn => conn.player)]
  if (state.show) assignTeams(state)
  sessionStorage.setItem(hostKey, JSON.stringify(state))
  render()
  for (const conn of clients.values()) sendState(conn)
}

bindPanel(async (kind, value) => {
  if (!state.show) return
  const action = { type: 'show', kind, value, step: state.show.step }
  if (hosting) {
    if (kind === 'begin' && !deal) {
      try {
        deal = (await import('./mazos.js')).deal
        notice()
      } catch {
        return notice('No se pudieron cargar las preguntas. Comprueba tu conexión y vuelve a empezar.')
      }
    }
    if (act(state, state.hostName, action, deal)) broadcast()
  } else if (ready && link?.open) {
    link.send(action)
    if (kind === 'buzz') $('race').disabled = true
    if (kind === 'guess') $('sendGuess').disabled = true
  }
})

function accept(conn) {
  const remove = () => {
    if (clients.get(conn.idKey) === conn) {
      clients.delete(conn.idKey)
      broadcast()
    }
  }
  conn.on('close', remove)
  conn.on('error', remove)
  conn.on('open', () => {
    const player = cleanName(conn.metadata?.name)
    const key = player.toLocaleLowerCase('es')
    if (!player || !conn.metadata?.token) return conn.close()
    const previous = clients.get(key)
    if (key === state.hostName.toLocaleLowerCase('es') || (previous && previous.metadata.token !== conn.metadata.token)) {
      conn.send({ type: 'taken' })
      setTimeout(() => conn.close(), 800)
      return
    }
    conn.player = register(state, player).name
    conn.idKey = key
    clients.set(key, conn)
    previous?.close()
    broadcast()
    conn.on('data', msg => {
      if (clients.get(key) !== conn) return
      if (msg?.type === 'ping') return conn.send({ type: 'pong' })
      if (state.show) {
        if (msg?.type === 'show' && act(state, conn.player, msg)) broadcast()
        else sendState(conn)
        return
      }
      if (msg?.type !== 'buzz') return
      if (press(state, conn.player, msg.round)) broadcast()
      else sendState(conn)
    })
  })
}

function showInvite() {
  const url = new URL('?s=' + code, location.href).href
  $('invite').href = url
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  $('qr').innerHTML = qr.createSvgTag({ scalable: true, margin: 8, alt: 'QR para unirse' })
  $('invite').onclick = async event => {
    event.preventDefault()
    try {
      await navigator.clipboard.writeText(url)
      $('invite').textContent = '¡Copiado!'
      setTimeout(() => $('invite').textContent = 'Copiar enlace', 1800)
    } catch { window.prompt('Copia este enlace para los jugadores', url) }
  }
}

function startHost() {
  state = { ...initial(), ...JSON.parse(sessionStorage.getItem(hostKey)) }
  for (const player of state.order) register(state, player)
  setHostName(state, state.hostName || 'Presentador')
  $('room').textContent = code
  game()
  broadcast()
  $('editName').onclick = () => {
    $('hostName').value = state.hostName
    $('nameError').textContent = ''
    $('nameDialog').showModal()
    $('hostName').select()
  }
  $('cancelName').onclick = () => $('nameDialog').close()
  $('editHost').onsubmit = event => {
    event.preventDefault()
    const value = cleanName($('hostName').value)
    const previous = state.hostName
    if (!setHostName(state, value)) {
      $('nameError').textContent = value ? 'Ya hay un jugador con ese nombre.' : 'Escribe tu nombre.'
      return
    }
    if (state.show?.active === previous) state.show.active = value
    localStorage.setItem(preferredName, value)
    $('nameDialog').close()
    broadcast()
  }
  for (const [id, points] of [['correct', 1], ['wrong', -1], ['next', 0]]) {
    $(id).onclick = () => {
      if (locked || !next(state, points)) return
      locked = true
      broadcast()
      // Un doble toque no debe puntuar al siguiente jugador.
      setTimeout(() => { locked = false; render() }, 400)
    }
  }
  const hostBuzz = () => { if (press(state, state.hostName, state.round)) broadcast() }
  $('hostBuzz').onpointerdown = e => { if (e.button === 0) hostBuzz() }
  $('hostBuzz').onclick = hostBuzz
  $('reset').onclick = () => { reset(state); broadcast() }
  connect()
}

function connect() {
  clearTimeout(retry)
  status('Conectando…')
  const instance = new Peer(hosting ? address : prefix + crypto.randomUUID(), { secure: true })
  peer = instance
  instance.on('open', () => {
    if (peer !== instance) return
    notice()
    if (hosting) {
      status('Sala abierta', true)
      showInvite()
    } else if (!link) joinRoom()
  })
  if (hosting) instance.on('connection', accept)
  instance.on('disconnected', () => {
    if (peer !== instance) return
    if (hosting || !ready) status('Reconectando…')
    clearTimeout(retry)
    retry = setTimeout(() => {
      if (instance.destroyed) connect()
      else if (instance.disconnected) instance.reconnect()
    }, 2000)
  })
  instance.on('error', error => {
    if (peer !== instance) return
    if (error.type === 'peer-unavailable' && !hosting && !ready) return retryPlayer()
    if (error.type === 'webrtc' && hosting) return
    if (!hosting && ready && link?.open) return
    notice(error.type === 'unavailable-id' ? 'Recuperando la sala…' :
      'No hay conexión con el servicio. Reintentando…')
    if (instance.destroyed || error.type === 'unavailable-id') {
      clearTimeout(retry)
      retry = setTimeout(connect, 3000)
    }
  })
}

let reconnectTimer, handshakeTimer
function retryPlayer() {
  clearTimeout(handshakeTimer)
  clearTimeout(reconnectTimer)
  const old = link
  link = null
  old?.close()
  pending = null
  ready = false
  render()
  status('Reconectando…')
  notice('Buscando la sala ' + code + '. Comprueba el código y que el presentador siga conectado.')
  reconnectTimer = setTimeout(joinRoom, 2500)
}

function joinRoom() {
  if (!peer.open || link || !name) return
  const { token } = JSON.parse(localStorage.getItem(playerKey))
  const conn = peer.connect(address, { reliable: true, metadata: { name, token } })
  link = conn
  handshakeTimer = setTimeout(retryPlayer, 12000)
  const closed = () => { if (link === conn) retryPlayer() }
  conn.on('close', closed)
  conn.on('error', closed)
  conn.on('data', msg => {
    if (conn !== link) return
    lastSeen = Date.now()
    if (msg?.type === 'taken') {
      localStorage.removeItem(playerKey)
      location.replace('?s=' + code + '&ocupado')
      return
    }
    if (msg?.type !== 'state') return
    clearTimeout(handshakeTimer)
    ready = true
    if (msg.name) $('role').textContent = name = msg.name
    state = msg.state
    if (pending && (pending !== state.round || state.order.includes(name))) pending = null
    status('Sala ' + code, true)
    notice()
    render()
  })
}

function startPlayer(identity) {
  name = identity.name
  localStorage.setItem(playerKey, JSON.stringify(identity))
  game()
  connect()
  setInterval(() => {
    if (!ready) return
    if (!link?.open || Date.now() - lastSeen > 15000) retryPlayer()
    else link.send({ type: 'ping' })
  }, 4000)
}

function buzz() {
  if ($('buzz').disabled || !ready || !link?.open) return
  pending = state.round
  link.send({ type: 'buzz', round: pending })
  render()
  navigator.vibrate?.(30)
}
$('buzz').onpointerdown = e => { if (e.button === 0) buzz() }
$('buzz').onclick = buzz
$('createName').value = localStorage.getItem(preferredName) || ''
$('hostOption').onsubmit = event => {
  event.preventDefault()
  const chosen = cleanName($('createName').value)
  setHostName(state, chosen || 'Presentador')
  if (event.submitter === $('createShow')) {
    state.show = lobby()
    const pack = params.get('mazo')
    if (Object.hasOwn(categories, pack)) state.show.pack = pack
  }
  localStorage.setItem(preferredName, chosen)
  const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => alphabet[b % alphabet.length]).join('')
  sessionStorage.setItem('host:' + id, JSON.stringify(state))
  location.assign('?s=' + id + '&presentar')
}
$('form').onsubmit = e => {
  e.preventDefault()
  if (!isRoom) {
    const input = $('code').value.trim().toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(input)) return notice('Escribe los seis caracteres del código.')
    location.assign('?s=' + input)
  } else {
    const player = cleanName($('name').value)
    if (!player) return notice('Escribe tu nombre para jugar.')
    startPlayer({ name: player, token: crypto.randomUUID() })
  }
}

if (!isRoom && params.get('modo') === 'mayoria') {
  $('title').textContent = 'La Mayoría'
  $('create').remove()
  $('hostOption').style.marginBottom = '26px'
  $('form').before($('hostOption'))
  $('hostOption').querySelector('.divider').textContent = 'Cinco rondas con tu buzzer'
  $('createShow').querySelector('strong').textContent = 'Crear partida'
  $('createShow').querySelector('small').textContent = 'Dos equipos · Humor y encuestas'
}
if (hosting) startHost()
else if (isRoom) {
  $('title').textContent = 'Sala ' + code
  $('hostOption').hidden = $('codeLabel').hidden = $('code').hidden = true
  $('code').required = false
  $('nameLabel').hidden = $('name').hidden = false
  $('name').required = true
  const saved = localStorage.getItem(playerKey)
  if (saved) startPlayer(JSON.parse(saved))
  else if (params.has('ocupado')) notice('Ese nombre ya está en uso. Elige otro.')
}
window.addEventListener('pagehide', () => peer?.destroy())
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
