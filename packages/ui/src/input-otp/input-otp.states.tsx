import { type ReactNode, useEffect, useRef } from "react";
import { InputOtp } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col items-start gap-3">{children}</div>
    </section>
  );
}

/** Forces the focus look on one box, which the field renders itself. */
function FocusedSlot({ index, children }: { index: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelectorAll("[data-slot=input-otp-slot]")
      [index]?.setAttribute("data-state-focus", "");
  }, [index]);
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Input OTP sheet: empty, typing, invalid and disabled, plus 4 digits and lg. */
export function InputOtpStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="empty">
        <InputOtp aria-label="Verification code" />
      </Panel>
      <Panel label="typing">
        <FocusedSlot index={3}>
          <InputOtp aria-label="Verification code" defaultValue="481" />
        </FocusedSlot>
      </Panel>
      <Panel label="invalid">
        <InputOtp
          aria-label="Verification code"
          defaultValue="481902"
          error="That code has expired. Send a new one."
        />
      </Panel>
      <Panel label="disabled">
        <InputOtp aria-label="Verification code" defaultValue="481902" disabled />
      </Panel>
      <Panel label="4 digits · lg">
        <InputOtp aria-label="PIN" length={4} size="lg" defaultValue="27" />
      </Panel>
      <Panel label="letters and digits">
        <InputOtp
          aria-label="Recovery code"
          length={8}
          pattern="alphanumeric"
          defaultValue="A7C9"
        />
      </Panel>
    </div>
  );
}
