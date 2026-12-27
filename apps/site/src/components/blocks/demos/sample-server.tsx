/** How long the sample takes to answer, so a form's waiting state can be seen, in ms. */
const answerAfter = 1200;

/** Answers as a server would, a moment later. */
export const sampleAnswer = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, answerAfter);
  });

/** What a sample did, under a block that has nothing more to show itself. */
export function SampleNote({ children }: { children: string }) {
  return (
    <p
      role="status"
      data-slot="sample-note"
      className="px-4 pb-6 text-center text-muted-foreground text-sm empty:hidden"
    >
      {children}
    </p>
  );
}
