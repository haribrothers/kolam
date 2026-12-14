"use client";

import { useState } from "react";
import { Button } from "../button";
import { Toast, Toaster, type ToastProps, toast } from ".";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function ToastDemo(preview: Partial<ToastProps>) {
  const [invited, setInvited] = useState(0);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          onClick={() => toast({ title: "Changes saved", description: "Your theme is live." })}
        >
          Save changes
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            toast.error({
              title: "Couldn't upload logo.png",
              description: "The file is over 10 MB.",
              action: {
                label: "Retry",
                onClick: () => toast.success({ title: "Upload restarted" }),
              },
            })
          }
        >
          Upload logo
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            void toast.promise(wait(1500), {
              loading: "Publishing theme…",
              success: "Theme published",
              error: "Couldn’t publish the theme.",
            })
          }
        >
          Publish theme
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            void toast
              .promise(
                wait(1500).then(() => Promise.reject(new Error("Offline"))),
                {
                  loading: "Publishing theme…",
                  success: "Theme published",
                  error: "Couldn’t publish the theme.",
                },
              )
              .catch(() => {})
          }
        >
          Publish offline
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            const count = invited + 1;
            setInvited(count);
            toast.success({ title: `${count} ${count === 1 ? "member" : "members"} invited` });
          }}
        >
          Invite member
        </Button>
      </div>
      <Toast
        title="Changes saved"
        description="Your theme is live."
        variant="success"
        className="shadow-none"
        {...preview}
      />
      <Toaster />
    </div>
  );
}
