"use client";

import { SignIn01 } from "@internal/ui/blocks/sign-in-01";
import { useState } from "react";
import { SampleNote, sampleAnswer } from "./sample-server";

/** The sample has no accounts, so every sign-in fails, which shows the waiting and error states. */
export function SignInDemo() {
  const [error, setError] = useState<string>();
  const [note, setNote] = useState("");
  return (
    <>
      <SignIn01
        error={error}
        onProvider={(provider) =>
          setNote(`Your app signs people in with ${provider === "google" ? "Google" : "GitHub"}.`)
        }
        onSubmit={async () => {
          setNote("");
          setError(undefined);
          await sampleAnswer();
          setError("That email and password don’t match. Try again or reset your password.");
        }}
      />
      <SampleNote>{note}</SampleNote>
    </>
  );
}
