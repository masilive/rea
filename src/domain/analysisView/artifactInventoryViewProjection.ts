import { z } from "zod";

import {
  artifactGraphManifestSchema,
  artifactInventoryCoverageSchema,
} from "../artifactGraph.js";
import { digestCanonicalValue } from "../canonicalDigest.js";
import { prefixedDigestSchema } from "../digests.js";
import type { AnalysisError } from "../analysisErrorBase.js";
import { err, ok, type Result } from "../result.js";
import { admitAnalysisViewData } from "./analysisViewDataAdmission.js";
import { viewResultBaseFields } from "./analysisViewBase.js";
import { analysisViewInputError } from "./analysisViewErrors.js";
import type { AnalysisViewParent } from "./analysisViewParent.js";
import type { AnalysisViewRequest } from "./analysisViewRequest.js";
import {
  artifactInventoryItemsSchema,
  artifactInventoryViewRequestSchema,
  projectArtifactInventoryView,
} from "./artifactInventoryView.js";
import { artifactInventorySummaryViewResultSchema } from "./summarySchemas/artifactInventorySummarySchema.js";

export const artifactInventoryPageViewResultSchema = z.strictObject({
  ...viewResultBaseFields,
  parent_operation: z.enum(["inspect_artifact", "inventory_artifact"]),
  kind: z.literal("inventory"),
  view: artifactInventoryViewRequestSchema,
  source_coverage: artifactInventoryCoverageSchema.exactOptional(),
  manifest: artifactGraphManifestSchema,
  inventory_evidence_ids: z.array(prefixedDigestSchema("ev")).min(1),
  source_complete: z.boolean(),
  items: artifactInventoryItemsSchema,
  byte_limited: z.literal(true).optional(),
});

export const artifactInventoryAnalysisViewResultSchema = z.discriminatedUnion(
  "kind",
  [
    artifactInventorySummaryViewResultSchema,
    artifactInventoryPageViewResultSchema,
  ],
);

export type ArtifactInventoryAnalysisViewResult = z.output<
  typeof artifactInventoryAnalysisViewResultSchema
>;

type UnsignedArtifactInventoryAnalysisView<T> = T extends {
  readonly view_digest: string;
}
  ? Omit<T, "view_digest">
  : T;

const parentEvidenceIdSchema = prefixedDigestSchema("ev");

const sealArtifactInventoryAnalysisView = (
  projection: UnsignedArtifactInventoryAnalysisView<ArtifactInventoryAnalysisViewResult>,
): ArtifactInventoryAnalysisViewResult =>
  artifactInventoryAnalysisViewResultSchema.parse({
    ...projection,
    view_digest: digestCanonicalValue(projection, "Analysis view"),
  });

const projectArtifactInventoryAnalysisView = (
  parent: AnalysisViewParent,
  view: AnalysisViewRequest,
): Result<ArtifactInventoryAnalysisViewResult, AnalysisError> => {
  if (!parentEvidenceIdSchema.safeParse(parent.evidenceId).success)
    return err(
      analysisViewInputError([
        {
          path: ["source"],
          reason: "invalid_format",
          message: "Parent Evidence ID is not a digest-backed identifier.",
        },
      ]),
    );
  const projected = projectArtifactInventoryView(parent, view);
  return projected.ok
    ? ok(
        sealArtifactInventoryAnalysisView(
          projected.value as UnsignedArtifactInventoryAnalysisView<ArtifactInventoryAnalysisViewResult>,
        ),
      )
    : projected;
};

export const prepareArtifactInventoryAnalysisViewProjection = (
  view: AnalysisViewRequest,
): {
  admitInlineEvidence(value: unknown): Result<void, AnalysisError>;
  project(
    parent: AnalysisViewParent,
    evidenceJsonPageBytes: number,
  ): Result<ArtifactInventoryAnalysisViewResult, AnalysisError>;
} => ({
  admitInlineEvidence: (value) => admitAnalysisViewData(value, true),
  project: (parent) => projectArtifactInventoryAnalysisView(parent, view),
});
