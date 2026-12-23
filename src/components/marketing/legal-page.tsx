type LegalPageProps = {
  title: string;
  sections: { heading: string; paragraphs: string[]; list?: string[] }[];
};

/** A legal text that still has to be checked by a lawyer, and says so. */
export function LegalPage({ title, sections }: LegalPageProps) {
  return (
    <article className="page-gutter section-space">
      <h1 className="text-title">{title}</h1>
      <p className="mt-6 max-w-2xl border-l-2 border-foreground pl-4 leading-relaxed">
        This is a draft for the development version. It describes how FIT ID
        works today, and has not been checked by a lawyer yet.
      </p>
      <div className="mt-12 grid max-w-2xl gap-10">
        {sections.map(({ heading, paragraphs, list }) => (
          <section key={heading}>
            <h2 className="text-xl font-medium">{heading}</h2>
            {paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-3 leading-relaxed text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
            {list ? (
              <ul className="mt-3 grid list-disc gap-2 pl-5 leading-relaxed text-muted-foreground">
                {list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </article>
  );
}
