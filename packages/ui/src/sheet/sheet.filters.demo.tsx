"use client";

import { useState } from "react";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { RadioGroup, RadioGroupItem } from "../radio-group";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from ".";

const statuses = ["Paid", "Due soon", "Overdue", "Refunded"];

export function SheetFiltersDemo() {
  const [open, setOpen] = useState(true);
  const [chosen, setChosen] = useState(["Due soon", "Overdue"]);
  const [period, setPeriod] = useState("30");
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>{`Filters (${chosen.length})`}</SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filter invoices</SheetTitle>
          <SheetDescription>The list updates when you apply.</SheetDescription>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 font-medium">Status</legend>
            {statuses.map((status) => (
              <Checkbox
                key={status}
                label={status}
                checked={chosen.includes(status)}
                onCheckedChange={(checked) =>
                  setChosen((current) =>
                    checked ? [...current, status] : current.filter((name) => name !== status),
                  )
                }
              />
            ))}
          </fieldset>
          <div className="flex flex-col gap-3">
            <p id="sheet-filters-period" className="font-medium">
              Issued in the last
            </p>
            <RadioGroup
              aria-labelledby="sheet-filters-period"
              value={period}
              onValueChange={setPeriod}
            >
              <RadioGroupItem value="7" label="7 days" />
              <RadioGroupItem value="30" label="30 days" />
              <RadioGroupItem value="365" label="12 months" />
            </RadioGroup>
          </div>
        </SheetBody>
        <SheetFooter>
          <Button
            variant="outline"
            onClick={() => {
              setChosen([]);
              setPeriod("30");
            }}
          >
            Reset
          </Button>
          <SheetClose variant="default">Apply filters</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
