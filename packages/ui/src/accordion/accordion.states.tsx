import type { ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function Questions({ focus = false }: { focus?: boolean }) {
  return (
    <>
      <AccordionItem value="free">
        <AccordionTrigger>Is it free?</AccordionTrigger>
        <AccordionContent>
          Yes. The kit is MIT licensed. Pro adds blocks and Studio sync.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="radix">
        <AccordionTrigger data-state-focus={focus ? "" : undefined}>
          Can I use Radix?
        </AccordionTrigger>
        <AccordionContent>Yes, every core component ships on both.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="figma">
        <AccordionTrigger>Do I need Figma?</AccordionTrigger>
        <AccordionContent>No.</AccordionContent>
      </AccordionItem>
    </>
  );
}

/** Every state on the Accordion sheet: one open, focus and a disabled item. */
export function AccordionStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="one open">
        <Accordion type="single" defaultValue="free">
          <Questions />
        </Accordion>
      </Panel>
      <Panel label="focus">
        <Accordion type="single">
          <Questions focus />
        </Accordion>
      </Panel>
      <Panel label="disabled item">
        <Accordion type="multiple">
          <AccordionItem value="billing">
            <AccordionTrigger>Billing</AccordionTrigger>
            <AccordionContent>Invoices go to the owner.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="audit" disabled>
            <AccordionTrigger>Audit log</AccordionTrigger>
            <AccordionContent>Team plan only.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="danger">
            <AccordionTrigger>Danger zone</AccordionTrigger>
            <AccordionContent>Delete the workspace.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Panel>
    </div>
  );
}
