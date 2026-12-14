"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  type AccordionProps,
  AccordionTrigger,
} from ".";

/** One Accordion with exactly the props the docs preview sets. */
export function AccordionPlayground(props: Partial<AccordionProps>) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <Accordion type="single" defaultValue="free" {...props}>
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
          <AccordionContent>No. The Figma kit is optional and follows your theme.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
