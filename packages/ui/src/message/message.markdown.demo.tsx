import { Message } from ".";

const content = `Add the button, then use it:

\`\`\`tsx
import { Button } from "@/components/ui/button";

export function Save() {
  return <Button>Save changes</Button>;
}
\`\`\`

| Plan | Seats |
| --- | --- |
| Team | 10 |
| Business | 25 |

Read the [button docs](https://kolamui.com/docs/components/button) or write to [support](mailto:support@example.com).
A link such as [this one](javascript:alert(1)) shows as plain text, and so does HTML: <img src=x onerror=alert(1)>

![Seat usage chart](https://example.com/seats.png)`;

export function MessageMarkdownDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <Message role="assistant" name="Acme Assistant" time="10:42" content={content} />
    </div>
  );
}
