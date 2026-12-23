import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import {
  accessToken,
  createAccount,
  supabaseKey,
  supabaseUrl,
} from "./helpers/accounts";
import { adminClient, runImport } from "./helpers/catalog";

const atelier = "/app/explore?market=RS&brand=demo-atelier";
const productNames = (page: Page) =>
  page.getByRole("article").getByRole("heading").allTextContents();
const show = (page: Page) =>
  page.getByRole("button", { name: "Show products" }).click();

test("brands are listed with an honest connection status", async ({ page }) => {
  await page.goto("/app/explore");
  await expect(page.getByRole("link", { name: /^Demo Atelier/ })).toContainText(
    "Invented brand",
  );
  await expect(page.getByText(/^Not connected yet:.*Zara/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Zara/ })).toHaveCount(0);
});

test("filters narrow the list and stay in the address", async ({ page }) => {
  await page.goto(atelier);
  await expect(page.getByText("7 products for Serbia")).toBeVisible();

  await page.getByLabel("Category").selectOption("outerwear");
  await page.getByLabel("Sort by").selectOption("price_asc");
  await show(page);
  await expect(page.getByText("2 products for Serbia")).toBeVisible();
  expect(await productNames(page)).toEqual([
    "Belted Trench Coat",
    "Double-Faced Wool Coat",
  ]);

  await page.getByLabel("Highest price (RSD)").fill("20000");
  await show(page);
  await expect(page.getByText("1 product for Serbia")).toBeVisible();
  await expect(page).toHaveURL(/category=outerwear.*maxPrice=20000/);

  await page.getByLabel("Color").selectOption("Black");
  await show(page);
  await expect(page.getByText("No products match")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByLabel("Category")).toHaveValue("");
});

test("size and stock have to match on the same item", async ({ page }) => {
  const search = (size: string) =>
    adminClient().rpc("search_products", {
      p_market: "RS",
      p_brand: "demo-atelier",
      p_category: "knitwear",
      p_color: "Ivory",
      p_size: size,
      p_in_stock: true,
    });
  // Ivory jumper: S is out of stock while M is available.
  expect((await search("M")).data).toHaveLength(1);
  expect((await search("S")).data).toHaveLength(0);
  await page.goto(`${atelier}&category=knitwear&size=S&color=Ivory&inStock=1`);
  await expect(page.getByText("No products match")).toBeVisible();
});

test("markets keep their own products and currency", async ({ page }) => {
  await page.goto("/app/explore?market=ES&brand=demo-atelier");
  await expect(page.getByText("6 products for Spain")).toBeVisible();
  await expect(page.getByRole("article").first()).toContainText("€");
  await expect(page.getByText(/RSD/)).toHaveCount(0);
});

test("long lists are split into pages", async ({ page }) => {
  await page.goto("/app/explore?market=RS");
  await expect(page.getByRole("article")).toHaveCount(12);
  const first = await productNames(page);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  for (const name of await productNames(page))
    expect(first).not.toContain(name);
});

test("a product shows its source, sizes and measurements", async ({ page }) => {
  await page.goto(atelier);
  await page.getByRole("link", { name: "Merino Crew-Neck Jumper" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Merino Crew-Neck Jumper",
  );
  await expect(page.getByText("Demo product", { exact: true })).toBeVisible();
  await expect(page.getByText(/Demo data invented by FIT ID/)).toContainText(
    "Market: Serbia. Updated by the source 20 December 2026.",
  );
  await expect(page.getByRole("row", { name: /^M / })).toContainText("96");
  await expect(page.getByText("Out of stock").first()).toBeVisible();
});

test("missing measurements are stated, not filled in", async ({ page }) => {
  await page.goto("/app/explore?market=RS&brand=demo-studio&category=tshirts");
  await page.getByRole("link", { name: "Ribbed T-Shirt" }).click();
  await expect(
    page.getByText(/did not supply garment measurements/),
  ).toBeVisible();
  await expect(page.getByText("Stock unknown").first()).toBeVisible();
});

test("an unknown product shows the not-found page", async ({ page }) => {
  for (const id of [randomUUID(), "not-an-id"]) {
    await page.goto(`/app/explore/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /not|doesn/i,
    );
  }
});

test("import repeats safely, hides what is gone and rolls back failures", async ({
  page,
}, testInfo) => {
  const admin = adminClient();
  const slug = `test-${randomUUID()}`;
  const { data: brand } = await admin
    .from("brands")
    .insert({ slug, name: slug, status: "active", is_demo: true })
    .select("id")
    .single()
    .throwOnError();

  const header =
    "external_id,market,name,category,department,sku,size,price,currency,chest_cm";
  const file = testInfo.outputPath("catalog.csv");
  const write = (...rows: string[]) =>
    writeFileSync(file, [header, ...rows].join("\n"));
  const products = async () => {
    const { data } = await admin
      .from("products")
      .select("id, external_product_id, name, is_active, product_variants(*)")
      .eq("brand_id", brand.id)
      .order("external_product_id")
      .throwOnError();
    return data;
  };

  try {
    const a = "a,RS,Coat,outerwear,men,a-m,M,100,RSD,110";
    const b = "b,RS,Shirt,shirts,men,b-m,M,50,RSD,";
    write(a, a.replace("a-m,M", "a-l,L"), b);
    expect((await runImport(slug, file, "--dry-run")).ok).toBe(true);
    expect(await products()).toHaveLength(0);

    expect((await runImport(slug, file, "--complete")).ok).toBe(true);
    const first = await products();
    expect(first).toHaveLength(2);
    await page.goto(`/app/explore/${first[1].id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shirt");

    // Product b and size L are gone, the price of a changed.
    write(a.replace(",100,", ",120,"));
    expect((await runImport(slug, file, "--complete")).ok).toBe(true);
    const second = await products();
    expect(second.map(({ id }) => id)).toEqual(first.map(({ id }) => id));
    expect(second.map((p) => p.is_active)).toEqual([true, false]);
    const sizes = second[0].product_variants;
    expect(sizes.find((v) => v.sku === "a-m")?.price).toBe(120);
    expect(sizes.find((v) => v.sku === "a-l")?.is_active).toBe(false);
    await page.reload();
    await expect(page.getByText(slug)).toHaveCount(0);

    // An invalid row stops the file before anything is written.
    write(a.replace("Coat", "Renamed"), b.replace("shirts", "hats"));
    const invalid = await runImport(slug, file);
    expect(invalid.ok).toBe(false);
    expect(invalid.output).toContain("Line 3: category must be one of");

    // A failure inside the database undoes the products before it.
    const failing = await admin.rpc("import_catalog", {
      p_brand: slug,
      p_market: "RS",
      p_products: [
        {
          externalId: "a",
          name: "Renamed",
          category: "outerwear",
          department: "men",
          images: [],
          variants: [],
        },
        {
          externalId: "c",
          name: "Bad",
          category: "hats",
          department: "men",
          images: [],
          variants: [],
        },
      ],
    });
    expect(failing.error).not.toBeNull();
    expect((await products())[0].name).toBe("Coat");
  } finally {
    await admin.from("products").delete().eq("brand_id", brand.id);
    await admin.from("sync_jobs").delete().eq("brand_id", brand.id);
    await admin.from("brands").delete().eq("id", brand.id);
  }
});

test("a brand without an agreement cannot be imported", async () => {
  const result = await runImport("zara", "data/demo/demo-atelier-rs.csv");
  expect(result.ok).toBe(false);
  expect(result.output).toContain("not active");
  const { data } = await adminClient()
    .from("sync_jobs")
    .select("status, error_summary, brands!inner(slug)")
    .eq("brands.slug", "zara")
    .limit(1)
    .single()
    .throwOnError();
  expect(data.status).toBe("failed");
});

test("users can read the catalog but never change it", async ({ browser }) => {
  const context = await browser.newContext({ storageState: undefined });
  const { token } = await accessToken(
    await createAccount(await context.newPage()),
  );
  await context.close();
  const rest = async (bearer: string | null, path: string, init = {}) => {
    const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
      headers: {
        apikey: supabaseKey,
        "Content-Type": "application/json",
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      ...init,
    });
    return response.status;
  };

  for (const table of [
    "brands",
    "products",
    "product_images",
    "product_variants",
    "product_measurements",
  ]) {
    expect(await rest(token, table)).toBe(200);
    expect(await rest(null, table)).toBe(401);
    expect(await rest(token, table, { method: "POST", body: "{}" })).toBe(403);
    const everything = `${table}?${table === "product_measurements" ? "variant_id" : "id"}=not.is.null`;
    expect(await rest(token, everything, { method: "DELETE" })).toBe(403);
  }
  expect(await rest(token, "sync_jobs")).toBe(403);
  const importCall = {
    method: "POST",
    body: JSON.stringify({
      p_brand: "demo-atelier",
      p_market: "RS",
      p_products: [],
      p_deactivate_missing: true,
    }),
  };
  expect(await rest(token, "rpc/import_catalog", importCall)).toBe(403);
});
