"use client";

import { useState } from "react";
import { PhoneInput, type PhoneInputProps } from ".";

export function PhoneInputDemo(preview: Partial<PhoneInputProps>) {
  const [phone, setPhone] = useState("+919876543210");
  return (
    <div className="flex max-w-xs flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="demo-phone" className="font-medium text-sm">
          Mobile number
        </label>
        <PhoneInput
          id="demo-phone"
          defaultCountry="IN"
          value={phone}
          onValueChange={setPhone}
          {...preview}
        />
        <p className="text-muted-foreground text-xs">
          Stored as <span className="font-mono">{phone || "—"}</span>
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="demo-phone-fixed" className="font-medium text-sm">
          Indian mobile number
        </label>
        <PhoneInput id="demo-phone-fixed" countries={["IN"]} size="sm" />
      </div>
    </div>
  );
}
