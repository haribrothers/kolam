import type { Metadata } from "next";
import { ChatPage } from "../../shared/chat-page";

export const metadata: Metadata = {
  title: "Assistant",
  description: "Ask, follow each step and pick up past chats.",
};

export default function Page() {
  return <ChatPage />;
}
