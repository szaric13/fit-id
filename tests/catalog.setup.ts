import { expect, test as setup } from "@playwright/test";
import { runImport } from "./helpers/catalog";

setup("import the demo catalog", async () => {
  for (const file of ["demo-atelier-rs", "demo-atelier-es", "demo-studio-rs"]) {
    const brand = file.slice(0, file.lastIndexOf("-"));
    const result = await runImport(
      brand,
      `data/demo/${file}.csv`,
      "--complete",
    );
    expect(result, result.output).toMatchObject({ ok: true });
  }
});
