// Barra pago/falta — mockup contratos.html (trilho #F0E8E0, preenchimento verde).
export function BarraProgresso({ percentual, rotulo }: { percentual: number; rotulo: string }) {
  const p = Math.max(0, Math.min(100, percentual));
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={p}
      className="h-[7px] overflow-hidden rounded-full bg-divisor"
    >
      <div className="h-full bg-pago" style={{ width: `${p}%` }} />
    </div>
  );
}
