import { z } from "zod";

import { jsonValueSchema } from "../domain/jsonValue.js";
import { requireOutputSchema } from "./toolOutputSchemaPrimitives.js";
import type { ToolContract } from "./toolContractTypes.js";
import { toolContractMetadata, type EffectAudit } from "./toolEffects.js";

const exampleInputSchema = z.record(z.string(), jsonValueSchema);

export const artifactToolContract = <
  Schemas extends Readonly<Record<string, z.ZodObject>>,
  Name extends keyof Schemas & string,
  InputSchema extends z.ZodType<Readonly<Record<string, unknown>>>,
>({
  schemas,
  name,
  audit,
  description,
  inputSchema,
  exampleInput,
  retainedSummary,
  prerequisite = "active-target",
}: {
  readonly schemas: Schemas;
  readonly name: Name;
  readonly audit: EffectAudit;
  readonly description: string;
  readonly inputSchema: InputSchema;
  readonly exampleInput: Readonly<Record<string, unknown>>;
  readonly retainedSummary?: ToolContract["retainedSummary"];
  readonly prerequisite?: "active-target" | "request-dependent";
}): ToolContract<Name, InputSchema, Schemas[Name]> => ({
  name,
  ...toolContractMetadata(name, audit),
  description,
  kind: "artifact-provider",
  cli: true,
  ...(prerequisite === "active-target"
    ? { availability: "active-target" as const }
    : {}),
  ...(retainedSummary === undefined ? {} : { retainedSummary }),
  inputSchema,
  outputSchema: requireOutputSchema(schemas, name),
  examples: [
    {
      title: `Example ${name.replaceAll("_", " ")} request`,
      input: exampleInputSchema.parse(exampleInput),
    },
  ],
});
