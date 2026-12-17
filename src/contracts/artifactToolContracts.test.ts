import { expect, it } from "vitest";

import {
  ARTIFACT_ANALYSIS_OPERATIONS,
  ARTIFACT_PROVIDER_TOOL_NAMES,
} from "./artifactAnalysisOperations.js";
import { ARTIFACT_TOOL_CONTRACTS } from "./artifactToolContracts.js";

it("keeps artifact operation names aligned with their public contracts", () => {
  expect(ARTIFACT_TOOL_CONTRACTS.map(({ name }) => name)).toEqual([
    ...ARTIFACT_PROVIDER_TOOL_NAMES,
  ]);
  expect(ARTIFACT_ANALYSIS_OPERATIONS).toEqual([
    "inventory_artifact",
    ...ARTIFACT_PROVIDER_TOOL_NAMES,
  ]);
});
