import { Bubble } from ".";

export function BubbleLongTextDemo() {
  return (
    <div className="flex w-full max-w-md flex-col">
      <Bubble collapseAfter={4}>
        Notes from Monday: we agreed to move the launch to the second week of January, keep the free
        plan as it is, and add a seat-based Team plan. Asha will draft the pricing page and Ravi
        will update the billing emails. We meet again on Thursday to look at the first draft and
        decide what goes into the changelog.
      </Bubble>
    </div>
  );
}
