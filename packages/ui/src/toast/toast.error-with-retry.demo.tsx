"use client";

import { useRef } from "react";
import { UploadIcon } from "../../demo/icons";
import { Button } from "../button";
import { Toaster, toast } from ".";

export function ToastErrorWithRetryDemo() {
  const attempts = useRef(0);
  const upload = () => {
    attempts.current += 1;
    // Reusing the id updates the toast that is already open instead of stacking another.
    if (attempts.current % 2 === 1) {
      toast.error({
        id: "toast-upload",
        title: "Couldn't upload team-photo.png",
        description: "The connection dropped at 60%.",
        action: { label: "Retry", onClick: upload },
      });
    } else {
      toast.success({
        id: "toast-upload",
        title: "team-photo.png uploaded",
        description: "Added to Brand assets.",
      });
    }
  };
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-start gap-3">
      <div>
        <h2 className="font-medium">Brand assets</h2>
        <p className="text-muted-foreground text-sm">PNG or SVG, up to 10 MB each.</p>
      </div>
      <Button variant="outline" startIcon={<UploadIcon />} onClick={upload}>
        Upload team-photo.png
      </Button>
      <Toaster />
    </div>
  );
}
