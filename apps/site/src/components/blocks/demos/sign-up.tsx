"use client";

import { SignUp01 } from "@internal/ui/blocks/sign-up-01";
import { useState } from "react";
import { SampleNote, sampleAnswer } from "./sample-server";

export function SignUpDemo() {
  const [note, setNote] = useState("");
  return (
    <>
      <SignUp01
        onSubmit={async () => {
          await sampleAnswer();
          setNote("That’s all it takes. This is a sample, so no account was made.");
        }}
      />
      <SampleNote>{note}</SampleNote>
    </>
  );
}
