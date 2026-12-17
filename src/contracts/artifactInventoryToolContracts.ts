import { artifactInventoryOutputSchemas } from "./artifactInventoryOutputSchemas.js";
import {
  artifactExtractionInputSchema,
  artifactInspectionInputSchema,
} from "./artifactInventoryInputs.js";
import { artifactToolContract } from "./artifactToolContract.js";
import { artifactInspectionEffects, toolEffects } from "./toolEffects.js";
import type { ToolContract } from "./toolContractTypes.js";

export const INSPECT_ARTIFACT_TOOL_CONTRACT = artifactToolContract({
  schemas: artifactInventoryOutputSchemas,
  name: "inspect_artifact",
  audit: artifactInspectionEffects,
  description:
    "Inventory an archive, app package, directory, firmware container or supported packaged executable without running it: the path given, else the open target. A directory's subject is its content-addressed root digest; a walk a limit stops is partial and has none. Returns nested content-addressed inventory Evidence with integrity observations, unexplored branches and next probes. Default complete returns the full graph; detail summary retains it for inspect_analysis_view kind inventory using parent_evidence_id, exact paths/IDs, path globs, size order, fields and paging. Summary changes delivery, not inventory coverage. Bun/Node SEA/Deno carriers expose stored modules/assets and recorded metadata; opaque bytecode and npm snapshots are not decoded. Local Evidence can include environment-file values and certificate bytes. iNES and NES 2.0 add file-region/reconstruction facts, not mapper execution. Integrity mismatches fail unless record-and-continue explicitly retains untrusted contradictions. Supported macOS DMGs are mounted read-only. Use extract_artifact to materialize regular contents; DMGs instead need a caller-managed read-only mount.",
  inputSchema: artifactInspectionInputSchema,
  exampleInput: { detail: "summary" },
  retainedSummary: { evidenceParameters: "preserve-detail" },
  prerequisite: "request-dependent",
});

export const EXTRACT_ARTIFACT_TOOL_CONTRACT = artifactToolContract({
  schemas: artifactInventoryOutputSchemas,
  name: "extract_artifact",
  audit: toolEffects({
    mutatesSession: true,
    writesFilesystem: true,
    launchesProcess: true,
    idempotent: false,
  }),
  description:
    "Write all or selected regular files from the active supported archive to an absent absolute output_root, or a fresh temporary directory if omitted. Use exact inventory occurrence_ids to select files. Returns IDs and actual output paths; successful files persist. A large extraction's written-file list is retained behind its summary, which inspect_analysis_view kind artifact-extraction pages by exact path, glob or artifact ID. Nested archives are copied, not recursively unpacked. Never overwrites; rejects traversal/symlink escapes and verifies cleanup. Full-input integrity checks still apply: mismatches fail unless record-and-continue retains explicitly untrusted contradictions. DMG extraction is unavailable; use a caller-managed read-only mount on macOS.",
  inputSchema: artifactExtractionInputSchema,
  exampleInput: {},
  retainedSummary: { evidenceParameters: "omit-detail" },
});

export const ARTIFACT_INVENTORY_TOOL_CONTRACTS = [
  INSPECT_ARTIFACT_TOOL_CONTRACT,
  EXTRACT_ARTIFACT_TOOL_CONTRACT,
] as const satisfies readonly ToolContract[];
