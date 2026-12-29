import { CATEGORIAS, MEDIOS, type Categoria, type Medio, type Movimiento, type MovimientoNuevo, type Tope } from '../../lib/tipos'

type Celda = unknown
export interface Hoja {
  sheet: string
  data: Celda[][]
}
export interface Importacion {
  movimientos: MovimientoNuevo[]
  topes: Tope[]
  /** Filas con datos que no se pudieron leer, para que se corrijan en Excel. */
  omitidas: string[]
}

const texto = (c: Celda) => (c === null || c === undefined ? '' : String(c).trim())

function leerFecha(c: Celda): string | null {
  // Excel guarda los días como número contado desde el 30/12/1899.
  const d = c instanceof Date ? c : typeof c === 'number' ? new Date(Date.UTC(1899, 11, 30) + c * 86_400_000) : null
  if (d) return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto(c))
  if (!m) return null
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  const valida = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(valida.getTime()) && valida.toISOString().startsWith(iso) ? iso : null
}

const COLUMNAS = ['Fecha', 'Concepto', 'Categoría', 'Medio de pago', 'Valor']

function leerMovimientos({ sheet, data }: Hoja, salida: Importacion) {
  const inicio = data.findIndex((f) => COLUMNAS.every((c) => f.some((x) => texto(x) === c)))
  if (inicio < 0) return
  const [iFecha, iConcepto, iCategoria, iMedio, iValor] = COLUMNAS.map((c) => data[inicio].findIndex((x) => texto(x) === c))
  data.slice(inicio + 1).forEach((f, i) => {
    if (![iFecha, iConcepto, iCategoria, iMedio, iValor].some((j) => texto(f[j]))) return
    const fecha = leerFecha(f[iFecha])
    const categoria = texto(f[iCategoria]) as Categoria
    const medio = texto(f[iMedio]) as Medio
    const valor = Math.round(Number(f[iValor]))
    if (!fecha || !CATEGORIAS.includes(categoria) || !MEDIOS.includes(medio) || !(valor > 0)) {
      salida.omitidas.push(`${sheet}, fila ${inicio + i + 2}`)
      return
    }
    salida.movimientos.push({ fecha, concepto: texto(f[iConcepto]).slice(0, 120), categoria, medio, valor })
  })
}

/** Filas de la hoja "Presupuesto AAAA" que forman el tope de cada categoría. */
const FILAS: Record<string, Categoria> = {
  'Total ingresos': 'Ingreso',
  'Ahorro en Lulo': 'Ahorro',
  'Crédito Banco de Bogotá': 'Créditos',
  'Crédito Nequi': 'Créditos',
  'Tarjeta: deuda que queda de diciembre': 'Pago de tarjeta',
  'Tarjeta: compras nuevas': 'Pago de tarjeta',
  'Total suscripciones y costos fijos': 'Suscripciones y bancos',
  Mercado: 'Mercado',
  Servicios: 'Servicios',
  Gasolina: 'Gasolina',
  'Gastos mensuales': 'Gastos mensuales',
  'Gastos anuales (IEEE)': 'Gastos anuales',
}

function leerTopes(hojas: Hoja[], salida: Importacion) {
  for (const { sheet, data } of hojas) {
    const anio = /^Presupuesto (\d{4})$/.exec(sheet)?.[1]
    if (!anio) continue
    const topeTarjeta = hojas
      .find((h) => h.sheet === 'Supuestos')
      ?.data.find((f) => texto(f[0]).startsWith('Tope mensual de otras compras'))?.[1]
    for (let i = 1; i <= 12; i++) {
      const mes = `${anio}-${String(i).padStart(2, '0')}`
      const suma = new Map<Categoria, number>()
      for (const f of data) {
        const categoria = FILAS[texto(f[0])]
        if (categoria) suma.set(categoria, (suma.get(categoria) ?? 0) + (Number(f[i]) || 0))
      }
      if (typeof topeTarjeta === 'number') suma.set('Otras compras', topeTarjeta)
      for (const [categoria, valor] of suma) salida.topes.push({ categoria, mes, valor: Math.max(0, Math.round(valor)) })
    }
  }
}

export function leerLibro(hojas: Hoja[]): Importacion {
  const salida: Importacion = { movimientos: [], topes: [], omitidas: [] }
  for (const h of hojas) leerMovimientos(h, salida)
  leerTopes(hojas, salida)
  return salida
}

const clave = (m: MovimientoNuevo) => JSON.stringify([m.fecha, m.concepto, m.categoria, m.medio, m.valor])

/** Quita los que ya están guardados, para poder importar el mismo archivo otra vez sin duplicar. */
export function soloNuevos(leidos: MovimientoNuevo[], guardados: Movimiento[]) {
  const quedan = new Map<string, number>()
  for (const m of guardados) quedan.set(clave(m), (quedan.get(clave(m)) ?? 0) + 1)
  return leidos.filter((m) => {
    const n = quedan.get(clave(m)) ?? 0
    if (n) quedan.set(clave(m), n - 1)
    return !n
  })
}
