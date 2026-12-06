"use client";

import { useState } from "react";
import { ArchiveIcon } from "../../demo/icons";
import { Button } from "../button";
import { Toaster, toast } from ".";

const messages = ["Invoice from Saffron Cafe", "Welcome to Acme", "Your export is ready"];

export function ToastUndoActionDemo() {
  const [archived, setArchived] = useState<string[]>([]);
  const archive = (message: string) => {
    setArchived((current) => [...current, message]);
    // A toast with an action stays until it is closed or the action is taken.
    toast({
      title: "Message archived",
      description: message,
      action: {
        label: "Undo",
        onClick: () => setArchived((current) => current.filter((name) => name !== message)),
      },
    });
  };
  const inbox = messages.filter((message) => !archived.includes(message));
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <h2 className="font-medium">Inbox</h2>
      {inbox.length > 0 ? (
        <ul className="flex flex-col rounded-card border border-border bg-surface text-sm">
          {inbox.map((message) => (
            <li
              key={message}
              className="flex items-center justify-between gap-3 border-border border-b p-2 ps-3 last:border-b-0"
            >
              <span className="min-w-0 truncate">{message}</span>
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Archive ${message}`}
                onClick={() => archive(message)}
              >
                <ArchiveIcon />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">Nothing left to read</p>
      )}
      <Toaster />
    </div>
  );
}
