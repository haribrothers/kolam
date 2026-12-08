"use client";

import {
  type ComponentType,
  memo,
  type ReactNode,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { Components, Options } from "react-markdown";
import { Avatar } from "../avatar";
import { Bubble } from "../bubble";
import { Button } from "../button";
import { CodeBlock } from "../code-block";
import { CopyButton } from "../copy-button";
import { Tooltip } from "../tooltip";
import { caretKeyframes, type MessageProps, messageStyles, safeUrl } from "./styles";

const styles = messageStyles();

interface Parser {
  Markdown: ComponentType<Options>;
  plugins: NonNullable<Options["remarkPlugins"]>;
}

// The Markdown parser is far heavier than the message, so it loads on its own the first time a
// message renders. Until then, and if loading fails, the content shows as plain text.
let parser: Parser | undefined;
let loading = false;
const waiting = new Set<() => void>();

function subscribe(onLoad: () => void) {
  waiting.add(onLoad);
  if (!loading) {
    loading = true;
    Promise.all([import("react-markdown"), import("remark-gfm")]).then(
      ([markdown, gfm]) => {
        parser = { Markdown: markdown.default, plugins: [gfm.default] };
        for (const notify of waiting) notify();
      },
      // A later message tries again.
      () => {
        loading = false;
      },
    );
  }
  return () => {
    waiting.delete(onLoad);
  };
}
const loadedParser = () => parser;
// The server and the first client render agree on plain text.
const noParser = () => undefined;

/** A node of the parsed document: only the fields the caret and code blocks read. */
interface TreeNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: TreeNode[];
}

/** Elements the caret can't sit inside: it goes after them instead. */
const closed = new Set(["pre", "code", "table", "img", "br", "hr", "input"]);

/** Puts the streaming caret right after the last word, inside the block that holds it. */
function caretAfterLastWord() {
  return (tree: TreeNode) => {
    let parent = tree;
    for (;;) {
      const last = [...(parent.children ?? [])]
        .reverse()
        .find((node) => node.type === "element" || (node.value ?? "").trim() !== "");
      if (last?.type !== "element" || closed.has(last.tagName ?? "")) break;
      parent = last;
    }
    parent.children = [
      ...(parent.children ?? []),
      { type: "element", tagName: "span", properties: { dataCaret: "" }, children: [] },
    ];
  };
}
const caretPlugins = [caretAfterLastWord] as NonNullable<Options["rehypePlugins"]>;

function textOf(node: TreeNode | undefined): string {
  if (!node) return "";
  return node.value ?? (node.children ?? []).map(textOf).join("");
}

function Caret() {
  return (
    <>
      <style href="kolam-caret" precedence="kolam">
        {caretKeyframes}
      </style>
      <span aria-hidden="true" data-slot="message-caret" className={styles.caret()} />
    </>
  );
}

/** A link that passed the URL filter: it opens in a new tab and tells the target nothing. */
function SafeLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link()}>
      {children}
    </a>
  );
}

/** How each Markdown element renders. Raw HTML never reaches here: the parser escapes it. */
function markdownComponents(allowImage: MessageProps["allowImage"]): Components {
  return {
    // Only http, https and mailto links work; any other link shows its text alone.
    a({ href, children }) {
      const url = safeUrl(href);
      return url ? <SafeLink href={url}>{children}</SafeLink> : children;
    },
    // A remote image is a link named by its alt text, so nothing loads from its URL, unless the
    // app allows that URL.
    img({ src, alt }) {
      const url = safeUrl(typeof src === "string" ? src : undefined);
      if (!url || url.toLowerCase().startsWith("mailto:")) return alt;
      if (allowImage?.(url)) {
        return <img src={url} alt={alt ?? ""} loading="lazy" className={styles.image()} />;
      }
      return <SafeLink href={url}>{alt || url}</SafeLink>;
    },
    // A fence is a code block in the fence's language.
    pre({ node }) {
      const code = (node as TreeNode | undefined)?.children?.find(
        (child) => child.tagName === "code",
      );
      const classes = code?.properties?.className;
      const language = (Array.isArray(classes) ? classes : [])
        .map(String)
        .find((name) => name.startsWith("language-"))
        ?.slice("language-".length);
      return <CodeBlock language={language} code={textOf(code).replace(/\n$/, "")} />;
    },
    code({ children }) {
      return <code className={styles.inlineCode()}>{children}</code>;
    },
    span({ node, children, ...props }) {
      return "data-caret" in props ? <Caret /> : <span {...props}>{children}</span>;
    },
  };
}

/** The Markdown content. Its own component, so a thread re-rendering never parses it again. */
const MessageContent = memo(function MessageContent({
  content,
  streaming,
  allowImage,
}: Pick<MessageProps, "content" | "streaming" | "allowImage">) {
  const loaded = useSyncExternalStore(subscribe, loadedParser, noParser);
  const components = useMemo(() => markdownComponents(allowImage), [allowImage]);
  if (!loaded) {
    return (
      <div data-slot="message-content" className={styles.content()}>
        <p className={styles.plain()}>
          {content}
          {streaming ? <Caret /> : null}
        </p>
      </div>
    );
  }
  return (
    <div data-slot="message-content" data-markdown="" className={styles.content()}>
      <loaded.Markdown
        remarkPlugins={loaded.plugins}
        rehypePlugins={streaming ? caretPlugins : undefined}
        // Every URL is kept or dropped by the link and image renderers above.
        urlTransform={(url) => safeUrl(url) ?? ""}
        components={components}
      >
        {content ?? ""}
      </loaded.Markdown>
    </div>
  );
});

function AlertIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16h.01" />
    </svg>
  );
}

function RetryIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" />
    </svg>
  );
}

function ThumbsUpIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 11v9H4v-9zM7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2.3l-1 6a2 2 0 0 1-2 1.7H7" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
    </svg>
  );
}

/** A 28 px ghost icon button with a tooltip that repeats its name. */
function Action({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip content={label}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={label}
        aria-pressed={pressed}
        className={styles.action()}
        onClick={onClick}
      >
        {children}
      </Button>
    </Tooltip>
  );
}

function CopyAction({ label, value }: { label: string; value: string }) {
  return (
    <Tooltip content={label}>
      <CopyButton
        value={value}
        variant="inline"
        size="sm"
        aria-label={label}
        className={styles.copy()}
      />
    </Tooltip>
  );
}

/**
 * One turn in a conversation: who said it, what they said, and what can be done with it. The
 * content is Markdown from a person or a model, so it is treated as untrusted.
 */
export function Message({
  role,
  content,
  name,
  avatar,
  time,
  streaming = false,
  error,
  attachments,
  trace,
  onRetry,
  onFeedback,
  onEdit,
  actions,
  allowImage,
  className,
  children,
}: MessageProps & { children?: ReactNode; className?: string }) {
  const [good, setGood] = useState(false);
  const slots = messageStyles({ role });
  const body =
    children ??
    (content !== undefined || streaming ? (
      <MessageContent content={content} streaming={streaming} allowImage={allowImage} />
    ) : null);

  if (role === "system") {
    return (
      <div data-slot="message" data-role="system" className={slots.root({ className })}>
        {body}
      </div>
    );
  }

  const failed = error !== undefined && error !== null && error !== false;
  // Copy puts the Markdown source on the clipboard, as the person or model wrote it.
  const source = content ?? "";
  const defaultActions =
    role === "assistant" ? (
      <>
        <CopyAction label="Copy reply" value={source} />
        {onRetry ? (
          <Action label="Try again" onClick={onRetry}>
            <RetryIcon />
          </Action>
        ) : null}
        {onFeedback ? (
          <Action
            label="Good reply"
            pressed={good}
            onClick={() => {
              setGood(!good);
              onFeedback(good ? null : "good");
            }}
          >
            <ThumbsUpIcon />
          </Action>
        ) : null}
      </>
    ) : (
      <>
        {onEdit ? (
          <Action label="Edit message" onClick={onEdit}>
            <PencilIcon />
          </Action>
        ) : null}
        <CopyAction label="Copy message" value={source} />
      </>
    );
  // A streaming or failed message has nothing to act on yet.
  const actionRow =
    streaming || failed ? null : (
      <div data-slot="message-actions" className={slots.actions()}>
        {actions ?? defaultActions}
      </div>
    );
  const errorRow = failed ? (
    <>
      <div role="alert" data-slot="message-error" className={slots.error()}>
        <AlertIcon />
        <span>{error}</span>
      </div>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          startIcon={<RetryIcon />}
          className={slots.retry()}
          onClick={onRetry}
        >
          Try again
        </Button>
      ) : null}
    </>
  ) : null;
  const files = attachments ? (
    <div data-slot="message-attachments" className={slots.attachments()}>
      {attachments}
    </div>
  ) : null;

  if (role === "user") {
    return (
      <div data-slot="message" data-role="user" className={slots.root({ className })}>
        {files}
        {body ? <Bubble align="end">{body}</Bubble> : null}
        {errorRow}
        {actionRow}
      </div>
    );
  }

  return (
    <div
      data-slot="message"
      data-role="assistant"
      data-streaming={streaming ? "" : undefined}
      className={slots.root({ className })}
    >
      <span data-slot="message-avatar" className={slots.avatar()}>
        {avatar ?? <Avatar size="sm" name={name} />}
      </span>
      <div className={slots.body()}>
        {name || time ? (
          <div className={slots.header()}>
            {name ? (
              <span data-slot="message-name" className={slots.name()}>
                {name}
              </span>
            ) : null}
            {time ? (
              <span data-slot="message-time" className={slots.time()}>
                {time}
              </span>
            ) : null}
          </div>
        ) : null}
        {trace}
        {body}
        {files}
        {errorRow}
        {actionRow}
      </div>
    </div>
  );
}
