import type { z } from "zod";

import { analysisDetailOutputSchemaOf } from "./analysisDetail.js";
import { artifactInventorySummaryViewResultSchema } from "../domain/analysisView/summarySchemas/artifactInventorySummarySchema.js";
import { artifactExtractionSummaryViewResultSchema } from "../domain/analysisView/summarySchemas/artifactExtractionSummarySchemas.js";
import { artifactExtractionResultSchema } from "../domain/artifactGraph.js";
import { artifactInspectionResultSchema } from "../domain/artifactInspection.js";

export const artifactInventoryOutputSchemas = {
  inspect_artifact: analysisDetailOutputSchemaOf(
    artifactInspectionResultSchema,
    artifactInventorySummaryViewResultSchema,
  ),
  extract_artifact: analysisDetailOutputSchemaOf(
    artifactExtractionResultSchema,
    artifactExtractionSummaryViewResultSchema,
  ),
} as const satisfies Readonly<Record<string, z.ZodObject>>;
