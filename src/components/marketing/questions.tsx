import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const questions = [
  {
    question: "Can I use FIT ID now?",
    answer:
      "Partly. FIT ID is in development. You can create an account now, and the profile, catalogs and size guidance will follow step by step.",
  },
  {
    question: "Will the suggested size always be right?",
    answer:
      "No. A suggestion depends on how accurately you measured and on what the store publishes about the garment. FIT ID will show its confidence and list what is missing.",
  },
  {
    question: "What will happen to my measurements and photos?",
    answer:
      "The product is being designed so that only you can see them, and so that you can export or delete them. They will not be used to train models by default.",
  },
];

export function Questions() {
  return (
    <section className="bg-muted">
      <div className="page-gutter section-space grid gap-10 lg:grid-cols-12">
        <h2 className="text-title lg:col-span-5">Before you ask</h2>
        <Accordion
          type="single"
          collapsible
          className="border-t lg:col-span-6 lg:col-start-7"
        >
          {questions.map(({ question, answer }) => (
            <AccordionItem key={question} value={question} className="border-b">
              <AccordionTrigger className="py-6 text-lg">
                {question}
              </AccordionTrigger>
              <AccordionContent className="max-w-lg pb-6 text-base leading-relaxed text-muted-foreground">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
