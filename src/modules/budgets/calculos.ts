import { TARJETA, type Categoria, type Movimiento, type Tope } from '../../lib/tipos'

const delMes = (movs: Movimiento[], mes: string) => movs.filter((m) => m.fecha.startsWith(mes))
const sumar = (movs: Movimiento[]) => movs.reduce((s, m) => s + m.valor, 0)

/** El tope más reciente que ya empezó a regir ese mes, o null si no hay. */
export function topeVigente(topes: Tope[], categoria: Categoria, mes: string): number | null {
  const vigentes = topes.filter((t) => t.categoria === categoria && t.mes <= mes)
  if (!vigentes.length) return null
  return vigentes.reduce((a, b) => (b.mes > a.mes ? b : a)).valor
}

export const gastado = (movs: Movimiento[], categoria: Categoria, mes: string) =>
  sumar(delMes(movs, mes).filter((m) => m.categoria === categoria))

/**
 * Una compra con tarjeta no saca dinero de la cuenta: eso pasa después, al
 * registrar "Pago de tarjeta". Así no se cuenta dos veces.
 */
export function totales(movs: Movimiento[], mes: string) {
  const m = delMes(movs, mes)
  const compraConTarjeta = (x: Movimiento) =>
    x.medio === TARJETA && !['Pago de tarjeta', 'Ingreso', 'Ahorro'].includes(x.categoria)
  return {
    ingresos: sumar(m.filter((x) => x.categoria === 'Ingreso')),
    ahorro: sumar(m.filter((x) => x.categoria === 'Ahorro')),
    tarjeta: sumar(m.filter(compraConTarjeta)),
    salidas: sumar(m.filter((x) => x.categoria !== 'Ingreso' && x.categoria !== 'Ahorro' && !compraConTarjeta(x))),
  }
}

/** "Otras compras" es el tope de la tarjeta, que se paga el mes siguiente. */
const FUERA_DEL_PLAN: Categoria[] = ['Ingreso', 'Ahorro', 'Otras compras']
export function planDeSalidas(topes: Tope[], categorias: readonly Categoria[], mes: string) {
  return categorias
    .filter((c) => !FUERA_DEL_PLAN.includes(c))
    .reduce((s, c) => s + (topeVigente(topes, c, mes) ?? 0), 0)
}

export type Nivel = 'bien' | 'cerca' | 'pasado' | 'neutro'

/** Ingresos, ahorro y deudas son metas por cumplir; el resto son topes. */
const METAS: Categoria[] = ['Ingreso', 'Ahorro', 'Créditos', 'Pago de tarjeta']

export function estado(categoria: Categoria, tope: number | null, real: number): { nivel: Nivel; texto: string } {
  if (tope === null) return { nivel: 'neutro', texto: 'Sin tope' }
  if (METAS.includes(categoria)) {
    if (real >= tope && real > 0) return { nivel: 'bien', texto: '✓ Cumplido' }
    if (tope === 0) return { nivel: 'neutro', texto: 'Nada este mes' }
    return { nivel: 'neutro', texto: real > 0 ? '◐ Parcial' : '○ Pendiente' }
  }
  if (real > tope) return { nivel: 'pasado', texto: '▲ Te pasaste' }
  if (real === 0) return { nivel: 'neutro', texto: tope === 0 ? 'Nada este mes' : 'Sin gastos' }
  if (real >= tope * 0.8) return { nivel: 'cerca', texto: '● Cerca del tope' }
  return { nivel: 'bien', texto: '✓ Vas bien' }
}
