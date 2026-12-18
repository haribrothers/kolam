"use client";

import { Otp01 } from "@internal/ui/blocks/otp-01";
import { useState } from "react";
import { SampleNote, sampleAnswer } from "./sample-server";

/** The one code the sample takes. Any other shows the error. */
const sampleCode = "481207";

export function OtpDemo() {
  const [error, setError] = useState<string>();
  const [note, setNote] = useState("");
  return (
    <>
      <Otp01
        error={error}
        onResend={() => setError(undefined)}
        onVerify={async (code) => {
          setNote("");
          await sampleAnswer();
          const right = code === sampleCode;
          setError(right ? undefined : "That code didn’t work. Check the email and try again.");
          setNote(right ? "That’s the right code." : `The sample’s code is ${sampleCode}.`);
        }}
      />
      <SampleNote>{note}</SampleNote>
    </>
  );
}
