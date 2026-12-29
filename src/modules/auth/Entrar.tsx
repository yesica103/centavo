import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/datos'

/**
 * Correo y contraseña, no enlace por correo: en iPhone el enlace abriría
 * Safari, que no comparte la sesión con la app instalada.
 */
export function Entrar() {
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setOcupado(true)
    setError('')
    const { error } = await supabase!.auth.signInWithPassword({
      email: String(f.get('correo')),
      password: String(f.get('clave')),
    })
    if (error) {
      setError(
        error.code === 'invalid_credentials'
          ? 'El correo o la contraseña no coinciden.'
          : 'No pude entrar. Revisa tu conexión e intenta de nuevo.',
      )
      setOcupado(false)
    }
  }

  return (
    <form className="entrar" onSubmit={entrar}>
      <strong className="marca">Centavo</strong>
      <label>
        Correo
        <input name="correo" type="email" autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input name="clave" type="password" autoComplete="current-password" required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="principal" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
    </form>
  )
}
