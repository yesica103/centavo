import { pesos } from '../../lib/formato'
import type { Movimiento, MovimientoNuevo, Tope } from '../../lib/tipos'
import { estado, gastado, topeVigente, type Nivel } from '../budgets/calculos'

/** Mensaje que aparece al guardar, con lo que queda en esa categoría. */
export function avisoAlGuardar(m: MovimientoNuevo, movs: Movimiento[], topes: Tope[]): { nivel: Nivel; texto: string } {
  const mes = m.fecha.slice(0, 7)
  const tope = topeVigente(topes, m.categoria, mes)
  if (tope === null) return { nivel: 'neutro', texto: `Guardado en ${m.categoria}.` }
  const real = gastado(movs, m.categoria, mes)
  const { nivel } = estado(m.categoria, tope, real)
  if (nivel === 'pasado') return { nivel, texto: `Guardado. Te pasaste por ${pesos(real - tope)} en ${m.categoria}.` }
  if (m.categoria === 'Ingreso' || m.categoria === 'Ahorro' || real >= tope) {
    return { nivel, texto: `Guardado. Llevas ${pesos(real)} de ${pesos(tope)} en ${m.categoria}.` }
  }
  return { nivel, texto: `Guardado. Te quedan ${pesos(tope - real)} en ${m.categoria}.` }
}
