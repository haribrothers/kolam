import { Input } from "../input";
import { Label, type LabelProps } from ".";

export function LabelDemo(preview: Partial<LabelProps>) {
  return (
    <div className="flex max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="label-demo-name" {...preview}>
          Display name
        </Label>
        <Input id="label-demo-name" defaultValue="Maya Iyer" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="label-demo-email" required>
          Work email
        </Label>
        <Input id="label-demo-email" type="email" aria-required placeholder="you@company.com" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="label-demo-company" optional>
          Company
        </Label>
        <Input id="label-demo-company" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="label-demo-team" disabled>
          Team ID
        </Label>
        <Input id="label-demo-team" defaultValue="acme-7c1" disabled />
      </div>
    </div>
  );
}
