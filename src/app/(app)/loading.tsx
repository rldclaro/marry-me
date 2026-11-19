// Esqueleto enquanto os dados da página chegam (streaming). Com isso o shell e a splash são
// enviados primeiro, e o evento "load" do navegador só dispara quando os dados terminam de
// chegar — é ele que fecha a etapa "dados" da barra de progresso real da splash.
export default function Carregando() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="mx-auto flex max-w-[1180px] animate-pulse flex-col gap-4 md:gap-[26px]">
      <div className="h-10 w-56 rounded-lg bg-divisor" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-superficie shadow-cartao" />
        ))}
      </div>
      <div className="h-28 rounded-2xl bg-superficie shadow-cartao" />
      <div className="h-64 rounded-2xl bg-superficie shadow-cartao" />
    </div>
  );
}
