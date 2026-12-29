import { CATEGORIAS, type Categoria, type Movimiento, type Tope } from '../../lib/tipos'
import { gastado, planDeSalidas, totales } from '../budgets/calculos'

/**
 * Orden y color fijos: cada categoría conserva su color aunque otra no tenga
 * gastos. No incluye "Pago de tarjeta", porque esas compras ya están contadas.
 */
export const REPARTO: { categoria: Categoria; color: string }[] = [
  { categoria: 'Mercado', color: '#257de0' },
  { categoria: 'Gastos mensuales', color: '#f47230' },
  { categoria: 'Gasolina', color: '#00b894' },
  { categoria: 'Servicios', color: '#f2a600' },
  { categoria: 'Otras compras', color: '#ee7fac' },
  { categoria: 'Suscripciones y bancos', color: '#008a17' },
  { categoria: 'Créditos', color: '#6a4ce2' },
  { categoria: 'Gastos anuales', color: '#ec4647' },
]

export function reparto(movs: Movimiento[], mes: string) {
  const partes = REPARTO.map((r) => ({ ...r, valor: gastado(movs, r.categoria, mes) })).filter((r) => r.valor > 0)
  const total = partes.reduce((s, p) => s + p.valor, 0)
  let desde = 0
  return {
    total,
    partes: partes.map((p) => {
      const parte = { ...p, desde, fraccion: p.valor / total }
      desde += parte.fraccion
      return parte
    }),
  }
}

export const diasDelMes = (mes: string) => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate()

/** Lo que ha salido acumulado cada día. Se corta en hoy si el mes está en curso. */
export function acumulado(movs: Movimiento[], mes: string, hoy: string) {
  const ultimo = mes === hoy.slice(0, 7) ? Number(hoy.slice(8)) : mes > hoy.slice(0, 7) ? 0 : diasDelMes(mes)
  const delMes = movs.filter((m) => m.fecha.startsWith(mes))
  return Array.from({ length: ultimo }, (_, i) => {
    const hasta = `${mes}-${String(i + 1).padStart(2, '0')}`
    return totales(delMes.filter((m) => m.fecha <= hasta), mes).salidas
  })
}

export function porMes(movs: Movimiento[], topes: Tope[], anio: string) {
  let ahorrado = 0
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${anio}-${String(i + 1).padStart(2, '0')}`
    const t = totales(movs, mes)
    ahorrado += t.ahorro
    return { mes, ingresos: t.ingresos, salidas: t.salidas, ahorro: t.ahorro, ahorrado, plan: planDeSalidas(topes, CATEGORIAS, mes) }
  })
}
