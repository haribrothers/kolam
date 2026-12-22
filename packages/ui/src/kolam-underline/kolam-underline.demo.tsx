import { KolamUnderline } from ".";

export function KolamUnderlineDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h2 className="font-semibold text-4xl text-foreground tracking-tight">
        Make every page <KolamUnderline>yours</KolamUnderline>
      </h2>
      <p className="text-muted-foreground">
        Your colours, your type, <KolamUnderline variant="circle">your way</KolamUnderline> of
        working.
      </p>
    </div>
  );
}
