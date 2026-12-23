/** Desired catalog partners only. None of these is an active integration. */
const exampleBrands = ["Zara", "Massimo Dutti", "H&M", "Reserved", "COS"];

export function ExploreBrands() {
  return (
    <section id="brands" className="border-t">
      <div className="page-gutter section-space grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="text-title">Explore brands in one place.</h2>
          <p className="text-lead mt-6 max-w-md text-muted-foreground">
            These are examples of stores we would like to include. None of them
            is connected to FIT ID today, and we will only add a catalog with
            the store&apos;s permission.
          </p>
        </div>
        <ul className="border-t lg:col-span-6 lg:col-start-7">
          {exampleBrands.map((brand) => (
            <li
              key={brand}
              className="flex items-baseline justify-between gap-6 border-b py-6"
            >
              <span className="text-2xl md:text-3xl">{brand}</span>
              <span className="text-sm whitespace-nowrap text-muted-foreground">
                Coming soon
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
