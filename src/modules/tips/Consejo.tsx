import { useState } from 'react'

const CONSEJOS = [
  'Aparta el ahorro el día que te llega el ingreso, no con lo que sobre a fin de mes.',
  'Antes de una compra que no planeaste, espera 24 horas. Si mañana la sigues necesitando, la haces.',
  'Pagar el total de la tarjeta cada mes te evita los intereses de las compras a una cuota.',
  'Diferir a 36 cuotas baja el pago de este mes, pero alarga los intereses tres años.',
  'Si tienes varias deudas, abona primero a la que cobra la tasa más alta.',
  'Al abonar a un crédito, pide que reduzcan el plazo y no la cuota. Pagas menos intereses.',
  'Revisa tus suscripciones una vez al mes. Cancela la que no hayas usado.',
  'Ve a mercar con lista y sin hambre. Las dos cosas bajan la cuenta.',
  'Anota el gasto apenas lo hagas. Los que se olvidan suelen ser los pequeños.',
  'Un gasto de $10.000 al día son $300.000 al mes.',
  'Guarda para los pagos anuales mes a mes: divide el valor en 12 y no te toman por sorpresa.',
  'Un fondo de emergencia de tres meses de gastos evita que un imprevisto termine en la tarjeta.',
  'Si te llega dinero extra, decide su destino antes de gastarlo: deuda, ahorro o un gusto.',
  'Borra la tarjeta de las apps donde compras por impulso. Tener que escribirla te da tiempo de pensar.',
  'Pregunta en tu banco qué necesitas para no pagar cuota de manejo.',
  'Compara el precio por kilo o por litro, no el del empaque.',
  'Una promoción solo es ahorro si ya ibas a comprar eso.',
  'Pasarte en una categoría no daña el mes: compénsalo bajando otra.',
  'Ponle nombre y fecha a tu ahorro. Es más fácil cuidar una meta que un saldo.',
  'Junta las vueltas del carro en un solo recorrido. También se ahorra gasolina así.',
  'Reserva un monto para gustos. Un plan sin gustos dura poco.',
  'Cuando termines de pagar una deuda, pasa esa misma cuota al ahorro.',
  'Dedica diez minutos cada domingo a mirar tu resumen de la semana.',
  'Si te suben el ingreso, sube primero el ahorro y después los gastos.',
]

/** Uno distinto cada día; "Otro" muestra el siguiente. */
export function Consejo() {
  const [i, setI] = useState(() => {
    const d = new Date()
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000) % CONSEJOS.length
  })
  return (
    <aside className="consejo" aria-label="Consejo del día">
      <p aria-live="polite">{CONSEJOS[i]}</p>
      <button type="button" className="enlace" aria-label="Ver otro consejo" onClick={() => setI((i + 1) % CONSEJOS.length)}>
        Otro
      </button>
    </aside>
  )
}
