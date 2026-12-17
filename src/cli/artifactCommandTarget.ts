import { OPEN_BINARY_TOOL_CONTRACT } from "../contracts/openBinaryToolContract.js";
import type { CliSessionTarget } from "./contractCliDescriptionTypes.js";
import { CALLER_SELECTED_ROOT_FORMATS } from "../domain/targetFormats.js";

export const artifactTarget = {
  description: "Application or package path",
  open: {
    contract: OPEN_BINARY_TOOL_CONTRACT,
    fields: {
      format: {
        name: "targetFormat",
        values: ["esp-flash-image", ...CALLER_SELECTED_ROOT_FORMATS],
        description:
          "Read the target as an ESP flash dump (esp-flash-image; required with --flash-offset or --partition-table-offset) or as an ESP8266 firmware image (esp8266-image, never detected because it shares the ESP32 image magic)",
      },
      flash_offset: {
        description: "Flash address (0xhex) of the dump's first byte",
      },
      partition_table_offset: {
        description:
          "Flash address (0xhex, a multiple of 0x1000) of the partition table; disables the table scan",
      },
    },
  },
} as const satisfies CliSessionTarget;

export const artifactFields = {
  artifact_limits: {
    description:
      "JSON artifact producer admissions: bun, dotnet_bundle, node_sea, godot, android_sparse_image, android_super_image, android_vbmeta, media_asset, android_dtbo, swf, and expanded_bytes. Omitted fields keep defaults; changes apply on the next call without restart. Independent of summary/paging and client delivery limits.",
  },
  integrity_policy: {
    description: "Behavior when declared artifact integrity does not match",
  },
} as const;
