import { preguntas } from './preguntas.js'
import { fiesta } from './fiesta.js'
import { navidad } from './navidad.js'
import { citas } from './citas.js'
import { manias } from './manias.js'

// Método de restos mayores. Los porcentajes originales se conservan por separado.
function panel({ pregunta, fuente, respuestas }) {
  const percentages = respuestas.map(row => row[1])
  const total = percentages.reduce((sum, value) => sum + value, 0)
  const weights = percentages.map(value => 100 * value / total)
  const points = weights.map(Math.floor)
  const spare = 100 - points.reduce((sum, value) => sum + value, 0)
  const byRemainder = weights.map((value, i) => ({ i, fraction: value - points[i] }))
    .sort((a, b) => b.fraction - a.fraction)
  for (const { i } of byRemainder.slice(0, spare)) points[i]++
  return {
    pregunta, fuente, percentages,
    respuestas: respuestas.map(([title, , ...aliases], i) => [title, points[i], ...aliases])
  }
}

export const encuestas = [...navidad, ...citas, ...manias].map(panel)
export const mazos = { familiar: preguntas, fiesta, encuestas, mixto: [...fiesta, ...encuestas] }

export function deal(pack, history, count) {
  const drawn = []
  for (let i = 0; i < count; i++) {
    const category = pack === 'mixto' ? (i === 0 || i === 3 ? 'fiesta' : 'encuestas') : pack
    const pool = mazos[category].filter(card => !drawn.includes(card))
    const unseen = pool.filter(card => !history.includes(card.pregunta))
    if (!unseen.length) {
      // Al agotar una categoría, empieza otro ciclo sin repetir dentro de la partida.
      for (let j = history.length - 1; j >= 0; j--) {
        if (pool.some(card => card.pregunta === history[j])) history.splice(j, 1)
      }
    }
    const choices = unseen.length ? unseen : pool
    const opener = (category === 'fiesta' || category === 'encuestas') && !history.length
    const card = opener ? choices[0] : choices[Math.floor(Math.random() * choices.length)]
    drawn.push(card)
    history.push(card.pregunta)
  }
  return drawn
}
