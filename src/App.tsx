import { useCallback, useEffect, useState } from 'react'
import { datos, supabase } from './lib/datos'
import { hoy, moverMes, nombreMes } from './lib/formato'
import type { Movimiento, MovimientoNuevo, Tope } from './lib/tipos'
import { avisoAlGuardar } from './modules/alerts/aviso'
import { Entrar } from './modules/auth/Entrar'
import type { Nivel } from './modules/budgets/calculos'
import { Topes } from './modules/budgets/Topes'
import { Resumen } from './modules/reports/Resumen'
import { Consejo } from './modules/tips/Consejo'
import { Formulario } from './modules/transactions/Formulario'
import { Importar } from './modules/transactions/Importar'
import { Lista } from './modules/transactions/Lista'

const VISTAS = [
  ['anotar', 'Anotar'],
  ['resumen', 'Resumen'],
  ['movimientos', 'Movimientos'],
  ['topes', 'Topes'],
] as const
type Vista = (typeof VISTAS)[number][0]

export default function App() {
  const [usuario, setUsuario] = useState<string | null | undefined>(supabase ? undefined : 'prueba')
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => setUsuario(sesion?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  if (usuario === undefined) return <p className="cargando">Abriendo Centavo…</p>
  if (usuario === null) return <Entrar />
  return <Principal key={usuario} />
}

function Principal() {
  const [vista, setVista] = useState<Vista>(() => (window.innerWidth >= 900 ? 'resumen' : 'anotar'))
  const [mes, setMes] = useState(() => hoy().slice(0, 7))
  const [movs, setMovs] = useState<Movimiento[] | null>(null)
  const [topes, setTopes] = useState<Tope[]>([])
  const [editando, setEditando] = useState<Movimiento | null>(null)
  const [aviso, setAviso] = useState<{ nivel: Nivel; texto: string } | null>(null)
  const [error, setError] = useState('')
  const anio = mes.slice(0, 4)

  const cargar = useCallback(() => Promise.all([datos.movimientos(anio), datos.topes()]), [anio])

  // Carga al abrir, al cambiar de año y al volver a la app (por si anotaste en otro dispositivo).
  useEffect(() => {
    let vigente = true
    const traer = () =>
      cargar().then(
        ([m, t]) => {
          if (!vigente) return
          setMovs(m)
          setTopes(t)
          setError('')
        },
        () => {
          if (vigente) setError('No pude cargar tus datos. Revisa tu conexión.')
        },
      )
    const alVolver = () => {
      if (document.visibilityState === 'visible') traer()
    }
    setMovs(null)
    traer()
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      vigente = false
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [cargar])

  async function guardar(m: MovimientoNuevo) {
    await datos.guardar(m, editando?.id)
    setEditando(null)
    // El movimiento ya está guardado: un fallo al refrescar no debe invitar a repetirlo.
    try {
      const delAnio = await datos.movimientos(m.fecha.slice(0, 4))
      const [visibles, topesActuales] = await cargar()
      setMovs(visibles)
      setTopes(topesActuales)
      setAviso(avisoAlGuardar(m, delAnio, topesActuales))
    } catch {
      setAviso({ nivel: 'neutro', texto: 'Guardado. No pude actualizar el resumen.' })
    }
  }

  async function refrescar() {
    const [m, t] = await cargar()
    setMovs(m)
    setTopes(t)
  }

  async function borrar(m: Movimiento) {
    try {
      await datos.borrar(m.id)
      setMovs((actuales) => actuales?.filter((x) => x.id !== m.id) ?? null)
      setError('')
    } catch {
      setError('No pude borrar el movimiento. Revisa tu conexión.')
    }
  }

  async function guardarTopes(nuevos: Tope[]) {
    await datos.guardarTopes(nuevos)
    setTopes((viejos) => [
      ...viejos.filter((t) => !nuevos.some((n) => n.categoria === t.categoria && n.mes === t.mes)),
      ...nuevos,
    ])
  }

  function ir(v: Vista) {
    setVista(v)
    setAviso(null)
    setEditando(null)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header>
        <strong className="marca">Centavo</strong>
        <nav aria-label="Secciones">
          {VISTAS.map(([v, nombre]) => (
            <button key={v} aria-current={vista === v ? 'page' : undefined} onClick={() => ir(v)}>
              {nombre}
            </button>
          ))}
        </nav>
        {supabase && (
          <button className="enlace" onClick={() => supabase!.auth.signOut({ scope: 'local' })}>
            Salir
          </button>
        )}
      </header>

      {!supabase && <p className="nota">Modo de prueba: lo que anotes queda solo en este navegador.</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <main>
        {vista !== 'anotar' && (
          <div className="mes">
            <button aria-label="Mes anterior" onClick={() => setMes(moverMes(mes, -1))}>‹</button>
            <h1>{nombreMes(mes)}</h1>
            <button aria-label="Mes siguiente" onClick={() => setMes(moverMes(mes, 1))}>›</button>
          </div>
        )}
        {vista === 'anotar' && (
          <>
            {aviso && <p className={`aviso ${aviso.nivel}`} role="status">{aviso.texto}</p>}
            {!editando && <Consejo />}
            <Formulario key={editando?.id ?? 'nuevo'} inicial={editando} guardar={guardar} cancelar={() => ir('movimientos')} />
          </>
        )}
        {vista !== 'anotar' && movs === null && !error && <p className="cargando">Cargando…</p>}
        {vista === 'resumen' && movs && <Resumen movs={movs} topes={topes} mes={mes} setMes={setMes} irATopes={() => ir('topes')} />}
        {vista === 'movimientos' && movs && (
          <>
            <Lista
              movs={movs}
              mes={mes}
              borrar={borrar}
              editar={(m) => {
                ir('anotar')
                setEditando(m)
              }}
            />
            <Importar alTerminar={refrescar} />
          </>
        )}
        {vista === 'topes' && movs && <Topes key={mes} topes={topes} mes={mes} guardar={guardarTopes} />}
      </main>
    </div>
  )
}
