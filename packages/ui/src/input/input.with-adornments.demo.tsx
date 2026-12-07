"use client";

import { GlobeIcon, SearchIcon } from "../../demo/icons";
import { Label } from "../label";
import { Input } from ".";

export function InputWithAdornmentsDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5">
      <Input
        aria-label="Search members"
        type="search"
        placeholder="Search members"
        defaultValue="Vikram"
        start={<SearchIcon />}
        clearable
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="input-adornments-site">Website</Label>
        <Input
          id="input-adornments-site"
          type="url"
          placeholder="https://acme.example"
          start={<GlobeIcon />}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="input-adornments-weight">Parcel weight</Label>
        <Input
          id="input-adornments-weight"
          inputMode="decimal"
          defaultValue="2.5"
          end={<span className="pe-1.5 text-sm">kg</span>}
        />
      </div>
    </div>
  );
}
