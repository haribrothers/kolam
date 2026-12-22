"use client";

import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { InputGroup } from "../../src/input-group";
import { isApplePlatform, Kbd } from "../../src/kbd";
import { Sheet, SheetContent, SheetTitle } from "../../src/sheet";
import { Sidebar, SidebarContent, SidebarGroup, SidebarItem } from "../../src/sidebar";
import { Skeleton, SkeletonRegion } from "../../src/skeleton";
import { Tooltip } from "../../src/tooltip";
import {
  AiChat,
  type ChatMessage,
  type ChatReplies,
  type ChatStatus,
  type ToolDecision,
} from "../ai-chat/ai-chat";
import type { Effort, ModelOption } from "../ai-model-selector/ai-model-selector";
import {
  AiPromptInput,
  type AiPromptInputProps,
  type PromptCommand,
} from "../ai-prompt-input/ai-prompt-input";
import type { Suggestion } from "../ai-suggestion/ai-suggestion";
import { fileProblem, toContextItem } from "./files";
import {
  type AgentTool,
  type ChatPeriod,
  type ChatSummary,
  type ContextItem,
  agentChatSample as sample,
} from "./sample-data";

export type { ChatMessage, ChatStatus, ToolDecision } from "../ai-chat/ai-chat";
export type { AgentTool, ChatPeriod, ChatSummary, ContextItem } from "./sample-data";

/** What the person sent: a suggestion comes with its text alone. */
export interface AgentSend {
  text: string;
  /** The files and other items in the prompt. */
  context?: ContextItem[];
  /** The ids of the tools that are on. */
  tools?: string[];
  /** The chosen model's value. */
  model?: string;
}

export interface AgentChat01Props {
  /** The product's name, at the top of the chats. */
  appName?: string;
  /** The product's mark: beside its name, and beside each reply. */
  mark?: ReactNode;
  /** Past chats, newest first. */
  chats?: ChatSummary[];
  /** The chat being shown. */
  chatId?: string;
  /** Its title. Default the title of `chatId` in `chats`. */
  title?: string;
  /** The conversation, oldest first. Append parts to the last message as its reply streams in. */
  messages?: ChatMessage[];
  status?: ChatStatus;
  /** Skeletons instead of the chats, the conversation, or both, until it is false. */
  loading?: boolean | "chats" | "conversation";
  /** Follow-ups over the prompt, once the last reply is ready. */
  suggestions?: Suggestion[];
  /** What a new chat shows: a heading and ways to start. */
  empty?: { heading: ReactNode; suggestions?: Suggestion[] };
  /** How full the conversation is, in tokens: the ring in the prompt. */
  context?: AiPromptInputProps["context"];
  /** What the assistant sees with the next message, when you control it. */
  contextItems?: ContextItem[];
  /** Called with the items left when one is added or removed. */
  onContextChange?: (items: ContextItem[]) => void;
  /** The largest file that can be attached, in bytes. Default 10 MB. */
  maxFileSize?: number;
  /** The tools the person can switch on and off. */
  tools?: AgentTool[];
  /** The ids of the tools that are on at first. */
  defaultTools?: string[];
  /** The models the app offers. */
  models?: ModelOption[];
  /** The chosen model's value, when you control it. */
  model?: string;
  onModelChange?: (value: string) => void;
  /** How hard it thinks, when you control it. */
  effort?: Effort;
  onEffortChange?: (value: Effort) => void;
  /** The commands that "/" offers. */
  commands?: PromptCommand[];
  /** The most characters a message can have. The count shows from 500 before it. Default 4,000. */
  maxLength?: number;
  onSend?: (message: AgentSend) => void;
  /** Called by "Stop the reply". */
  onStop?: () => void;
  /** Shows "Try again" on the last reply. */
  onRetry?: (messageId: string) => void;
  onNewChat?: () => void;
  /** Called with the chat picked. Without it, each chat is a plain link to its `href`. */
  onSelectChat?: (chatId: string) => void;
  /** Shows "Share". */
  onShare?: (chatId: string) => void;
  /** Shows "View run details", for the run of the last reply. */
  onOpenRun?: (runId: string) => void;
  /** Shows "Good reply" and "Bad reply". Called with null when a rating is taken back. */
  onFeedback?: (messageId: string, value: "good" | "bad" | null) => void;
  /** Called with what the person decided about a step that needs their OK. The app enforces it. */
  onDecision?: (callId: string, decision: ToolDecision) => void;
  /** Shows "Restore" on each checkpoint; called once the person has confirmed. */
  onRestoreCheckpoint?: (id: string) => void;
  /** Remote images in replies are links unless this returns true for the URL. */
  allowImage?: (url: string) => boolean;
  /** What went wrong, under the last reply, when `status` is "error". */
  error?: ReactNode;
  className?: string;
}

/** Under 768 px there is no room for the chats beside the conversation. */
const phoneQuery = "(width < 48rem)";
function subscribePhone(onChange: () => void) {
  const query = window.matchMedia?.(phoneQuery);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}
const useIsPhone = () =>
  useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia?.(phoneQuery).matches ?? false,
    () => false,
  );

/** The height left over the on-screen keyboard while it is up, so the prompt stays in view. */
function subscribeViewport(onChange: () => void) {
  window.visualViewport?.addEventListener("resize", onChange);
  return () => window.visualViewport?.removeEventListener("resize", onChange);
}
/** Browser bars come and go by less than this; a keyboard takes more. */
const KEYBOARD = 120;
const useHeightOverKeyboard = () =>
  useSyncExternalStore(
    subscribeViewport,
    () => {
      const viewport = window.visualViewport;
      // Zoomed in, the viewport is smaller too, but there is no keyboard to make room for.
      if (!viewport || viewport.scale > 1.01) return 0;
      return window.innerHeight - viewport.height > KEYBOARD ? Math.round(viewport.height) : 0;
    },
    () => 0,
  );

/**
 * A chat with an assistant that does work: the past chats beside the conversation, replies with
 * their reasoning, steps and results, questions before a step that needs an OK, and a prompt with
 * the context, tools and model. Cmd/Ctrl + K goes to the search. Under 768 px the chats slide in
 * from the side and the steps fold to one line. It calls no model: the app passes the messages and
 * hears what the person does. It is as tall as the window, or as `--shell-height`.
 */
export function AgentChat01({
  appName = sample.appName,
  mark = <Mark />,
  chats = sample.chats,
  chatId = sample.chatId,
  title,
  messages = sample.messages,
  status = "ready",
  loading = false,
  suggestions = messages === sample.messages ? sample.suggestions : [],
  empty = sample.empty,
  context = sample.context,
  contextItems,
  onContextChange,
  maxFileSize = 10 * 1024 * 1024,
  tools = sample.tools,
  defaultTools = sample.enabledTools,
  models,
  model,
  onModelChange,
  effort,
  onEffortChange,
  commands = sample.commands,
  maxLength = 4000,
  onSend,
  onStop,
  onRetry,
  onNewChat,
  onSelectChat,
  onShare,
  onOpenRun,
  onFeedback,
  onDecision,
  onRestoreCheckpoint,
  allowImage,
  error = sample.error,
  className,
}: AgentChat01Props) {
  const isPhone = useIsPhone();
  const overKeyboard = useHeightOverKeyboard();
  const root = useRef<HTMLDivElement>(null);
  const promptField = useRef<HTMLTextAreaElement>(null);
  const searchId = useId();
  const [listOpen, setListOpen] = useState(false);
  // The panel comes from the side its button is on: the left, or the right in a right-to-left page.
  const [listSide, setListSide] = useState<"left" | "right">("left");
  const openList = () => {
    const rtl = root.current && getComputedStyle(root.current).direction === "rtl";
    setListSide(rtl ? "right" : "left");
    setListOpen(true);
  };
  const [ownItems, setOwnItems] = useState<ContextItem[]>(sample.contextItems);
  const [enabled, setEnabled] = useState(defaultTools);
  const [ownModel, setOwnModel] = useState(model ?? models?.[0]?.value ?? "model");
  const items = contextItems ?? ownItems;
  const chosenModel = model ?? ownModel;
  const waiting = status === "awaiting-approval";
  const shownTitle = title ?? chats.find((chat) => chat.id === chatId)?.title ?? "New chat";
  let runId: string | undefined;
  for (const message of messages) if (message.runId) runId = message.runId;

  const setItems = (next: ContextItem[]) => {
    if (contextItems === undefined) setOwnItems(next);
    onContextChange?.(next);
  };

  // "New chat" leaves the person ready to type. The field may be off until the app has changed the
  // conversation, or behind the closing list, so focus waits for it.
  const wantsPrompt = useRef<"now" | "after-list">(undefined);
  const focusPrompt = useCallback(() => {
    const field = promptField.current;
    if (!wantsPrompt.current || !field || field.disabled) return;
    wantsPrompt.current = undefined;
    field.focus();
  }, []);
  useEffect(() => {
    if (wantsPrompt.current === "now") focusPrompt();
  });
  const newChat = () => {
    wantsPrompt.current = listOpen ? "after-list" : "now";
    onNewChat?.();
    setListOpen(false);
    if (!listOpen) focusPrompt();
  };

  // Cmd/Ctrl + K goes to the search from anywhere on the page but a dialog over it.
  const focusSearch = useRef(() => {});
  focusSearch.current = () => {
    if (isPhone) openList();
    else document.getElementById(searchId)?.focus();
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = isApplePlatform() ? event.metaKey : event.ctrlKey;
      if (event.key.toLowerCase() !== "k" || !mod || event.altKey || event.shiftKey) return;
      if (event.defaultPrevented) return;
      const from = event.target instanceof Element ? event.target : null;
      if (from?.closest("[role=dialog]") && !root.current?.contains(from)) return;
      event.preventDefault();
      focusSearch.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const replies = useMemo<ChatReplies>(
    () => ({
      avatar: mark,
      steps: "full",
      collapseSteps: isPhone,
      showActions: "always",
      feedback: "both",
      allowImage,
    }),
    // The mark is a drawing: a new element of the same one changes nothing worth a redraw.
    [isPhone, allowImage],
  );

  const attach = (files: File[]) =>
    setItems([
      ...items,
      ...files.map((file) => toContextItem(file, fileProblem(file, maxFileSize))),
    ]);
  const list = (
    <ChatList
      searchId={searchId}
      chats={chats}
      chatId={chatId}
      loading={loading === true || loading === "chats"}
      onNewChat={newChat}
      onSelect={
        onSelectChat
          ? (id) => {
              onSelectChat(id);
              setListOpen(false);
            }
          : undefined
      }
    />
  );
  const brand = (
    <span className="flex h-9 min-w-0 items-center gap-2.5 px-2 font-semibold text-foreground text-sm">
      <span aria-hidden="true" className="flex shrink-0">
        {mark}
      </span>
      <span className="truncate">{appName}</span>
    </span>
  );

  return (
    <div
      ref={root}
      data-slot="agent-chat-01"
      data-status={status}
      data-layout={isPhone ? "phone" : "wide"}
      style={
        overKeyboard ? ({ "--shell-height": `${overKeyboard}px` } as CSSProperties) : undefined
      }
      className={`flex h-(--shell-height,100svh) min-h-0 w-full bg-background text-foreground ${className ?? ""}`}
    >
      <Sidebar
        collapsible="none"
        aria-label="Chats"
        className="hidden! [--sidebar-width:15.5rem] md:flex!"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-1 pt-2.5">
          <div className="px-2">{brand}</div>
          {isPhone ? null : list}
        </div>
      </Sidebar>
      <Sheet side={listSide} open={isPhone && listOpen} onOpenChange={setListOpen}>
        <SheetContent className="w-80! max-w-[88vw]! bg-sidebar! pt-[max(1rem,env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="shrink-0 px-2 pe-14">{brand}</SheetTitle>
          {list}
          {/* The panel gives focus back to its button as it goes; a new chat wants the prompt. */}
          <OnGone run={focusPrompt} />
        </SheetContent>
      </Sheet>
      <AiChat
        messages={messages}
        status={status}
        loading={loading === true || loading === "conversation"}
        title={shownTitle}
        titleAs="h1"
        headerStart={
          isPhone ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open chats"
              onClick={openList}
              className="-ms-2 shrink-0"
            >
              <Icon name="chevron-left" className="rtl:-scale-x-100" />
            </Button>
          ) : null
        }
        headerActions={
          isPhone ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="New chat"
              onClick={newChat}
              className="-me-2 shrink-0"
            >
              <Icon name="pencil" />
            </Button>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              {onOpenRun && runId ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => runId && onOpenRun(runId)}
                  className="text-accent-text hover:text-accent-text"
                >
                  View run details
                </Button>
              ) : null}
              {onShare && messages.length > 0 ? (
                <Button variant="outline" size="sm" onClick={() => onShare(chatId)}>
                  Share
                </Button>
              ) : null}
            </div>
          )
        }
        suggestions={suggestions}
        suggestionRows={isPhone ? 1 : 2}
        empty={empty}
        replies={replies}
        error={error}
        onSend={({ text }) => onSend?.({ text })}
        onRetry={onRetry}
        onFeedback={onFeedback}
        // Always asked: a step that needs an OK never waits with nothing to press.
        onDecision={(callId, decision) => onDecision?.(callId, decision)}
        onRestoreCheckpoint={onRestoreCheckpoint}
        className="min-w-0 flex-1 [--ai-chat-chips-inset:0px] [--ai-chat-column:45rem] [--ai-chat-foot:0.75rem] [--ai-chat-header:3.5rem] max-md:[&_[data-slot=message-avatar]]:hidden max-md:[&_[data-role=user]_[data-slot=message-actions]]:hidden md:[&_[data-role=user]]:-mb-4"
        prompt={
          <AiPromptInput
            variant={isPhone ? "compact" : "default"}
            defaultValue=""
            inputRef={promptField}
            placeholder={
              waiting
                ? isPhone
                  ? "Allow or deny to go on"
                  : "Allow or deny the step above to go on"
                : isPhone
                  ? "Message"
                  : "Ask for a change, or type / for commands"
            }
            attachments={items}
            onRemoveAttachment={(id) => setItems(items.filter((item) => item.id !== id))}
            onAttach={attach}
            requireText
            tools={tools.map((tool) => ({ ...tool, pressed: enabled.includes(tool.id) }))}
            onToolChange={(id, pressed) =>
              setEnabled((ids) => (pressed ? [...ids, id] : ids.filter((one) => one !== id)))
            }
            context={context}
            model={{
              models,
              model: chosenModel,
              onModelChange: (value) => {
                if (model === undefined) setOwnModel(value);
                onModelChange?.(value);
              },
              effort,
              onEffortChange: (value) => onEffortChange?.(value),
            }}
            commands={commands}
            maxLength={maxLength}
            countFrom={Math.max(0, maxLength - 500)}
            status={status === "streaming" ? "streaming" : "ready"}
            onStop={onStop}
            disabled={waiting}
            note={<span className="block text-balance text-center">{sample.note}</span>}
            onSubmit={({ text }) =>
              onSend?.({
                text,
                context: items.filter((item) => !item.error),
                tools: tools.filter((tool) => enabled.includes(tool.id)).map((tool) => tool.id),
                model: chosenModel,
              })
            }
          />
        }
      />
    </div>
  );
}

/** Runs once this has left the page. */
function OnGone({ run }: { run: () => void }) {
  useEffect(
    () => () => {
      requestAnimationFrame(run);
    },
    [run],
  );
  return null;
}

const periods: { period: ChatPeriod; label: string }[] = [
  { period: "today", label: "Today" },
  { period: "previous-7-days", label: "Previous 7 days" },
  { period: "older", label: "Older" },
];

/** "New chat", the search, and the chats under when they were last used. */
function ChatList({
  searchId,
  chats,
  chatId,
  loading,
  onNewChat,
  onSelect,
}: {
  searchId: string;
  chats: ChatSummary[];
  chatId: string;
  loading: boolean;
  onNewChat: () => void;
  onSelect?: (chatId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const found = wanted ? chats.filter((chat) => chat.title.toLowerCase().includes(wanted)) : chats;
  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 p-2">
        <Button className="w-full" startIcon={<Icon name="plus" />} onClick={onNewChat}>
          New chat
        </Button>
        <InputGroup
          id={searchId}
          type="search"
          size="sm"
          aria-label="Search chats"
          placeholder="Search chats"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !query) return;
            // The first Escape clears the search; it doesn't close the panel around it.
            event.preventDefault();
            event.stopPropagation();
            setQuery("");
          }}
          start={<Icon name="search" size="sm" />}
          end={
            query ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  document.getElementById(searchId)?.focus();
                }}
              >
                <Icon name="x" />
              </Button>
            ) : (
              <Kbd keys={["mod", "K"]} className="max-md:hidden" />
            )
          }
          className="[&_input::-webkit-search-cancel-button]:hidden"
        />
      </div>
      <SidebarContent className="gap-4 pt-1">
        {loading ? (
          <SkeletonRegion label="Loading chats" className="flex flex-col gap-4 px-2 pt-2">
            {[3, 2].map((rows, group) => (
              <div key={rows} className="flex flex-col gap-4">
                <Skeleton width={72} height={10} />
                {Array.from({ length: rows }, (_, row) => (
                  <Skeleton key={row} width={`${82 - ((row + group) % 3) * 16}%`} />
                ))}
              </div>
            ))}
          </SkeletonRegion>
        ) : (
          periods.map(({ period, label }) => {
            const shown = found.filter((chat) => chat.period === period);
            if (shown.length === 0) return null;
            return (
              <SidebarGroup
                key={period}
                label={<span className="text-[0.6875rem] uppercase tracking-wider">{label}</span>}
              >
                {shown.map((chat) => (
                  <ChatLink
                    key={chat.id}
                    chat={chat}
                    current={chat.id === chatId}
                    onSelect={onSelect}
                  />
                ))}
              </SidebarGroup>
            );
          })
        )}
        {!loading && chats.length === 0 ? (
          <p className="px-2 py-1 text-muted-foreground text-sm">No chats yet.</p>
        ) : null}
        <p role="status" className="break-words px-2 text-muted-foreground text-sm empty:hidden">
          {!loading && chats.length > 0 && found.length === 0
            ? `No chats match “${query.trim()}”.`
            : null}
        </p>
      </SidebarContent>
    </>
  );
}

/** One chat. A title too long for its row shows whole in a tooltip. */
function ChatLink({
  chat,
  current,
  onSelect,
}: {
  chat: ChatSummary;
  current: boolean;
  onSelect?: (chatId: string) => void;
}) {
  const text = useRef<HTMLSpanElement>(null);
  const [hint, setHint] = useState(false);
  const show = (wanted: boolean) =>
    setHint(wanted && text.current !== null && text.current.scrollWidth > text.current.clientWidth);
  return (
    <SidebarItem
      href={chat.href ?? `#${chat.id}`}
      active={current}
      className="pointer-coarse:h-11"
      onClick={(event) => {
        // A new tab or window is still the browser's to open.
        if (!onSelect || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        onSelect(chat.id);
      }}
      onFocus={(event) => show(event.currentTarget.matches(":focus-visible"))}
      onBlur={() => show(false)}
    >
      <Tooltip content={chat.title} side="right" delay={300} open={hint} onOpenChange={show}>
        <span ref={text} className="block truncate">
          {chat.title}
        </span>
      </Tooltip>
    </SidebarItem>
  );
}

/** The sample product's mark: a star with curved sides, in a circle. */
function Mark() {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-7 text-accent-text"
    >
      <circle cx="14" cy="14" r="12" />
      <path d="M14 2c1 7.5 4.5 11 12 12-7.5 1-11 4.5-12 12-1-7.5-4.5-11-12-12 7.5-1 11-4.5 12-12Z" />
    </svg>
  );
}
