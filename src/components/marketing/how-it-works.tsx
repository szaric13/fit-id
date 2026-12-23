const steps = [
  {
    title: "Create profile",
    description:
      "Enter your height, a few body measurements and how you like clothes to sit.",
  },
  {
    title: "Explore products",
    description:
      "Browse catalogs from participating stores, with source, market and sizes in view.",
  },
  {
    title: "Find your fit",
    description:
      "See a suggested size, the reasons behind it and anything that is still unknown.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="page-gutter section-space">
      <h2 className="text-title max-w-3xl">
        One profile instead of a new size chart in every store.
      </h2>
      <div className="tape-edge mt-14 text-foreground/45" aria-hidden />
      <ol className="mt-8 grid gap-10 md:grid-cols-3 md:gap-12">
        {steps.map(({ title, description }, index) => (
          <li key={title}>
            <h3 className="text-xl font-medium">
              <span className="mr-3 text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              {title}
            </h3>
            <p className="mt-3 max-w-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
