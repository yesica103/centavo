export const CATEGORIAS = [
  'Mercado',
  'Gastos mensuales',
  'Gasolina',
  'Servicios',
  'Otras compras',
  'Suscripciones y bancos',
  'Créditos',
  'Pago de tarjeta',
  'Gastos anuales',
  'Ahorro',
  'Ingreso',
] as const
export type Categoria = (typeof CATEGORIAS)[number]

export const TARJETA = 'Tarjeta de crédito'
export const MEDIOS = ['Davivienda', 'Nequi', 'Lulo', 'Banco de Bogotá débito', 'Efectivo', TARJETA] as const
export type Medio = (typeof MEDIOS)[number]

export interface MovimientoNuevo {
  fecha: string // AAAA-MM-DD
  concepto: string
  categoria: Categoria
  medio: Medio
  valor: number
}
export interface Movimiento extends MovimientoNuevo {
  id: string
}
export interface Tope {
  categoria: Categoria
  mes: string // AAAA-MM
  valor: number
}
