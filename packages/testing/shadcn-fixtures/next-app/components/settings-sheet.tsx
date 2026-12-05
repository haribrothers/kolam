"use client"

import { Button } from "./ui/button"
import { Label } from "./ui/label"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet"

export function SettingsSheet() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost">Settings</Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>Settings</SheetTitle>
        <Label htmlFor="name">Display name</Label>
      </SheetContent>
    </Sheet>
  )
}
