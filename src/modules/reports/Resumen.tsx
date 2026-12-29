import { MESES, pesos } from '../../lib/formato'
import { CATEGORIAS, type Movimiento, type Tope } from '../../lib/tipos'
import { DelAnio, Reparto, Ritmo } from './Graficas'
import { estado, gastado, planDeSalidas, topeVigente, totales } from '../budgets/calculos'

interface Props {
  movs: Movimiento[]
  topes: Tope[]
  mes: string
  setMes: (m: string) => void
  irATopes: () => void
}

export function Resumen({ movs, topes, mes, setMes, irATopes }: Props) {
  const t = totales(movs, mes)
  const plan = planDeSalidas(topes, CATEGORIAS, mes)
  const meta = (c: 'Ingreso' | 'Ahorro') => {
    const v = topeVigente(topes, c, mes)
    return v === null ? 'Sin meta' : `de ${pesos(v)}`
  }
  const topeTarjeta = topeVigente(topes, 'Otras compras', mes)
  const pasoTarjeta = topeTarjeta !== null && t.tarjeta > topeTarjeta

  return (
    <>
      <section className="cifras">
        <div className="destacada">
          <span>{plan ? 'Te queda para pagos y gastos' : 'Pagos y gastos'}</span>
          <strong className={plan && plan < t.salidas ? 'pasado' : ''}>{pesos(plan ? plan - t.salidas : t.salidas)}</strong>
          {plan ? (
            <small>Ya salieron {pesos(t.salidas)} de {pesos(plan)}</small>
          ) : (
            <button className="enlace" onClick={irATopes}>Poner mis topes</button>
          )}
        </div>
        <div><span>Ingresos</span><strong>{pesos(t.ingresos)}</strong><small>{meta('Ingreso')}</small></div>
        <div><span>Ahorro</span><strong>{pesos(t.ahorro)}</strong><small>{meta('Ahorro')}</small></div>
        <div>
          <span>Compras con tarjeta</span>
          <strong>{pesos(t.tarjeta)}</strong>
          <small className={pasoTarjeta ? 'pasado' : ''}>
            {topeTarjeta === null ? 'Sin tope' : `${pasoTarjeta ? '▲ Pasaste el tope: ' : 'Tope: '}${pesos(topeTarjeta)}`}
          </small>
        </div>
      </section>

      <div className="graficas">
        <Reparto movs={movs} mes={mes} />
        <Ritmo key={mes} movs={movs} topes={topes} mes={mes} />
        <DelAnio movs={movs} topes={topes} mes={mes} />
      </div>

      <div className="columnas">
        <section>
          <h2>Por categoría</h2>
          <ul className="categorias">
            {CATEGORIAS.filter((c) => c !== 'Ingreso' && c !== 'Ahorro').map((c) => {
              const tope = topeVigente(topes, c, mes)
              const real = gastado(movs, c, mes)
              const e = estado(c, tope, real)
              const ancho = tope ? Math.min(100, (real / tope) * 100) : tope === 0 && real ? 100 : 0
              return (
                <li key={c} className={e.nivel}>
                  <div>
                    <span>{c}</span>
                    <b>{pesos(real)}{tope !== null && <small> de {pesos(tope)}</small>}</b>
                  </div>
                  <div className="barra" aria-hidden="true"><i style={{ width: `${ancho}%` }} /></div>
                  <small className="estado">{e.texto}{e.nivel === 'pasado' && ` por ${pesos(real - tope!)}`}</small>
                </li>
              )
            })}
          </ul>
        </section>
        <Anio movs={movs} topes={topes} mes={mes} setMes={setMes} />
      </div>
    </>
  )
}

function Anio({ movs, topes, mes, setMes }: Omit<Props, 'irATopes'>) {
  const anio = mes.slice(0, 4)
  const filas = MESES.map((nombre, i) => {
    const m = `${anio}-${String(i + 1).padStart(2, '0')}`
    return { nombre, m, real: totales(movs, m).salidas, plan: planDeSalidas(topes, CATEGORIAS, m) }
  })
  const max = Math.max(1, ...filas.flatMap((f) => [f.real, f.plan]))
  return (
    <section>
      <h2>Pagos y gastos en {anio}</h2>
      <p className="leyenda"><i className="real" /> Real <i className="plan" /> Plan</p>
      <ul className="anio">
        {filas.map((f) => (
          <li key={f.m}>
            <button
              aria-current={f.m === mes ? 'true' : undefined}
              onClick={() => setMes(f.m)}
              title={`${f.nombre}: ${pesos(f.real)} de ${pesos(f.plan)}`}
            >
              <span>{f.nombre}</span>
              <span className="barras" aria-hidden="true">
                <i className="real" style={{ width: `${(f.real / max) * 100}%` }} />
                <i className="plan" style={{ width: `${(f.plan / max) * 100}%` }} />
              </span>
              <b>{pesos(f.real)}</b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
