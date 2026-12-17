import type { ToolContract } from "./toolContractTypes.js";
import { ARTIFACT_INVENTORY_TOOL_CONTRACTS } from "./artifactInventoryToolContracts.js";
import { APPLE_ARTIFACT_TOOL_CONTRACTS } from "./appleArtifactToolContracts.js";

export const ARTIFACT_TOOL_CONTRACTS = [
  ...ARTIFACT_INVENTORY_TOOL_CONTRACTS,
  ...APPLE_ARTIFACT_TOOL_CONTRACTS,
] as const satisfies readonly ToolContract[];
