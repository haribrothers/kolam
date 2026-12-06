"use client";

import { useState } from "react";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { Textarea } from ".";

export function TextareaAutoGrowReplyDemo() {
  const [reply, setReply] = useState("");
  const [replies, setReplies] = useState(["Looks good. Can we ship the new header on Monday?"]);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {replies.map((text) => (
          <li key={text} className="flex gap-3 text-sm">
            <Avatar size="sm" name="Vikram Rao" />
            <p>{text}</p>
          </li>
        ))}
      </ul>
      {/* The field starts at one row, grows to six as the reply gets longer, then scrolls. */}
      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reply.trim() || replies.includes(reply.trim())) return;
          setReplies((current) => [...current, reply.trim()]);
          setReply("");
        }}
      >
        <Textarea
          aria-label="Reply"
          aria-describedby="textarea-reply-hint"
          placeholder="Write a reply…"
          autoGrow
          minRows={1}
          maxRows={6}
          value={reply}
          onChange={(event) => setReply(event.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p id="textarea-reply-hint" className="text-muted-foreground text-xs">
            Cmd or Ctrl + Enter to send
          </p>
          <Button type="submit" size="sm">
            Reply
          </Button>
        </div>
      </form>
    </div>
  );
}
