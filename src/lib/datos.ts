import { createClient } from '@supabase/supabase-js'
import type { Movimiento, MovimientoNuevo, Tope } from './tipos'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_KEY as string | undefined

/** Sin configurar Supabase es null y la app funciona en modo de prueba. */
export const supabase = url && clave ? createClient(url, clave) : null

export interface Datos {
  movimientos(anio: string): Promise<Movimiento[]>
  guardar(m: MovimientoNuevo, id?: string): Promise<void>
  guardarVarios(ms: MovimientoNuevo[]): Promise<void>
  borrar(id: string): Promise<void>
  topes(): Promise<Tope[]>
  guardarTopes(t: Tope[]): Promise<void>
}

const PAGINA = 1000 // máximo de filas que Supabase entrega por consulta

function enLaNube(sb: NonNullable<typeof supabase>): Datos {
  const revisar = (error: { message: string } | null) => {
    if (error) throw new Error(error.message)
  }
  return {
    async movimientos(anio) {
      const todos: Movimiento[] = []
      for (let desde = 0; ; desde += PAGINA) {
        const { data, error } = await sb
          .from('movimientos')
          .select('id,fecha,concepto,categoria,medio,valor')
          .gte('fecha', `${anio}-01-01`)
          .lte('fecha', `${anio}-12-31`)
          .order('fecha', { ascending: false })
          .order('creado_en', { ascending: false })
          .order('id')
          .range(desde, desde + PAGINA - 1)
        revisar(error)
        todos.push(...((data ?? []) as Movimiento[]))
        if ((data ?? []).length < PAGINA) return todos
      }
    },
    async guardar(m, id) {
      const { error } = id
        ? await sb.from('movimientos').update(m).eq('id', id)
        : await sb.from('movimientos').insert(m)
      revisar(error)
    },
    async guardarVarios(ms) {
      revisar((await sb.from('movimientos').insert(ms)).error)
    },
    async borrar(id) {
      revisar((await sb.from('movimientos').delete().eq('id', id)).error)
    },
    async topes() {
      const { data, error } = await sb.from('topes').select('categoria,mes,valor')
      revisar(error)
      return (data ?? []) as Tope[]
    },
    async guardarTopes(t) {
      revisar((await sb.from('topes').upsert(t, { onConflict: 'user_id,categoria,mes' })).error)
    },
  }
}

function enEsteDispositivo(): Datos {
  const leer = <T,>(k: string): T[] => JSON.parse(localStorage.getItem(k) ?? '[]')
  const escribir = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))
  const M = 'centavo.movimientos'
  const T = 'centavo.topes'
  return {
    async movimientos(anio) {
      return leer<Movimiento>(M)
        .filter((m) => m.fecha.startsWith(anio))
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
    },
    async guardar(m, id) {
      const todos = leer<Movimiento>(M)
      escribir(M, id ? todos.map((x) => (x.id === id ? { ...m, id } : x)) : [{ ...m, id: crypto.randomUUID() }, ...todos])
    },
    async guardarVarios(ms) {
      escribir(M, [...ms.map((m) => ({ ...m, id: crypto.randomUUID() })), ...leer<Movimiento>(M)])
    },
    async borrar(id) {
      escribir(M, leer<Movimiento>(M).filter((m) => m.id !== id))
    },
    async topes() {
      return leer<Tope>(T)
    },
    async guardarTopes(nuevos) {
      const otros = leer<Tope>(T).filter((t) => !nuevos.some((n) => n.categoria === t.categoria && n.mes === t.mes))
      escribir(T, [...otros, ...nuevos])
    },
  }
}

export const datos: Datos = supabase ? enLaNube(supabase) : enEsteDispositivo()
