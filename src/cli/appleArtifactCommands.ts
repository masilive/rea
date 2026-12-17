import type { Logger } from "pino";

import {
  DECODE_INTERFACE_BUILDER_TOOL_CONTRACT,
  INSPECT_ASSET_CATALOG_TOOL_CONTRACT,
  INSPECT_KEYED_ARCHIVE_TOOL_CONTRACT,
  TRACE_DYLIB_RESOLUTION_TOOL_CONTRACT,
} from "../contracts/appleArtifactToolContracts.js";
import type { DirectAnalysis } from "../composition/directAnalysis.js";
import { registerContractCommand } from "./contractCommand.js";
import { PRODUCER_LIMITS_HELP } from "./producerLimitsOption.js";
import { runOnSessionTarget } from "./contractCommandRunners.js";
import type { CliInstance } from "./types.js";

export const registerAppleBundleCommands = (
  cli: CliInstance,
  logger: Logger,
  runProviderAnalysis: DirectAnalysis["runProviderAnalysis"],
): void => {
  const run = runOnSessionTarget(runProviderAnalysis, logger);
  registerContractCommand(
    cli,
    logger,
    INSPECT_KEYED_ARCHIVE_TOOL_CONTRACT,
    {
      description:
        "Inspect a Foundation keyed archive as an object-reference graph",
      sessionTarget: {
        description: "Foundation plist archive or Apple app bundle",
      },
      positionals: ["path"],
      fields: {
        path: {
          name: "archive",
          description:
            "Relative archive path (required for bundles; omit for a standalone archive)",
        },
        root: { description: "Named $top archive root" },
        offset: { description: "First original object-table index" },
        limit: { description: "Maximum object-table entries to return" },
      },
    },
    run,
  );
  registerContractCommand(
    cli,
    logger,
    TRACE_DYLIB_RESOLUTION_TOOL_CONTRACT,
    {
      description:
        "Trace dyld load-path resolution for a Mach-O or every executable in an app bundle",
      sessionTarget: { description: "Mach-O file or Apple .app bundle path" },
      fields: {
        roots: {
          name: "root",
          description:
            "Process root relative to the bundle or the Mach-O's directory (repeatable)",
        },
        architecture: { description: "Trace only this slice of each root" },
      },
    },
    run,
  );
  registerContractCommand(
    cli,
    logger,
    INSPECT_ASSET_CATALOG_TOOL_CONTRACT,
    {
      description: "Inspect compiled Apple asset catalog metadata",
      sessionTarget: { description: "Apple .app bundle path" },
      jsonText: ["producer_limits"],
      fields: {
        offset: { description: "First metadata record" },
        limit: { description: "Maximum records to return" },
        producer_limits: { description: PRODUCER_LIMITS_HELP },
      },
    },
    run,
  );
  registerContractCommand(
    cli,
    logger,
    DECODE_INTERFACE_BUILDER_TOOL_CONTRACT,
    {
      description:
        "Decode compiled storyboard and nib archives from an app bundle",
      sessionTarget: { description: "Apple .app bundle path" },
      fields: {
        max_documents: { description: "Maximum archives to decode" },
        max_objects: { description: "Maximum graph objects" },
        max_connections: { description: "Maximum decoded connections" },
      },
      omit: {
        detail:
          "One-shot output is complete Evidence; this command has no summary delivery",
      },
    },
    run,
  );
};
