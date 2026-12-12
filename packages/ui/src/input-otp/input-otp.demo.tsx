"use client";

import { useId, useState } from "react";
import { Button } from "../button";
import { InputOtp, type InputOtpProps } from ".";

export function InputOtpDemo(preview: Partial<InputOtpProps>) {
  const id = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [verified, setVerified] = useState(false);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p id={`${id}-label`} className="font-medium text-sm">
          Verification code
        </p>
        <InputOtp
          aria-labelledby={`${id}-label`}
          value={code}
          error={error}
          onValueChange={(next) => {
            setCode(next);
            setError(undefined);
            setVerified(false);
          }}
          onComplete={(next) => {
            if (next === "481902") setVerified(true);
            else setError("That code has expired. Send a new one.");
          }}
          {...preview}
        />
        <p role="status" className="text-muted-foreground text-xs">
          {verified ? "Verified" : "Enter the 6-digit code we sent. Try 481902."}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <p id={`${id}-pin`} className="font-medium text-sm">
          PIN
        </p>
        <InputOtp aria-labelledby={`${id}-pin`} length={4} size="lg" />
      </div>
      <div className="flex flex-col gap-2">
        <p id={`${id}-recovery`} className="font-medium text-sm">
          Recovery code
        </p>
        <InputOtp aria-labelledby={`${id}-recovery`} length={8} pattern="alphanumeric" />
      </div>
      <div className="flex flex-col items-start gap-2">
        <p id={`${id}-locked`} className="font-medium text-sm">
          Code sent
        </p>
        <InputOtp aria-labelledby={`${id}-locked`} defaultValue="481902" disabled />
        <Button variant="link" size="sm">
          Send a new code
        </Button>
      </div>
    </div>
  );
}
