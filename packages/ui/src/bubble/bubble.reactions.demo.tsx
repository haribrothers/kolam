"use client";

import { useState } from "react";
import { HeartIcon, ThumbsUpIcon } from "../../demo/icons";
import { Bubble } from ".";

export function BubbleReactionsDemo() {
  const [reactions, setReactions] = useState([
    { id: "like", label: "Like", count: 3, pressed: true },
    { id: "love", label: "Love", count: 1, pressed: false },
  ]);
  const icons = { like: <ThumbsUpIcon />, love: <HeartIcon /> };

  return (
    <div className="flex w-full max-w-md flex-col">
      <Bubble
        reactions={reactions.map((reaction) => ({
          ...reaction,
          icon: icons[reaction.id as keyof typeof icons],
        }))}
        onReactionChange={(id, pressed) =>
          setReactions((current) =>
            current.map((reaction) =>
              reaction.id === id
                ? { ...reaction, pressed, count: reaction.count + (pressed ? 1 : -1) }
                : reaction,
            ),
          )
        }
      >
        Theme published. kolam-turmeric is live.
      </Bubble>
    </div>
  );
}
