// Campo de formulário simples e acessível (label + input + erro).
export function Campo(props: {
  nome: string;
  rotulo: string;
  tipo?: string;
  autoComplete?: string;
  valorInicial?: string;
  erro?: string;
}) {
  const idErro = `${props.nome}-erro`;
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{props.rotulo}</span>
      <input
        name={props.nome}
        type={props.tipo ?? "text"}
        autoComplete={props.autoComplete}
        defaultValue={props.valorInicial}
        required
        aria-invalid={props.erro ? true : undefined}
        aria-describedby={props.erro ? idErro : undefined}
        className="rounded-md border border-borda bg-superficie px-3 py-2 text-base"
      />
      {props.erro && (
        <span id={idErro} className="text-vencido">
          {props.erro}
        </span>
      )}
    </label>
  );
}
