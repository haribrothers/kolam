"use client";

import { InputOtp, type InputOtpProps } from ".";

/** One InputOtp with exactly the props the docs preview sets. */
export function InputOtpPlayground(props: Partial<InputOtpProps>) {
  return <InputOtp aria-label="Verification code" {...props} />;
}
