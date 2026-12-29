import { useState, type FormEvent } from 'react'
import { escribirValor, leerValor, nombreMes } from '../../lib/formato'
import { CATEGORIAS, type Categoria, type Tope } from '../../lib/tipos'
import { topeVigente } from './calculos'

interface Props {
  topes: Tope[]
  mes: string
  guardar: (t: Tope[]) => Promise<void>
}

export function Topes({ topes, mes, guardar }: Props) {
  // Solo lo que se ha tocado; lo demás muestra el tope vigente.
  const [editados, setEditados] = useState<Partial<Record<Categoria, number | null>>>({})
  const [mensaje, setMensaje] = useState('')
  const vigente = (c: Categoria) => topeVigente(topes, c, mes)
  const valor = (c: Categoria) => (c in editados ? editados[c]! : vigente(c))
  const cambios = CATEGORIAS.filter((c) => valor(c) !== vigente(c))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setMensaje('Guardando…')
    try {
      await guardar(cambios.map((categoria) => ({ categoria, mes, valor: valor(categoria) ?? 0 })))
      setEditados({})
      setMensaje('Topes guardados.')
    } catch {
      setMensaje('No se guardaron. Revisa tu conexión e intenta de nuevo.')
    }
  }

  return (
    <form className="topes" onSubmit={enviar}>
      <p>Lo que cambies aplica desde {nombreMes(mes)} en adelante, hasta que pongas otro valor en un mes posterior.</p>
      {CATEGORIAS.map((c) => (
        <label key={c}>
          <span>
            {c}
            {c === 'Otras compras' && <small>Tope de compras con tarjeta</small>}
            {(c === 'Ingreso' || c === 'Ahorro') && <small>Meta del mes</small>}
          </span>
          <input
            inputMode="numeric"
            autoComplete="off"
            placeholder="Sin tope"
            value={valor(c) === 0 ? '0' : escribirValor(valor(c) ?? 0)}
            onChange={(e) => {
              const texto = e.target.value
              setMensaje('')
              // Vaciar un tope que ya existía equivale a dejarlo en 0.
              setEditados({ ...editados, [c]: texto === '' && vigente(c) === null ? null : leerValor(texto) })
            }}
          />
        </label>
      ))}
      <button className="principal" disabled={!cambios.length}>Guardar topes</button>
      <p role="status">{mensaje}</p>
    </form>
  )
}
