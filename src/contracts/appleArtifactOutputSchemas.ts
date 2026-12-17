import type { z } from "zod";

import { analysisDetailOutputSchemaOf } from "./analysisDetail.js";
import { evidenceResultOf } from "./toolOutputSchemaPrimitives.js";
import { interfaceBuilderSummaryViewResultSchema } from "../domain/analysisView/summarySchemas/interfaceBuilderSummarySchema.js";
import { interfaceBuilderAnalysisSchema } from "../domain/apple/interfaceBuilderGraph.js";
import { dylibResolutionResultSchema } from "../domain/apple/dylibResolution.js";
import { keyedArchiveResultSchema } from "../domain/apple/keyedArchive.js";
import { appleAssetCatalogResultSchema } from "../domain/apple/appleAssetCatalog.js";

export const appleArtifactOutputSchemas = {
  decode_interface_builder: analysisDetailOutputSchemaOf(
    interfaceBuilderAnalysisSchema,
    interfaceBuilderSummaryViewResultSchema,
  ),
  inspect_keyed_archive: evidenceResultOf(keyedArchiveResultSchema),
  inspect_asset_catalog: evidenceResultOf(appleAssetCatalogResultSchema),
  trace_dylib_resolution: evidenceResultOf(dylibResolutionResultSchema),
} as const satisfies Readonly<Record<string, z.ZodObject>>;
