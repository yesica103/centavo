import { useState, type PointerEvent } from 'react'
import { hoy, MESES, pesos } from '../../lib/formato'
import { CATEGORIAS, type Movimiento, type Tope } from '../../lib/tipos'
import { planDeSalidas } from '../budgets/calculos'
import { acumulado, diasDelMes, porMes, reparto } from './series'

const corto = (v: number) =>
  v >= 1e6 ? `${(v / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : v >= 1e3 ? `${Math.round(v / 1e3)} mil` : String(v)

/** Techo redondo para el eje: 1, 2, 2,5 o 5 por una potencia de 10. */
function techo(v: number) {
  if (v <= 0) return 1
  const base = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 2.5, 5, 10].map((k) => k * base).find((t) => t >= v)!
}

const W = 340
const H = 180
const IZQ = 44
const ABAJO = 156
const ARRIBA = 10
const ancho = W - IZQ - 6
const alto = ABAJO - ARRIBA

function Eje({ max }: { max: number }) {
  return (
    <>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={IZQ} x2={W - 6} y1={ABAJO - f * alto} y2={ABAJO - f * alto} className={f ? 'rejilla' : 'base'} />
          <text x={IZQ - 6} y={ABAJO - f * alto + 4} textAnchor="end">{f ? corto(max * f) : '0'}</text>
        </g>
      ))}
    </>
  )
}

export function Reparto({ movs, mes }: { movs: Movimiento[]; mes: string }) {
  const { total, partes } = reparto(movs, mes)
  const R = 60
  const vuelta = 2 * Math.PI * R
  return (
    <figure>
      <figcaption>¿En qué se fue?</figcaption>
      {total === 0 ? (
        <p className="vacio">Sin gastos este mes.</p>
      ) : (
        <div className="reparto">
          <svg viewBox="0 0 160 160" role="img" aria-label={`Total ${pesos(total)}. ${partes.map((p) => `${p.categoria} ${pesos(p.valor)}`).join(', ')}`}>
            {partes.map((p) => (
              <circle
                key={p.categoria}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={p.color}
                strokeWidth="26"
                strokeDasharray={`${Math.max(0.5, p.fraccion * vuelta - (partes.length > 1 ? 2 : 0))} ${vuelta}`}
                strokeDashoffset={-p.desde * vuelta}
                transform="rotate(-90 80 80)"
              >
                <title>{`${p.categoria}: ${pesos(p.valor)}`}</title>
              </circle>
            ))}
            <text x="80" y="78" textAnchor="middle" className="grande">{corto(total)}</text>
            <text x="80" y="95" textAnchor="middle">en total</text>
          </svg>
          <ul>
            {[...partes].sort((a, b) => b.valor - a.valor).map((p) => (
              <li key={p.categoria}>
                <i style={{ background: p.color }} />
                <span>{p.categoria}</span>
                <b>{p.fraccion < 0.01 ? '<1' : Math.round(p.fraccion * 100)} %</b>
              </li>
            ))}
          </ul>
        </div>
      )}
      <small>Incluye las compras con tarjeta. No suma el pago de la tarjeta, para no contarlas dos veces.</small>
    </figure>
  )
}

export function Ritmo({ movs, topes, mes }: { movs: Movimiento[]; topes: Tope[]; mes: string }) {
  const [elegido, setElegido] = useState<number | null>(null)
  const dias = diasDelMes(mes)
  const serie = acumulado(movs, mes, hoy())
  const plan = planDeSalidas(topes, CATEGORIAS, mes)
  const max = techo(Math.max(plan, ...serie))
  const x = (dia: number) => IZQ + (dia / dias) * ancho
  const y = (v: number) => ABAJO - (v / max) * alto
  const dia = Math.min(elegido ?? serie.length, serie.length)
  const mover = (e: PointerEvent<SVGSVGElement>) => {
    const caja = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - caja.left) / caja.width) * W
    setElegido(Math.min(serie.length, Math.max(1, Math.round(((px - IZQ) / ancho) * dias))))
  }
  return (
    <figure>
      <figcaption>Ritmo del mes</figcaption>
      {serie.length === 0 ? (
        <p className="vacio">Este mes aún no empieza.</p>
      ) : (
        <>
          <p className="lectura">
            Hasta el día {dia} salieron <b>{pesos(serie[dia - 1])}</b>
            {plan > 0 && ` de ${pesos(plan)}`}
          </p>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Pagos y gastos acumulados por día" onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setElegido(null)}>
            <Eje max={max} />
            {plan > 0 && (
              <>
                <line x1={IZQ} x2={W - 6} y1={y(plan)} y2={y(plan)} className="tope" />
                <text x={IZQ + 4} y={y(plan) + (y(plan) < 24 ? 13 : -5)}>Plan</text>
              </>
            )}
            <polyline className="linea" points={`${x(0)},${y(0)} ${serie.map((v, i) => `${x(i + 1)},${y(v)}`).join(' ')}`} />
            <line x1={x(dia)} x2={x(dia)} y1={ARRIBA} y2={ABAJO} className="guia" />
            <circle cx={x(dia)} cy={y(serie[dia - 1])} r="5" className="punto" />
            {[1, 10, 20, dias].map((d) => <text key={d} x={x(d)} y={H - 6} textAnchor={d === dias ? 'end' : 'middle'}>{d}</text>)}
          </svg>
        </>
      )}
    </figure>
  )
}

interface Serie {
  nombre: string
  color: string
  valores: number[]
}

function Columnas({ titulo, series, mes, lectura }: { titulo: string; series: Serie[]; mes: number; lectura: (i: number) => string }) {
  const [elegido, setElegido] = useState<number | null>(null)
  const i = elegido ?? mes
  const max = techo(Math.max(...series.flatMap((s) => s.valores)))
  const paso = ancho / 12
  const barra = Math.min(12, (paso - 6) / series.length)
  return (
    <figure>
      <figcaption>{titulo}</figcaption>
      {series.length > 1 && (
        <p className="leyenda">
          {series.map((s) => <span key={s.nombre}><i style={{ background: s.color }} /> {s.nombre}</span>)}
        </p>
      )}
      <p className="lectura">{lectura(i)}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}. ${MESES.map((_, m) => lectura(m)).join('. ')}`} onPointerLeave={() => setElegido(null)}>
        <Eje max={max} />
        {MESES.map((nombre, m) => {
          const x0 = IZQ + m * paso
          return (
            <g key={nombre} onPointerEnter={() => setElegido(m)} onPointerDown={() => setElegido(m)}>
              <rect x={x0} y={ARRIBA} width={paso} height={H - ARRIBA} className={m === i ? 'zona elegida' : 'zona'} />
              {series.map((s, k) => {
                const h = (s.valores[m] / max) * alto
                const xb = x0 + (paso - barra * series.length) / 2 + k * barra
                const r = Math.min(3, h)
                const b = barra - (series.length > 1 ? 1.5 : 0)
                return h > 0 && <path key={s.nombre} fill={s.color} d={`M${xb},${ABAJO}v${-(h - r)}q0,${-r} ${r},${-r}h${b - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />
              })}
              <text x={x0 + paso / 2} y={H - 6} textAnchor="middle">{nombre}</text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export function DelAnio({ movs, topes, mes }: { movs: Movimiento[]; topes: Tope[]; mes: string }) {
  const filas = porMes(movs, topes, mes.slice(0, 4))
  const actual = Number(mes.slice(5, 7)) - 1
  return (
    <>
      <Columnas
        titulo={`Lo que entró y lo que salió en ${mes.slice(0, 4)}`}
        mes={actual}
        series={[
          { nombre: 'Ingresos', color: '#257de0', valores: filas.map((f) => f.ingresos) },
          { nombre: 'Pagos y gastos', color: '#f47230', valores: filas.map((f) => f.salidas) },
        ]}
        lectura={(i) => `${MESES[i]}: entraron ${pesos(filas[i].ingresos)} y salieron ${pesos(filas[i].salidas)}`}
      />
      <Columnas
        titulo={`Ahorro acumulado en ${mes.slice(0, 4)}`}
        mes={actual}
        series={[{ nombre: 'Ahorro', color: '#2b6b58', valores: filas.map((f) => f.ahorrado) }]}
        lectura={(i) => `${MESES[i]}: llevas ${pesos(filas[i].ahorrado)}, con ${pesos(filas[i].ahorro)} de ese mes`}
      />
    </>
  )
}
