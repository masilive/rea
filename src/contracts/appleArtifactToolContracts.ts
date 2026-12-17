import { z } from "zod";

import { analysisDetailSchema } from "./analysisDetail.js";
import { appleArtifactOutputSchemas } from "./appleArtifactOutputSchemas.js";
import { artifactToolContract } from "./artifactToolContract.js";
import { evidenceEffects, nativeEvidenceEffects } from "./toolEffects.js";
import type { ToolContract } from "./toolContractTypes.js";
import { appleAssetCatalogInputSchema } from "../domain/apple/appleAssetCatalog.js";
import { dylibResolutionInputSchema } from "../domain/apple/dylibResolution.js";
import { keyedArchiveInputSchema } from "../domain/apple/keyedArchive.js";

export const DECODE_INTERFACE_BUILDER_TOOL_CONTRACT = artifactToolContract({
  schemas: appleArtifactOutputSchemas,
  name: "decode_interface_builder",
  audit: evidenceEffects,
  description:
    "Decode compiled storyboard and nib archives inside the active Apple app bundle, including keyed property lists and NIBArchive object tables, into a bounded object, hierarchy, and connection graph. This is static archive parsing; unrecognized archive classes and unresolved code handlers remain explicit unknowns. A full app graph is often several megabytes; detail summary retains it and returns documents with node, edge and coverage counts, then page rows, optionally one document's, with inspect_analysis_view kind interface-builder.",
  inputSchema: z.strictObject({
    max_documents: z.int().min(1).max(64).default(64),
    max_objects: z.int().min(1).max(20_000).default(20_000),
    max_connections: z.int().min(1).max(40_000).default(40_000),
    detail: analysisDetailSchema
      .unwrap()
      .optional()
      .describe(
        "Omitted or complete returns the complete decoded graph Evidence. summary retains that complete Evidence in this session and returns its inspect_analysis_view summary; use normalized_result.parent_evidence_id for interface-builder pages.",
      ),
  }),
  exampleInput: {},
  retainedSummary: { evidenceParameters: "omit-detail" },
});

export const INSPECT_KEYED_ARCHIVE_TOOL_CONTRACT = artifactToolContract({
  schemas: appleArtifactOutputSchemas,
  name: "inspect_keyed_archive",
  audit: evidenceEffects,
  description:
    "Inspect one Foundation keyed archive plist in the active standalone file or app bundle, written by NSKeyedArchiver or a subclass archiver such as SceneKit's SCNKeyedArchiver, as original object-table nodes, class descriptors, named roots, and UID edges; the result names the declared archiver. Preserves shared and cyclic references without instantiating classes. A bundle requires its relative archive path; standalone selection may omit path. Root selection and object pagination preserve original identities.",
  inputSchema: keyedArchiveInputSchema,
  exampleInput: { path: "Contents/Resources/Model.plist" },
});

export const INSPECT_ASSET_CATALOG_TOOL_CONTRACT = artifactToolContract({
  schemas: appleArtifactOutputSchemas,
  name: "inspect_asset_catalog",
  audit: nativeEvidenceEffects,
  description:
    "Inspect compiled Assets.car metadata in an active Apple app bundle. Returns stable paginated catalog and rendition records with raw assetutil metadata and catalog digests; rendition bytes are not extracted.",
  inputSchema: appleAssetCatalogInputSchema,
  exampleInput: { offset: 0, limit: 1000 },
});

export const TRACE_DYLIB_RESOLUTION_TOOL_CONTRACT = artifactToolContract({
  schemas: appleArtifactOutputSchemas,
  name: "trace_dylib_resolution",
  audit: evidenceEffects,
  description:
    "Trace how dyld would resolve each Mach-O dylib load for the active Mach-O, or for every executable in the active .app bundle (the main app, XPC services, extensions, login items, helpers). Expands @executable_path, @loader_path, and @rpath through each process's LC_RPATH stack in dependents-first load order, and reports every candidate path with its outcome, the resolved image and digest, weak, re-export, upward, and lazy-load flags, including LC_LAZY_LOAD_DYLIB_INFO linkedit payloads, and derived findings such as unresolved required loads or absent earlier @rpath candidates. Pure header parsing: nothing is executed, and absolute or system paths outside the analyzed root stay undetermined. Select roots or one architecture to narrow large bundles.",
  inputSchema: dylibResolutionInputSchema,
  exampleInput: {
    roots: ["Contents/MacOS/App"],
    architecture: "arm64",
  },
});

export const APPLE_ARTIFACT_TOOL_CONTRACTS = [
  DECODE_INTERFACE_BUILDER_TOOL_CONTRACT,
  INSPECT_KEYED_ARCHIVE_TOOL_CONTRACT,
  INSPECT_ASSET_CATALOG_TOOL_CONTRACT,
  TRACE_DYLIB_RESOLUTION_TOOL_CONTRACT,
] as const satisfies readonly ToolContract[];
