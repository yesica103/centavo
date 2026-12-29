import { describe, expect, it } from 'vitest'
import { hoy, leerValor, moverMes } from './lib/formato'
import { CATEGORIAS, type Movimiento, type Tope } from './lib/tipos'
import { avisoAlGuardar } from './modules/alerts/aviso'
import { estado, gastado, planDeSalidas, topeVigente, totales } from './modules/budgets/calculos'
import { aCsv } from './modules/reports/csv'
import { acumulado, porMes, reparto } from './modules/reports/series'
import { leerLibro, soloNuevos } from './modules/transactions/excel'

const mov = (fecha: string, categoria: Movimiento['categoria'], valor: number, medio: Movimiento['medio'] = 'Nequi'): Movimiento => ({
  id: fecha + categoria, fecha, categoria, valor, medio, concepto: '',
})
const topes: Tope[] = [
  { categoria: 'Mercado', mes: '2027-01', valor: 500 },
  { categoria: 'Gastos mensuales', mes: '2027-01', valor: 400 },
  { categoria: 'Gastos mensuales', mes: '2027-04', valor: 1000 },
  { categoria: 'Otras compras', mes: '2027-01', valor: 300 },
  { categoria: 'Ahorro', mes: '2027-01', valor: 2000 },
]

describe('topes', () => {
  it('rigen desde su mes en adelante', () => {
    expect(topeVigente(topes, 'Gastos mensuales', '2026-12')).toBeNull()
    expect(topeVigente(topes, 'Gastos mensuales', '2027-03')).toBe(400)
    expect(topeVigente(topes, 'Gastos mensuales', '2028-01')).toBe(1000)
  })
  it('el plan no suma ahorro ni el tope de la tarjeta', () => {
    expect(planDeSalidas(topes, CATEGORIAS, '2027-01')).toBe(900)
  })
})

describe('totales', () => {
  const movs = [
    mov('2027-01-01', 'Ingreso', 6000),
    mov('2027-01-31', 'Mercado', 1600, 'Tarjeta de crédito'),
    mov('2027-01-10', 'Gasolina', 210),
    mov('2027-02-01', 'Pago de tarjeta', 1600, 'Tarjeta de crédito'),
    mov('2027-01-05', 'Ahorro', 2000, 'Lulo'),
  ]
  it('no cuentan dos veces la tarjeta', () => {
    expect(totales(movs, '2027-01')).toEqual({ ingresos: 6000, ahorro: 2000, tarjeta: 1600, salidas: 210 })
    expect(totales(movs, '2027-02').salidas).toBe(1600)
    expect(gastado(movs, 'Mercado', '2027-01')).toBe(1600)
  })
  it('generan el aviso de sobregasto', () => {
    expect(avisoAlGuardar(movs[1], movs, topes)).toEqual({ nivel: 'pasado', texto: 'Guardado. Te pasaste por $1.100 en Mercado.' })
  })
})

describe('Excel', () => {
  const encabezado = ['Fecha', 'Concepto', 'Categoría', 'Medio de pago', 'Valor', 'Revisión']
  const libro = leerLibro([
    { sheet: 'Registro', data: [
      ['Título'], encabezado,
      [new Date('2027-01-15T00:00:00Z'), 'Tienda', 'Mercado', 'Nequi', 100, 'OK'],
      [new Date('2027-01-15T00:00:00Z'), 'Tienda', 'Mercado', 'Nequi', 100, 'OK'],
      ['31/02/2027', '', 'Mercado', 'Nequi', 5], ['1/2/2027', null, 'Gasolina', 'Efectivo', 7],
      [null, null, null, null, null, ''], [null, 'x', 'Mercado', 'Nequi', 5],
    ] },
    { sheet: 'Supuestos', data: [['Tope mensual de otras compras con tarjeta', 480]] },
    { sheet: 'Presupuesto 2027', data: [['Crédito Nequi', 10.4, 20], ['Crédito Banco de Bogotá', 5, 5], ['Mercado', 50, 60]] },
  ])
  it('lee movimientos y señala las filas con errores', () => {
    expect(libro.movimientos.map((m) => [m.fecha, m.valor])).toEqual([['2027-01-15', 100], ['2027-01-15', 100], ['2027-02-01', 7]])
    expect(libro.omitidas).toEqual(['Registro, fila 5', 'Registro, fila 8'])
  })
  it('suma los topes de cada mes', () => {
    expect(topeVigente(libro.topes, 'Créditos', '2027-01')).toBe(15)
    expect(topeVigente(libro.topes, 'Créditos', '2027-02')).toBe(25)
    expect(topeVigente(libro.topes, 'Otras compras', '2027-12')).toBe(480)
  })
  it('no repite lo guardado, pero respeta dos compras iguales', () => {
    const guardados = [{ ...libro.movimientos[0], id: 'a' }]
    expect(soloNuevos(libro.movimientos, guardados)).toHaveLength(2)
    expect(soloNuevos(libro.movimientos, libro.movimientos.map((m, i) => ({ ...m, id: String(i) })))).toHaveLength(0)
  })
})

it('series de las gráficas', () => {
  const movs = [mov('2027-01-02', 'Mercado', 30, 'Tarjeta de crédito'), mov('2027-01-03', 'Gasolina', 10), mov('2027-02-02', 'Ahorro', 5), mov('2027-01-04', 'Pago de tarjeta', 99)]
  expect(reparto(movs, '2027-01').total).toBe(40)
  expect(acumulado(movs, '2027-01', '2027-01-04')).toEqual([0, 0, 10, 109])
  expect(acumulado(movs, '2027-03', '2027-01-04')).toEqual([])
  expect(porMes(movs, topes, '2027')[11].ahorrado).toBe(5)
})

it('estados', () => {
  expect(estado('Mercado', 100, 79).nivel).toBe('bien')
  expect(estado('Mercado', 100, 80).nivel).toBe('cerca')
  expect(estado('Mercado', 100, 101).nivel).toBe('pasado')
  expect(estado('Ahorro', 100, 150).nivel).toBe('bien')
  expect(estado('Mercado', null, 10).texto).toBe('Sin tope')
})

it('fechas y valores', () => {
  expect(hoy(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05')
  expect(moverMes('2027-01', -1)).toBe('2026-12')
  expect(moverMes('2026-12', 1)).toBe('2027-01')
  expect(leerValor('$1.500.000')).toBe(1500000)
})

it('el CSV escapa comillas y fórmulas', () => {
  const linea = aCsv([{ ...mov('2027-01-02', 'Mercado', 5), concepto: '=a"b' }]).split('\r\n')[1]
  expect(linea).toBe(`02/01/2027;"'=a""b";"Mercado";"Nequi";5`)
})
