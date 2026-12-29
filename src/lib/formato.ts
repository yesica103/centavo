const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

export const pesos = (v: number) => (v < 0 ? '-$' : '$') + numero.format(Math.abs(v))

/** Deja solo los dígitos: "1.500.000" pasa a 1500000. */
export const leerValor = (texto: string) => Number(texto.replace(/\D/g, '').slice(0, 12))
export const escribirValor = (v: number) => (v ? numero.format(v) : '')

/** Fecha local, no UTC: en Colombia, después de las 7 p. m. UTC ya es mañana. */
export function hoy(d = new Date()) {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export const nombreMes = (mes: string) => `${LARGOS[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`
export const nombreDia = (fecha: string) => `${Number(fecha.slice(8))} de ${LARGOS[Number(fecha.slice(5, 7)) - 1]}`

export function moverMes(mes: string, pasos: number) {
  const n = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + pasos
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`
}
