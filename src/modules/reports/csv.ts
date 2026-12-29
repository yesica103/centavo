import type { Movimiento } from '../../lib/tipos'

/** Con punto y coma y BOM, para que el Excel en español lo abra en columnas y con tildes. */
export function aCsv(movs: Movimiento[]) {
  const texto = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`
  const filas = [...movs]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .map((m) => [m.fecha.split('-').reverse().join('/'), texto(m.concepto), texto(m.categoria), texto(m.medio), m.valor].join(';'))
  return '\uFEFF' + ['Fecha;Concepto;Categoría;Medio de pago;Valor', ...filas].join('\r\n')
}

export function descargarCsv(movs: Movimiento[], anio: string) {
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(new Blob([aCsv(movs)], { type: 'text/csv;charset=utf-8' }))
  enlace.download = `centavo-${anio}.csv`
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000)
}
