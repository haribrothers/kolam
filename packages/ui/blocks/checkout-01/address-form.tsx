"use client";

import { useState } from "react";
import { Field } from "../../src/field";
import { Input } from "../../src/input";
import { PhoneInput } from "../../src/phone-input";
import { Select, SelectItem } from "../../src/select";
import { type Address, type AddressErrors, states } from "./order";

/** The shipping address. Each error waits until its field is left, or the order is sent. */
export function AddressForm({
  address,
  errors,
  sent,
  onChange,
}: {
  address: Address;
  errors: AddressErrors;
  /** Whether the order was sent once, which shows every error at once. */
  sent: boolean;
  onChange: (change: Partial<Address>) => void;
}) {
  // The phone field shows its own errors, so when to show one is kept here.
  const [phoneLeft, setPhoneLeft] = useState(false);
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
      <Field label="Full name" error={errors.name} className="col-span-2">
        <Input
          name="name"
          dir="auto"
          autoComplete="name"
          aria-required
          autoCapitalize="words"
          value={address.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </Field>
      <Field label="Phone" className="col-span-2">
        <PhoneInput
          name="phone"
          aria-required
          countries={["IN"]}
          defaultCountry="IN"
          value={address.phone}
          onValueChange={(phone) => onChange({ phone })}
          onBlur={() => setPhoneLeft(true)}
          error={sent || phoneLeft ? errors.phone : undefined}
        />
      </Field>
      <Field label="Address" error={errors.address} className="col-span-full">
        <Input
          name="address"
          dir="auto"
          autoComplete="street-address"
          aria-required
          placeholder="House number, street and area"
          value={address.address}
          onChange={(event) => onChange({ address: event.target.value })}
        />
      </Field>
      <Field label="City" error={errors.city} className="col-span-2">
        <Input
          name="city"
          dir="auto"
          autoComplete="address-level2"
          aria-required
          value={address.city}
          onChange={(event) => onChange({ city: event.target.value })}
        />
      </Field>
      <Field label="State" error={errors.state}>
        <Select
          name="state"
          autoComplete="address-level1"
          value={address.state}
          onValueChange={(state) => onChange({ state })}
        >
          {states.map((state) => (
            <SelectItem key={state} value={state}>
              {state}
            </SelectItem>
          ))}
        </Select>
      </Field>
      <Field label="PIN code" error={errors.pin}>
        <Input
          name="pin"
          autoComplete="postal-code"
          aria-required
          inputMode="numeric"
          className="tabular-nums"
          value={address.pin}
          onChange={(event) => onChange({ pin: event.target.value.replace(/\D/g, "").slice(0, 6) })}
        />
      </Field>
    </div>
  );
}
