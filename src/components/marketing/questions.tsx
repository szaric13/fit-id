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
      "Yes, as a development version. You can save your measurements, get size suggestions for demo products, keep a wardrobe and try clothes in the live mirror. No real brand is connected yet.",
  },
  {
    question: "Will the suggested size always be right?",
    answer:
      "No. A suggestion depends on how accurately you measured and on what the store publishes about the garment. FIT ID will show its confidence and list what is missing.",
  },
  {
    question: "What happens to my measurements and photos?",
    answer:
      "Only you see them in FIT ID, and you can download or delete everything in Settings. They are not used to train AI. The live mirror works on your device, so its camera picture is never sent to us.",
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
