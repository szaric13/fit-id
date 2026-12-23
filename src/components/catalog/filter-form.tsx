import Form from "next/form";
import Link from "next/link";
import { FormField } from "@/components/forms/form-field";
import { SelectField } from "@/components/forms/select-field";
import { Button } from "@/components/ui/button";
import {
  categories,
  cuts,
  markets,
  sortOptions,
} from "@/lib/catalog/definitions";
import type { CatalogFilters } from "@/lib/catalog/filters";

type FilterFormProps = {
  filters: CatalogFilters;
  brands: { slug: string; name: string }[];
  sizes: string[];
  colors: string[];
};

const sameLabels = (values: string[]) =>
  Object.fromEntries(values.map((value) => [value, value]));

const marketLabels = Object.fromEntries(
  Object.entries(markets).map(([code, { label }]) => [code, label]),
);

export function FilterForm({
  filters,
  brands,
  sizes,
  colors,
}: FilterFormProps) {
  const { brand, cut, size, color, maxPrice, inStock } = filters;
  const extraFilters = [brand, cut, size, color, maxPrice, inStock].filter(
    Boolean,
  ).length;

  return (
    <Form action="/app/explore" className="grid gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SelectField
          id="market"
          name="market"
          label="Market"
          options={marketLabels}
          defaultValue={filters.market}
        />
        <SelectField
          id="department"
          name="department"
          label="For"
          placeholder="Everyone"
          options={{ women: "Women", men: "Men" }}
          defaultValue={filters.department}
        />
        <SelectField
          id="category"
          name="category"
          label="Category"
          placeholder="All"
          options={categories}
          defaultValue={filters.category}
        />
        <SelectField
          id="sort"
          name="sort"
          label="Sort by"
          options={sortOptions}
          defaultValue={filters.sort}
        />
      </div>
      <details open={extraFilters > 0}>
        <summary className="w-fit cursor-pointer py-2 underline underline-offset-4">
          More filters{extraFilters > 0 ? ` (${extraFilters})` : ""}
        </summary>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <SelectField
            id="brand"
            name="brand"
            label="Brand"
            placeholder="All"
            options={Object.fromEntries(brands.map((b) => [b.slug, b.name]))}
            defaultValue={brand}
          />
          <SelectField
            id="size"
            name="size"
            label="Size"
            placeholder="All"
            options={sameLabels(sizes)}
            defaultValue={size}
          />
          <SelectField
            id="color"
            name="color"
            label="Color"
            placeholder="All"
            options={sameLabels(colors)}
            defaultValue={color}
          />
          <SelectField
            id="cut"
            name="cut"
            label="Fit"
            placeholder="All"
            options={cuts}
            defaultValue={cut}
          />
          <FormField
            name="maxPrice"
            label={`Highest price (${markets[filters.market].currency})`}
            inputMode="decimal"
            autoComplete="off"
            defaultValue={maxPrice}
          />
          <label className="col-span-full flex w-fit items-center gap-3 py-2">
            <input
              type="checkbox"
              name="inStock"
              value="1"
              defaultChecked={inStock}
              className="size-5 accent-primary"
            />
            In stock only
          </label>
        </div>
      </details>
      <div className="flex flex-wrap gap-3">
        <Button type="submit">Show products</Button>
        <Button asChild variant="ghost">
          <Link href={`/app/explore?market=${filters.market}`}>
            Clear filters
          </Link>
        </Button>
      </div>
    </Form>
  );
}
