"use client";

import { useEffect, useRef, useState } from "react";
import {
  AgentChat01,
  type ChatMessage,
  type ChatStatus,
  type ChatSummary,
} from "../../../blocks/agent-chat-01/agent-chat-01";
import { agentChatSample } from "../../../blocks/agent-chat-01/sample-data";
import { reply } from "./assistant";

const text = (id: string, role: ChatMessage["role"], words: string): ChatMessage => ({
  id,
  role,
  parts: words ? [{ type: "text", text: words }] : [],
});

/** A chat's title until you give it a better one: how its first message starts. */
const titleOf = (words: string) => (words.length > 40 ? `${words.slice(0, 40).trimEnd()}…` : words);

/** The app's one page. It keeps the chats in memory: load and save them where your data lives. */
export function ChatPage() {
  const [chats, setChats] = useState<ChatSummary[]>(agentChatSample.chats);
  const [chatId, setChatId] = useState<string>(agentChatSample.chatId);
  const [threads, setThreads] = useState<Record<string, ChatMessage[]>>({
    [agentChatSample.chatId]: agentChatSample.messages,
  });
  const [status, setStatus] = useState<ChatStatus>("ready");
  const running = useRef<AbortController | null>(null);
  const count = useRef(0);
  useEffect(() => () => running.current?.abort(), []);

  const messages = threads[chatId] ?? [];
  const stop = () => {
    running.current?.abort();
    running.current = null;
    setStatus("ready");
  };
  const open = (id: string) => {
    stop();
    setChatId(id);
  };

  const ask = async (question: string, before: ChatMessage[]) => {
    running.current?.abort();
    const run = new AbortController();
    running.current = run;
    const id = String(++count.current);
    let chat = chatId;
    if (!chats.some((entry) => entry.id === chat)) {
      chat = `chat-${id}`;
      setChats([{ id: chat, title: titleOf(question), period: "today" }, ...chats]);
      setChatId(chat);
    }
    const show = (words: string) =>
      setThreads((all) => ({
        ...all,
        [chat]: [
          ...before,
          text(`${id}-question`, "user", question),
          text(`${id}-answer`, "assistant", words),
        ],
      }));
    show("");
    setStatus("streaming");
    try {
      let words = "";
      for await (const piece of reply(question, run.signal)) {
        if (run.signal.aborted) return;
        words += piece;
        show(words);
      }
      if (!run.signal.aborted) setStatus("ready");
    } catch {
      if (!run.signal.aborted) setStatus("error");
    }
  };

  return (
    <main>
      <h1 className="sr-only">Assistant</h1>
      <AgentChat01
        chats={chats}
        chatId={chatId}
        messages={messages}
        status={status}
        suggestions={messages === agentChatSample.messages ? agentChatSample.suggestions : []}
        onSelectChat={open}
        onNewChat={() => open("new")}
        onSend={({ text: question }) => void ask(question, messages)}
        onStop={stop}
        onRetry={() => {
          const asked = messages.at(-2)?.parts[0];
          if (asked?.type === "text") void ask(asked.text, messages.slice(0, -2));
        }}
      />
    </main>
  );
}
