import { z } from "zod";

import { artifactOccurrenceSchema } from "../domain/artifactGraph.js";
import { artifactIntegrityPolicySchema } from "../domain/artifactIntegrityPolicy.js";
import { artifactReaderLimitsInputSchema } from "../domain/artifactReaderLimits.js";
import { absoluteLocalPathStringSchema } from "../domain/localPath.js";
import { analysisDetailSchema } from "./analysisDetail.js";
import { distinctItems } from "../domain/schemaConstraints.js";

export const artifactInventoryInputSchema = z.strictObject({
  integrity_policy: artifactIntegrityPolicySchema,
  artifact_limits: artifactReaderLimitsInputSchema
    .exactOptional()
    .describe(
      "Per-call Bun, .NET bundle, Node SEA, Godot, Android sparse image, Android vbmeta, and SWF producer admission, plus optional aggregate expanded plaintext work. Omitted fields retain existing defaults; changes apply on the next call without restart. Independent of summary/paging and MCP response limits.",
    ),
});

export const artifactInspectionInputSchema =
  artifactInventoryInputSchema.extend({
    path: absoluteLocalPathStringSchema
      .exactOptional()
      .describe(
        "Absolute path of the file or directory to inspect, independently of the open target. A directory is inventoried as a tree whose subject is its content-addressed root digest. Omit to inspect the target open_binary opened.",
      ),
    detail: analysisDetailSchema
      .unwrap()
      .optional()
      .describe(
        "Omitted or complete returns the complete inspection Evidence. summary retains that complete Evidence in this session and returns its inspect_analysis_view summary; use normalized_result.parent_evidence_id for inventory views.",
      ),
  });

export const artifactExtractionInputSchema = z.strictObject({
  artifact_limits: artifactInventoryInputSchema.shape.artifact_limits,
  integrity_policy: artifactIntegrityPolicySchema,
  output_root: absoluteLocalPathStringSchema
    .exactOptional()
    .describe(
      "Absolute destination path on the REA host. It must not exist and its parent must exist. Omit to use a fresh temporary directory. Successful output persists after the call.",
    ),
  occurrence_ids: distinctItems(
    z.array(artifactOccurrenceSchema.shape.occurrence_id).min(1),
    "Occurrence IDs must be unique",
  )
    .exactOptional()
    .describe(
      "Exact regular-file or slice occurrence IDs from the current inventory. Omit to extract all regular entries exposed by the active reader. Directories, links, the root and members inside nested archives cannot be selected.",
    ),
  detail: analysisDetailSchema,
});

export const artifactExtractionExecutionSchema = artifactExtractionInputSchema
  .omit({ detail: true })
  .extend({
    output_root: artifactExtractionInputSchema.shape.output_root.unwrap(),
  });
