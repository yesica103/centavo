import { useState, type FormEvent } from 'react'
import { escribirValor, hoy, leerValor } from '../../lib/formato'
import { CATEGORIAS, MEDIOS, type Categoria, type Medio, type Movimiento, type MovimientoNuevo } from '../../lib/tipos'

const ULTIMO_MEDIO = 'centavo.medio'

interface Props {
  inicial: Movimiento | null
  guardar: (m: MovimientoNuevo) => Promise<void>
  cancelar: () => void
}

export function Formulario({ inicial, guardar, cancelar }: Props) {
  const [valor, setValor] = useState(inicial?.valor ?? 0)
  const [categoria, setCategoria] = useState<Categoria | null>(inicial?.categoria ?? null)
  const [medio, setMedio] = useState<Medio>(() => {
    const ultimo = localStorage.getItem(ULTIMO_MEDIO) as Medio | null
    return inicial?.medio ?? (ultimo && MEDIOS.includes(ultimo) ? ultimo : MEDIOS[0])
  })
  const [fecha, setFecha] = useState(inicial?.fecha ?? hoy())
  const [concepto, setConcepto] = useState(inicial?.concepto ?? '')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valor) return setError('Escribe el valor.')
    if (!categoria) return setError('Elige una categoría.')
    if (!fecha) return setError('Elige la fecha.')
    setOcupado(true)
    setError('')
    try {
      await guardar({ valor, categoria, medio, fecha, concepto: concepto.trim() })
      localStorage.setItem(ULTIMO_MEDIO, medio)
      setValor(0)
      setCategoria(null)
      setConcepto('')
      setFecha(hoy())
      window.scrollTo(0, 0)
    } catch {
      setError('No se guardó. Revisa tu conexión e intenta de nuevo.')
    }
    setOcupado(false)
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <label className="valor">
        {inicial ? 'Editar valor' : '¿Cuánto fue?'}
        <span>
          $
          <input
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={escribirValor(valor)}
            onChange={(e) => setValor(leerValor(e.target.value))}
          />
        </span>
      </label>
      <Opciones titulo="Categoría" opciones={CATEGORIAS} elegida={categoria} elegir={setCategoria} />
      <Opciones titulo="Medio de pago" opciones={MEDIOS} elegida={medio} elegir={setMedio} />
      <div className="dos">
        <label>
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label>
          Concepto (opcional)
          <input maxLength={120} value={concepto} onChange={(e) => setConcepto(e.target.value)} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="principal" disabled={ocupado}>
        {ocupado ? 'Guardando…' : inicial ? 'Guardar cambios' : 'Guardar'}
      </button>
      {inicial && <button type="button" className="enlace" onClick={cancelar}>Cancelar</button>}
    </form>
  )
}

function Opciones<T extends string>(p: { titulo: string; opciones: readonly T[]; elegida: T | null; elegir: (o: T) => void }) {
  return (
    <fieldset>
      <legend>{p.titulo}</legend>
      <div className="opciones">
        {p.opciones.map((o) => (
          <label key={o}>
            <input type="radio" name={p.titulo} checked={p.elegida === o} onChange={() => p.elegir(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
