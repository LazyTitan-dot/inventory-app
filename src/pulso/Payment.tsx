import { Banknote, Check, CreditCard, Info, Landmark, Wallet } from 'lucide-react';
import { integer, money, paymentLabels } from '../lib/format';
import './Payment.css';

interface PaymentProps {
  payment: string;
  setPayment: (method: string) => void;
  tendered: string;
  setTendered: (amount: string) => void;
  total: number;
  change: number;
  formId: string;
}

const methods = [
  { value: 'cash', Icon: Banknote },
  { value: 'card', Icon: CreditCard },
  { value: 'transfer', Icon: Landmark },
  { value: 'other', Icon: Wallet },
];

// Round up to handy cash amounts. Each option replaces the amount received.
function cashOptions(total: number) {
  const unit = total < 500 ? 50 : 100;
  const next = (Math.floor(total / unit) + 1) * unit;
  const larger = total < 500 ? 100 : total < 5000 ? 500 : 1000;
  return [next, (Math.floor(next / larger) + 1) * larger];
}

export default function Payment({ payment, setPayment, tendered, setTendered, total, change, formId }: PaymentProps) {
  const entered = tendered !== '' && Number.isFinite(Number(tendered)) && Number(tendered) >= 0;
  const short = entered && Number(tendered) < total;
  return (
    <div className="pv-pay">
      <fieldset className="pv-pay-methods">
        <legend>Medio de pago</legend>
        <div className="pv-pay-grid">
          {methods.map(({ value, Icon }) => (
            <label key={value} className="pv-pay-face" data-method={value}>
              <input type="radio" name={formId + '-payment'} value={value} data-cue="soft"
                checked={payment === value} onChange={() => setPayment(value)}
                onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
              <Icon size={29} aria-hidden="true" />
              {paymentLabels[value]}
              {payment === value && <Check className="pv-pay-check" size={16} aria-hidden="true" />}
            </label>
          ))}
        </div>
      </fieldset>

      {payment === 'cash' ? (
        <div className="pv-pay-cash ice14">
          <label htmlFor={formId + '-tender'}>Efectivo recibido</label>
          <div className="pv-pay-amount">
            <span aria-hidden="true">RD$</span>
            <input id={formId + '-tender'} aria-label="Efectivo recibido RD$" placeholder="0.00"
              type="number" inputMode="decimal" enterKeyHint="done" autoComplete="off" step="0.01" min={total}
              required value={tendered} onChange={event => setTendered(event.target.value)}
              onKeyDown={event => {
                if (event.key !== 'Enter') return;
                event.preventDefault();
                event.currentTarget.blur();
              }} />
          </div>
          <div className="pv-pay-presets">
            {[total, ...cashOptions(total)].map((amount, index) => (
              <button key={amount} type="button" data-cue="step"
                aria-label={index === 0 ? 'Monto exacto' : 'RD$' + integer(amount)}
                aria-pressed={entered && Number(tendered) === amount}
                onClick={() => setTendered(amount.toFixed(2))}>
                {index === 0 ? 'Monto exacto' : integer(amount)}
              </button>
            ))}
          </div>
          <div className="pv-pay-change" role="status" aria-atomic="true" data-short={short}>
            <span>{short ? 'Falta por cobrar' : 'Cambio'}</span>
            <strong>{entered ? money(short ? total - Number(tendered) : change) : '—'}</strong>
          </div>
        </div>
      ) : (
        <div className="pv-pay-reminder ice14">
          <Info size={21} aria-hidden="true" />
          <p>{payment === 'card' ? 'Verifica el cobro en tu terminal.'
            : payment === 'transfer' ? 'Verifica que el pago llegó a tu cuenta.' : 'Verifica que recibiste el pago.'}
            {' '}Pulso solo registra la venta.</p>
        </div>
      )}
    </div>
  );
}
