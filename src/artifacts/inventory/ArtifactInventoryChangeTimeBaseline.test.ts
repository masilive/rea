import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TextReader, Uint8ArrayWriter, ZipWriter } from "@zip.js/zip.js";
import { expect, it, vi } from "vitest";

import { createTestTempDirectory } from "../../../tests/fixtures/temporaryDirectory.js";
import { ArtifactResourceScope } from "../../resources/ArtifactResourceScope.js";
import { scanCanonicalArtifactInventoryInScope } from "./scanCanonical.js";

const settleCalls = vi.hoisted(() => [] as unknown[]);

vi.mock("../../filesystem/ChangeTimeBaseline.js", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../filesystem/ChangeTimeBaseline.js")
    >();
  return {
    ...actual,
    settleChangeTimeBaseline: (
      read: Parameters<typeof actual.settleChangeTimeBaseline>[0],
      seams?: Parameters<typeof actual.settleChangeTimeBaseline>[1],
    ) => {
      settleCalls.push(seams);
      return actual.settleChangeTimeBaseline(read, {
        ...seams,
        platform: "linux",
      });
    },
  };
});

it("settles an inventory root ChangeTime once before descriptor admission", async () => {
  const directory = await createTestTempDirectory(
    "rea-inventory-settle-baseline-",
  );
  const archive = join(directory, "fixture.zip");
  const zip = new ZipWriter(new Uint8ArrayWriter());
  await zip.add("hello.txt", new TextReader("hello"));
  await writeFile(archive, await zip.close());
  const scope = new ArtifactResourceScope();
  try {
    settleCalls.length = 0;
    const result = await scope.run(() =>
      scanCanonicalArtifactInventoryInScope(archive, {
        resourceScope: scope,
        environment: {},
      }),
    );
    expect(result).toBeDefined();
    expect(settleCalls).toHaveLength(1);
  } finally {
    await scope.close();
  }
});
