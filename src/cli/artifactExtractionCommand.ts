import type { Logger } from "pino";

import { EXTRACT_ARTIFACT_TOOL_CONTRACT } from "../contracts/artifactInventoryToolContracts.js";
import type { DirectAnalysis } from "../composition/directAnalysis.js";
import { createArtifactExtractionDestination } from "../application/artifacts/ArtifactExtractionDestination.js";
import { artifactFields, artifactTarget } from "./artifactCommandTarget.js";
import { registerContractCommand } from "./contractCommand.js";
import { runOnSessionTarget } from "./contractCommandRunners.js";
import type { CliInstance } from "./types.js";

export const registerArtifactExtractionCommand = (
  cli: CliInstance,
  logger: Logger,
  runProviderAnalysis: DirectAnalysis["runProviderAnalysis"],
): void => {
  const run = runOnSessionTarget(runProviderAnalysis, logger);
  registerContractCommand(
    cli,
    logger,
    EXTRACT_ARTIFACT_TOOL_CONTRACT,
    {
      description:
        "Extract all or selected regular artifact contents safely; DMG extraction is unavailable",
      sessionTarget: artifactTarget,
      jsonText: ["artifact_limits"],
      fields: {
        ...artifactFields,
        occurrence_ids: {
          name: "occurrenceId",
          description:
            "Inventory occurrence ID to extract (repeatable); omit to extract all regular entries",
        },
      },
      evidenceDelivery: true,
    },
    (input, context) =>
      run(
        {
          ...input,
          output_root: createArtifactExtractionDestination(input.output_root),
        },
        context,
      ),
  );
};
