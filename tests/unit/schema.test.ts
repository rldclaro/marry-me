// Testes do schema Prisma (Fase 1 + Fase 2: Checklist e Convidados) — sem banco.
// Usa o DMMF (modelo de dados que o Prisma gera) + o SQL da migração inicial.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { FASES } from "@/lib/checklist/fases";
import { STATUS_CONVIDADO } from "@/lib/convidados/status";

const models = Prisma.dmmf.datamodel.models;
const enums = Prisma.dmmf.datamodel.enums;

function model(nome: string) {
  const m = models.find((x) => x.name === nome);
  if (!m) throw new Error(`Model ${nome} não encontrado`);
  return m;
}
function campo(modelo: string, nome: string) {
  const f = model(modelo).fields.find((x) => x.name === nome);
  if (!f) throw new Error(`Campo ${modelo}.${nome} não encontrado`);
  return f;
}

const migrationsDir = join(process.cwd(), "prisma", "migrations");
const migrationSql = readdirSync(migrationsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => readFileSync(join(migrationsDir, d.name, "migration.sql"), "utf8"))
  .join("\n");

describe("schema — escopo (Fase 1 + Checklist + Convidados)", () => {
  it("tem exatamente os models (Fase 1 + Convite; Tarefa, Convidado, Necessidade e ItemIncluso da Fase 2)", () => {
    expect(models.map((m) => m.name).sort()).toEqual(
      ["Casamento", "Contrato", "Convidado", "Convite", "ItemIncluso", "Membership", "Necessidade", "Parcela", "Tarefa", "User"].sort(),
    );
  });

  it("Necessidade pertence ao Casamento; ItemIncluso pertence ao Contrato e pode cobrir uma Necessidade", () => {
    expect(campo("Necessidade", "casamento").relationFromFields).toEqual(["casamentoId"]);
    expect(campo("Necessidade", "categoria").isRequired).toBe(false);
    expect(campo("Necessidade", "categoria").type).toBe("Categoria");
    expect(campo("Necessidade", "status").default).toBe("ABERTO");
    expect(enums.find((e) => e.name === "StatusNecessidade")?.values.map((v) => v.name)).toEqual(["ABERTO", "COBERTO"]);
    expect(campo("ItemIncluso", "contrato").relationFromFields).toEqual(["contratoId"]);
    expect(campo("ItemIncluso", "necessidade").relationFromFields).toEqual(["necessidadeId"]);
    for (const f of ["necessidadeId", "categoria", "quantidade"]) expect(campo("ItemIncluso", f).isRequired).toBe(false);
    expect(model("ItemIncluso").fields.filter((f) => f.kind !== "object").map((f) => f.name).sort()).toEqual(
      ["categoria", "contratoId", "descricao", "id", "necessidadeId", "quantidade"].sort(),
    );
    expect(migrationSql).toContain(`CREATE INDEX "Necessidade_casamentoId_idx" ON "Necessidade"("casamentoId")`);
    expect(migrationSql).toContain(`CREATE INDEX "ItemIncluso_contratoId_idx" ON "ItemIncluso"("contratoId")`);
    expect(migrationSql).toMatch(/"ItemIncluso_contratoId_fkey".*ON DELETE CASCADE/); // contrato removido → inclusos vão junto
    expect(migrationSql).toMatch(/"ItemIncluso_necessidadeId_fkey".*ON DELETE SET NULL/); // necessidade removida → item fica, sem vínculo
  });
});

describe("schema — enums", () => {
  it("Papel = OWNER | PARCEIRO", () => {
    const papel = enums.find((e) => e.name === "Papel");
    expect(papel?.values.map((v) => v.name)).toEqual(["OWNER", "PARCEIRO"]);
  });

  it("Categoria tem as 11 categorias do spec, na ordem", () => {
    const cat = enums.find((e) => e.name === "Categoria");
    expect(cat?.values.map((v) => v.name)).toEqual([
      "ESPACO", "ALIMENTACAO", "DECORACAO", "FOTOGRAFIA", "CERIMONIAL", "VESTUARIO",
      "MUSICA", "ALIANCAS", "CONVITES", "CELEBRANTE", "OUTROS",
    ]);
  });
});

describe("schema — dinheiro é sempre Decimal(12,2)", () => {
  const monetarios: Array<[string, string]> = [
    ["Casamento", "orcamentoPlanejado"],
    ["Contrato", "valorTotal"],
    ["Contrato", "entrada"],
    ["Parcela", "valor"],
  ];

  it.each(monetarios)("%s.%s é Decimal(12,2)", (m, c) => {
    const f = campo(m, c);
    expect(f.type).toBe("Decimal");
    expect(f.nativeType).toEqual(["Decimal", ["12", "2"]]);
  });

  it("nenhum campo do schema usa Float", () => {
    const floats = models.flatMap((m) => m.fields.filter((f) => f.type === "Float").map((f) => `${m.name}.${f.name}`));
    expect(floats).toEqual([]);
  });

  it("entrada tem default 0 e orcamentoPlanejado é opcional", () => {
    expect(campo("Contrato", "entrada").hasDefaultValue).toBe(true);
    expect(migrationSql).toContain(`"entrada" DECIMAL(12,2) NOT NULL DEFAULT 0`);
    expect(campo("Casamento", "orcamentoPlanejado").isRequired).toBe(false);
  });
});

describe("schema — tenant-aware (Casamento é o dono)", () => {
  it("Contrato pertence a um Casamento (casamentoId obrigatório)", () => {
    expect(campo("Contrato", "casamentoId").isRequired).toBe(true);
    expect(campo("Contrato", "casamento").relationFromFields).toEqual(["casamentoId"]);
  });

  it("Parcela pertence a um Contrato (contratoId obrigatório)", () => {
    expect(campo("Parcela", "contratoId").isRequired).toBe(true);
    expect(campo("Parcela", "contrato").relationFromFields).toEqual(["contratoId"]);
  });

  it("dados do casamento não se ligam direto ao User (só Membership e a autoria de convites)", () => {
    const userRelacoes = model("User").fields.filter((f) => f.kind === "object").map((f) => f.type);
    expect([...new Set(userRelacoes)].sort()).toEqual(["Convite", "Membership"]);
    expect(userRelacoes).not.toContain("Contrato");
    expect(userRelacoes).not.toContain("Parcela");
  });

  it("Convite: pertence a um Casamento, guarda só o HASH do token (único)", () => {
    expect(campo("Convite", "casamento").relationFromFields).toEqual(["casamentoId"]);
    expect(campo("Convite", "tokenHash").isUnique).toBe(true);
    expect(model("Convite").fields.map((f) => f.name)).not.toContain("token");
    expect(migrationSql).toContain(`CREATE INDEX "Convite_casamentoId_idx"`);
  });

  it("Casamento.tema: enum Tema com padrão ROSE", () => {
    expect(enums.find((e) => e.name === "Tema")?.values.map((v) => v.name)).toEqual(["ROSE", "AZUL", "VERDE", "DOURADO"]);
    expect(campo("Casamento", "tema").default).toBe("ROSE");
  });

  it("nenhuma migração contém comando destrutivo (DROP/TRUNCATE/DELETE FROM)", () => {
    expect(migrationSql).not.toMatch(/\bDROP\b|\bTRUNCATE\b|DELETE\s+FROM/i);
  });

  it("Tarefa (Etapa 9): pertence a um Casamento, com índice por casamentoId e cascata", () => {
    expect(campo("Tarefa", "casamentoId").isRequired).toBe(true);
    expect(campo("Tarefa", "casamento").relationFromFields).toEqual(["casamentoId"]);
    expect(campo("Tarefa", "concluida").default).toBe(false);
    expect(campo("Tarefa", "ordem").type).toBe("Int");
    expect(model("Tarefa").fields.filter((f) => f.kind !== "object").map((f) => f.name).sort()).toEqual(
      ["casamentoId", "concluida", "fase", "id", "ordem", "titulo"].sort(),
    );
    expect(migrationSql).toContain(`CREATE INDEX "Tarefa_casamentoId_idx" ON "Tarefa"("casamentoId")`);
    expect(migrationSql).toMatch(/"Tarefa_casamentoId_fkey".*ON DELETE CASCADE/);
  });

  it("enum FaseChecklist = as 8 fases, de 12 meses até a semana, igual a src/lib/checklist/fases.ts", () => {
    const fase = enums.find((e) => e.name === "FaseChecklist");
    expect(fase?.values.map((v) => v.name)).toEqual([...FASES]);
    expect([...FASES]).toEqual([
      "DOZE_MESES", "DEZ_MESES", "OITO_MESES", "SEIS_MESES", "QUATRO_MESES", "DOIS_MESES", "UM_MES", "NA_SEMANA",
    ]);
  });

  it.each([
    ["20261119180000_checklist", "Tarefa"],
    ["20261120090000_convidados", "Convidado"],
    ["20261120150000_necessidades_inclusos", "Necessidade|ItemIncluso"],
  ])("migração %s é ADITIVA (só cria %s; não altera nem apaga tabelas existentes)", (pasta, tabelas) => {
    const sql = readFileSync(join(migrationsDir, pasta, "migration.sql"), "utf8");
    const novas = tabelas.split("|");
    expect(sql).not.toMatch(/\bDROP\b|\bTRUNCATE\b|DELETE\s+FROM|^\s*UPDATE\b/im);
    for (const alter of sql.match(/ALTER TABLE "\w+"/g) ?? []) expect(novas.map((t) => `ALTER TABLE "${t}"`)).toContain(alter);
    for (const t of novas) expect(sql).toContain(`CREATE TABLE "${t}"`);
  });

  it("Convidado (Etapa 10): pertence a um Casamento; quantidade 1, PENDENTE e não presente por padrão", () => {
    expect(campo("Convidado", "casamento").relationFromFields).toEqual(["casamentoId"]);
    expect(campo("Convidado", "quantidade").default).toBe(1);
    expect(campo("Convidado", "status").default).toBe("PENDENTE");
    expect(campo("Convidado", "presente").default).toBe(false);
    expect(campo("Convidado", "mesa").isRequired).toBe(false);
    expect(campo("Convidado", "observacao").isRequired).toBe(false);
    expect(model("Convidado").fields.filter((f) => f.kind !== "object").map((f) => f.name).sort()).toEqual(
      ["casamentoId", "grupo", "id", "mesa", "nome", "observacao", "presente", "quantidade", "status"].sort(),
    );
    expect(migrationSql).toContain(`CREATE INDEX "Convidado_casamentoId_idx" ON "Convidado"("casamentoId")`);
    expect(migrationSql).toMatch(/"Convidado_casamentoId_fkey".*ON DELETE CASCADE/);
  });

  it("enum StatusConvidado = PENDENTE | CONFIRMADO | RECUSADO, igual a src/lib/convidados/status.ts", () => {
    expect(enums.find((e) => e.name === "StatusConvidado")?.values.map((v) => v.name)).toEqual([...STATUS_CONVIDADO]);
    expect([...STATUS_CONVIDADO]).toEqual(["PENDENTE", "CONFIRMADO", "RECUSADO"]);
  });

  it("Membership é único por (userId, casamentoId)", () => {
    expect(model("Membership").uniqueFields).toContainEqual(["userId", "casamentoId"]);
    expect(migrationSql).toContain(`CREATE UNIQUE INDEX "Membership_userId_casamentoId_key"`);
  });

  it("User.email é único", () => {
    expect(campo("User", "email").isUnique).toBe(true);
  });

  it("índices por casamentoId e contratoId existem na migração", () => {
    expect(migrationSql).toContain(`CREATE INDEX "Contrato_casamentoId_idx" ON "Contrato"("casamentoId")`);
    expect(migrationSql).toContain(`CREATE INDEX "Parcela_contratoId_idx" ON "Parcela"("contratoId")`);
  });
});

describe("schema — campos e defaults da Parcela", () => {
  it("pago default false, dataPagamento opcional, vencimento é data (sem hora)", () => {
    expect(campo("Parcela", "pago").default).toBe(false);
    expect(campo("Parcela", "dataPagamento").isRequired).toBe(false);
    expect(campo("Parcela", "vencimento").nativeType).toEqual(["Date", []]);
  });

  it("Contrato.diaVencimento é opcional e inteiro", () => {
    const f = campo("Contrato", "diaVencimento");
    expect(f.type).toBe("Int");
    expect(f.isRequired).toBe(false);
  });
});
