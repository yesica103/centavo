import { useState, type ChangeEvent } from 'react'
import { datos } from '../../lib/datos'
import { leerLibro, soloNuevos, type Importacion } from './excel'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export function Importar({ alTerminar }: { alTerminar: () => Promise<unknown> }) {
  const [listo, setListo] = useState<(Importacion & { repetidos: number }) | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    setListo(null)
    setMensaje('Leyendo el archivo…')
    try {
      // Se descarga solo al importar, para que la app abra rápido.
      const { default: leer } = await import('read-excel-file/browser')
      const libro = leerLibro(await leer(archivo))
      const anios = [...new Set(libro.movimientos.map((m) => m.fecha.slice(0, 4)))]
      const guardados = (await Promise.all(anios.map((a) => datos.movimientos(a)))).flat()
      const movimientos = soloNuevos(libro.movimientos, guardados)
      setListo({ ...libro, movimientos, repetidos: libro.movimientos.length - movimientos.length })
      setMensaje('')
    } catch {
      setMensaje('No pude leer el archivo. Debe ser un Excel .xlsx; si está bien, revisa tu conexión.')
    }
  }

  async function importar() {
    if (!listo) return
    setOcupado(true)
    try {
      if (listo.topes.length) await datos.guardarTopes(listo.topes)
      if (listo.movimientos.length) await datos.guardarVarios(listo.movimientos)
      setListo(null)
      setMensaje('Importación terminada.')
      await alTerminar().catch(() => setMensaje('Importación terminada. Vuelve a abrir la app para ver los datos.'))
    } catch {
      setMensaje('No se completó la importación. Elige el archivo otra vez: lo que ya se guardó no se repite.')
      setListo(null)
    }
    setOcupado(false)
  }

  const hayAlgo = listo && (listo.movimientos.length > 0 || listo.topes.length > 0)
  return (
    <section className="importar">
      <h2>Importar desde Excel</h2>
      <p>
        Lee la hoja Registro (Fecha, Concepto, Categoría, Medio de pago y Valor) y los topes de la hoja Presupuesto. No repite lo que ya
        está guardado.
      </p>
      <label className="secundario archivo">
        Elegir archivo
        <input type="file" accept=".xlsx" onChange={elegir} />
      </label>
      {listo && (
        <div className="aviso">
          <p>
            {hayAlgo
              ? `Encontré ${plural(listo.movimientos.length, 'movimiento nuevo', 'movimientos nuevos')} y ${plural(listo.topes.length, 'tope', 'topes')}.`
              : 'No encontré nada nuevo en este archivo.'}
            {listo.repetidos > 0 && ` ${plural(listo.repetidos, 'ya estaba guardado', 'ya estaban guardados')}.`}
          </p>
          {listo.topes.length > 0 && <p>Los topes del archivo reemplazan los que tengas en esos meses.</p>}
          {listo.omitidas.length > 0 && (
            <p>
              Voy a omitir {plural(listo.omitidas.length, 'fila', 'filas')} con datos incompletos: {listo.omitidas.slice(0, 5).join('; ')}
              {listo.omitidas.length > 5 && '…'}
            </p>
          )}
          {hayAlgo && <button className="principal" disabled={ocupado} onClick={importar}>{ocupado ? 'Importando…' : 'Importar'}</button>}
        </div>
      )}
      <p role="status">{mensaje}</p>
    </section>
  )
}
