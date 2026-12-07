"use client";

import { useState } from "react";
import { Avatar } from "../avatar";
import { Label } from "../label";
import { Combobox } from ".";

const members = ["Vikram Rao", "Meera Iyer", "Asha Kumar", "Ravi Shah", "Divya Menon"].map(
  (label) => ({ value: label.toLowerCase().replace(" ", "-"), label }),
);

export function ComboboxControlledDemo() {
  const [assignee, setAssignee] = useState("vikram-rao");
  const member = members.find((item) => item.value === assignee);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="combobox-controlled-assignee">Assignee</Label>
        <Combobox
          id="combobox-controlled-assignee"
          items={members}
          value={assignee}
          // A single combobox reports one value; a multiple one reports a list.
          onValueChange={(value) => setAssignee(String(value))}
          // The input starts with the name of the member chosen at first.
          defaultInputValue="Vikram Rao"
          placeholder="Search members"
          emptyMessage={'No members match "{query}"'}
        />
      </div>
      <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 text-sm">
        {member ? <Avatar size="sm" name={member.label} /> : null}
        <p>
          {member ? `Fix the checkout bug is assigned to ${member.label}` : "Nobody is assigned"}
        </p>
      </div>
    </div>
  );
}
