/** The first stop of the Tab key: jumps over the menu to `#content`. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="sr-only z-50 bg-primary text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-5 focus:py-3"
    >
      Skip to content
    </a>
  );
}
