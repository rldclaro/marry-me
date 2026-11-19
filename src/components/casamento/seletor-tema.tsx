// Bolinhas de tema (mockup configuracoes.html). Cada uma é um mini-formulário que chama a server action.
import { escolherTema } from "@/app/(app)/configuracoes/actions";
import { PALETAS, TEMAS, type TemaCor } from "@/lib/temas";

export function SeletorTema({ atual }: { atual: TemaCor }) {
  return (
    <div className="flex items-center gap-3.5">
      {TEMAS.map((t) => {
        const ativo = t === atual;
        return (
          <form key={t} action={escolherTema.bind(null, t)}>
            <button
              type="submit"
              aria-label={`${PALETAS[t].rotulo}${ativo ? " (selecionado)" : ""}`}
              aria-pressed={ativo}
              className={`size-[30px] rounded-full border-2 transition-transform hover:scale-110 ${ativo ? "border-texto" : "border-transparent"}`}
              style={{ background: PALETAS[t].amostra }}
            />
          </form>
        );
      })}
      <span className="ml-auto text-[13px] text-suave">{PALETAS[atual].rotulo}</span>
    </div>
  );
}
