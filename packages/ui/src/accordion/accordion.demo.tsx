"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  type AccordionProps,
  AccordionTrigger,
} from ".";

export function AccordionDemo(preview: Partial<AccordionProps>) {
  return (
    <div className="flex max-w-xl flex-col gap-10">
      <section aria-labelledby="faq-heading" className="flex flex-col gap-2">
        <h2 id="faq-heading" className="h4">
          Questions
        </h2>
        <Accordion type="single" defaultValue="free" {...preview}>
          <AccordionItem value="free">
            <AccordionTrigger>Is it free?</AccordionTrigger>
            <AccordionContent>
              Yes. The kit is MIT licensed. Pro adds blocks and Studio sync.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="radix">
            <AccordionTrigger>Can I use Radix?</AccordionTrigger>
            <AccordionContent>
              Yes. Every core component ships on Base UI and on Radix, and looks the same on both.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="figma">
            <AccordionTrigger>Do I need Figma?</AccordionTrigger>
            <AccordionContent>
              No. The Figma kit is optional and follows your theme.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
      <section aria-labelledby="settings-heading" className="flex flex-col gap-2">
        <h2 id="settings-heading" className="h4">
          Settings
        </h2>
        <Accordion type="multiple">
          <AccordionItem value="billing">
            <AccordionTrigger>Billing</AccordionTrigger>
            <AccordionContent>Invoices go to the workspace owner.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="audit" disabled>
            <AccordionTrigger>Audit log</AccordionTrigger>
            <AccordionContent>Available on the Team plan.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="danger">
            <AccordionTrigger>Danger zone</AccordionTrigger>
            <AccordionContent>Delete the workspace and everything in it.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>
    </div>
  );
}
