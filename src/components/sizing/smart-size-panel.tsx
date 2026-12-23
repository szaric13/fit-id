import Link from "next/link";
import { FindSizeForm } from "@/components/sizing/find-size-form";
import { FitFeedbackForm } from "@/components/sizing/fit-feedback-form";
import { namesOf } from "@/components/sizing/reason-text";
import { SmartSizeResult } from "@/components/sizing/smart-size-result";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/catalog/queries";
import { fitOutcomes } from "@/lib/sizing/definitions";
import type { SizeAdvice } from "@/lib/sizing/queries";

const noSizeText = {
  too_small: "Even the largest size is likely to be too tight for you.",
  too_large: "Even the smallest size is likely to be too large for you.",
  feedback:
    "Going by what you told us about the sizes you tried, none of them suits you.",
};

function Advice({ product, advice }: SmartSizePanelProps) {
  const { result, asked, units } = advice;

  switch (result.status) {
    case "unsupported":
      return <p>Smart Size does not cover this category yet.</p>;
    case "no_garment_data":
      return (
        <p>
          The source did not supply the measurements that a size suggestion
          needs.
        </p>
      );
    case "needs_measurements":
      return (
        <>
          <p>Add your {namesOf(result.missing)} to get a size suggestion.</p>
          <Button asChild className="mt-5">
            <Link href="/app/fit-id">Add measurements</Link>
          </Button>
        </>
      );
  }

  if (!asked) {
    return (
      <>
        <p className="mb-5">
          Compare your measurements with those of this garment.
        </p>
        <FindSizeForm productId={product.id} />
      </>
    );
  }
  if (result.status === "no_size") return <p>{noSizeText[result.reason]}</p>;

  const inSize = product.product_variants.filter(
    ({ size_label: label }) => label === result.size,
  );
  return (
    <SmartSizeResult
      result={result}
      units={units}
      outOfStock={inSize.every((v) => v.availability === "out_of_stock")}
    />
  );
}

type SmartSizePanelProps = { product: Product; advice: SizeAdvice };

export function SmartSizePanel({ product, advice }: SmartSizePanelProps) {
  const sizes = [
    ...new Set(product.product_variants.map((variant) => variant.size_label)),
  ];

  const owned = Object.entries(advice.owned);

  return (
    <section
      aria-labelledby="smart-size-heading"
      className="mt-10 bg-sand p-6 sm:p-8"
    >
      <h2 id="smart-size-heading" className="mb-4 text-xl font-medium">
        Smart Size
      </h2>
      {/* Announces the suggestion when it replaces the button. */}
      <div aria-live="polite" className="leading-relaxed">
        <Advice product={product} advice={advice} />
      </div>
      {owned.length > 0 ? (
        <p className="mt-6 text-sm leading-relaxed">
          From your{" "}
          <Link href="/app/wardrobe" className="underline underline-offset-4">
            wardrobe
          </Link>
          :{" "}
          {owned
            .map(
              ([size, outcome]) =>
                `${size}, ${fitOutcomes[outcome].toLowerCase()}`,
            )
            .join("; ")}
          .
        </p>
      ) : null}
      <details
        className="mt-7 border-t border-foreground/20 pt-4"
        open={Object.keys(advice.tried).length > 0}
      >
        <summary className="w-fit cursor-pointer py-2 underline underline-offset-4">
          Tried it on? Tell us how it fits
        </summary>
        <div className="mt-4">
          <p className="mb-5 text-sm leading-relaxed">
            Only you can see your answer. It changes your suggestion for this
            product.
          </p>
          <FitFeedbackForm
            productId={product.id}
            sizes={sizes}
            feedback={advice.tried}
          />
        </div>
      </details>
    </section>
  );
}
