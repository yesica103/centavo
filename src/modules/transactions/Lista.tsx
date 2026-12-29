import { nombreDia, pesos } from '../../lib/formato'
import type { Movimiento } from '../../lib/tipos'
import { descargarCsv } from '../reports/csv'

interface Props {
  movs: Movimiento[]
  mes: string
  editar: (m: Movimiento) => void
  borrar: (m: Movimiento) => void
}

export function Lista({ movs, mes, editar, borrar }: Props) {
  const delMes = movs.filter((m) => m.fecha.startsWith(mes))
  const anio = mes.slice(0, 4)
  return (
    <section>
      {delMes.length === 0 && <p className="vacio">No hay movimientos este mes.</p>}
      <ul className="lista">
        {delMes.map((m) => {
          const nombre = m.concepto || m.categoria
          return (
            <li key={m.id}>
              <div>
                <strong>{nombre}</strong>
                <small>{[nombreDia(m.fecha), m.concepto && m.categoria, m.medio].filter(Boolean).join(' · ')}</small>
              </div>
              <b>{m.categoria === 'Ingreso' ? '+' : ''}{pesos(m.valor)}</b>
              <span className="acciones">
                <button className="enlace" aria-label={`Editar ${nombre}`} onClick={() => editar(m)}>Editar</button>
                <button
                  className="enlace"
                  aria-label={`Borrar ${nombre}`}
                  onClick={() => {
                    if (confirm(`¿Borrar ${nombre} por ${pesos(m.valor)}?`)) borrar(m)
                  }}
                >
                  Borrar
                </button>
              </span>
            </li>
          )
        })}
      </ul>
      {movs.length > 0 && (
        <button className="secundario" onClick={() => descargarCsv(movs, anio)}>Descargar {anio} para Excel</button>
      )}
    </section>
  )
}
