"use client";

import { type ReactNode, type Ref, useMemo, useState } from "react";
import { Attachment } from "../../src/attachment";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { PromptInput, type PromptInputCommand } from "../../src/prompt-input";
import { Toggle } from "../../src/toggle";
import { Tooltip } from "../../src/tooltip";
import { AiContext, type AiContextProps } from "../ai-context/ai-context";
import { AiModelSelector, type AiModelSelectorProps } from "../ai-model-selector/ai-model-selector";
import { type Mention, type PromptAttachment, promptSample } from "./sample-data";

export type { Mention, PromptAttachment } from "./sample-data";

/** A command that "/" offers, such as "review". */
export type PromptCommand = PromptInputCommand;

/** Something the assistant may use, switched on and off beside the text, such as "Docs search". */
export interface PromptTool {
  id: string;
  label: string;
  pressed?: boolean;
}

export interface PromptMessage {
  text: string;
  attachments: PromptAttachment[];
  /** The people and files mentioned with @, once each. */
  mentions: Mention[];
}

export interface AiPromptInputProps {
  /** The text, when you control it. */
  value?: string;
  /** The text at first, when the input keeps its own. Pass "" to start empty. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called on Enter or Send with the text, the attachments and the mentions. */
  onSubmit?: (message: PromptMessage) => void;
  /** "streaming" turns Send into Stop. */
  status?: "ready" | "streaming";
  onStop?: () => void;
  placeholder?: string;
  /** Files shown above the text; any at all enable Send. */
  attachments?: PromptAttachment[];
  /** Shows a remove button on each attachment. */
  onRemoveAttachment?: (id: string) => void;
  /** Shows "Attach files"; pasted files arrive here too. */
  onAttach?: (files: File[]) => void;
  /** Send needs text: attachments alone don't enable it. */
  requireText?: boolean;
  /** Toggles after "Attach files". With them the model menu moves beside Send. */
  tools?: PromptTool[];
  onToolChange?: (id: string, pressed: boolean) => void;
  /** The model menu, with how hard it thinks when `onEffortChange` is given. */
  model?: Omit<AiModelSelectorProps, "size">;
  /** The context ring before Send. */
  context?: AiContextProps;
  /** Shows "Dictate". The app turns speech into text and puts it into the input. */
  onVoice?: (event: { state: "start" | "stop" }) => void;
  /** How loud the voice is while dictating, 0 to 1: the ring round the microphone follows it. */
  voiceLevel?: number;
  /** People and files that "@" offers. Without them "@" is a plain character. */
  mentions?: Mention[];
  /** Commands that a "/" typed first offers. */
  commands?: PromptCommand[];
  /** The most characters the text can have. */
  maxLength?: number;
  /** Shows the count only from this many characters. */
  countFrom?: number;
  /** compact: "Attach files" is a round plus, then the text and Send on one line, as on a phone. */
  variant?: "default" | "compact";
  /** The text area, such as to focus it when a new chat starts. */
  inputRef?: Ref<HTMLTextAreaElement>;
  /** A line under the input. */
  note?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * Where people write to an assistant, with what they attach, the tools it may use, the model, how
 * full the context is and their voice. Enter sends and Shift + Enter adds a line. "@" offers the
 * people and files in `mentions`, and a first "/" the `commands`: Enter or Tab puts one in. A
 * mention is a chip that Backspace takes out in one step.
 */
export function AiPromptInput({
  value,
  defaultValue = promptSample.value,
  onValueChange,
  onSubmit,
  status = "ready",
  onStop,
  placeholder = "Ask anything",
  attachments = promptSample.attachments,
  onRemoveAttachment,
  onAttach,
  requireText,
  tools,
  onToolChange,
  model,
  context,
  onVoice,
  voiceLevel = 0,
  mentions,
  commands,
  maxLength,
  countFrom,
  variant = "default",
  inputRef,
  note = promptSample.note,
  disabled = false,
  className,
}: AiPromptInputProps) {
  const [ownText, setOwnText] = useState(defaultValue);
  const compact = variant === "compact";
  const offered = useMemo(
    () =>
      mentions?.map(({ id, label, kind }) => ({
        id,
        label,
        icon: <Icon name={kind === "file" ? "file" : "user"} size="sm" />,
      })),
    [mentions],
  );
  const modelMenu = model ? (
    <AiModelSelector
      {...model}
      size="sm"
      className={`min-w-0 [&>span]:truncate ${model.className ?? ""}`}
    />
  ) : null;
  const toggles = tools?.length ? (
    // biome-ignore lint/a11y/useSemanticElements: a group of toggles, not a form fieldset.
    <div role="group" aria-label="Tools" className="flex min-w-0 items-center gap-1.5">
      {tools.map((tool) => (
        <Toggle
          key={tool.id}
          variant="outline"
          size="sm"
          pressed={tool.pressed ?? false}
          disabled={disabled}
          onPressedChange={(pressed) => onToolChange?.(tool.id, pressed)}
          className="h-7 px-2.5 font-normal text-xs aria-pressed:border-accent aria-pressed:bg-accent-subtle aria-pressed:text-accent-text aria-pressed:hover:bg-accent-subtle"
        >
          {tool.label}
        </Toggle>
      ))}
    </div>
  ) : null;
  const end =
    context || onVoice || (toggles && modelMenu) ? (
      <>
        {context ? <AiContext label={(share) => `Context ${share}% used`} {...context} /> : null}
        {toggles ? modelMenu : null}
        {onVoice ? <Dictate level={voiceLevel} disabled={disabled} onVoice={onVoice} /> : null}
      </>
    ) : null;

  return (
    <div data-slot="ai-prompt-input" className={`w-full min-w-0 ${className ?? ""}`}>
      <PromptInput
        value={value ?? ownText}
        onValueChange={(next) => {
          if (value === undefined) setOwnText(next);
          onValueChange?.(next);
        }}
        onSubmit={({ text, mentions: picked = [] }) =>
          onSubmit?.({
            text,
            attachments,
            mentions: picked.flatMap(({ id }) => mentions?.find((one) => one.id === id) ?? []),
          })
        }
        status={status}
        onStop={onStop}
        placeholder={placeholder}
        attachments={
          attachments.length > 0 ? (
            <ul aria-label="Attachments" className="flex min-w-0 flex-wrap items-start gap-2">
              {attachments.map((file) => (
                <li key={file.id} className="flex max-w-full">
                  <Attachment
                    name={file.name}
                    detail={file.detail}
                    kind={file.kind}
                    src={file.src}
                    progress={file.progress}
                    error={file.error}
                    onRemove={onRemoveAttachment ? () => onRemoveAttachment(file.id) : undefined}
                  />
                </li>
              ))}
            </ul>
          ) : null
        }
        onAttach={onAttach}
        attachPlacement={compact ? "start" : "toolbar"}
        requireText={requireText}
        toolbar={compact ? null : (toggles ?? modelMenu)}
        toolbarEnd={compact ? null : end}
        mentions={offered}
        commands={commands}
        maxLength={maxLength}
        countFrom={countFrom}
        variant={variant}
        inputRef={inputRef}
        note={note}
        disabled={disabled}
      />
    </div>
  );
}

/** The microphone: pressed, it turns into "Stop dictating", with a ring that follows the voice. */
function Dictate({
  level,
  disabled,
  onVoice,
}: {
  level: number;
  disabled: boolean;
  onVoice: NonNullable<AiPromptInputProps["onVoice"]>;
}) {
  const [dictating, setDictating] = useState(false);
  const name = dictating ? "Stop dictating" : "Dictate";
  return (
    <Tooltip content={name}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={name}
        data-dictating={dictating ? "" : undefined}
        disabled={disabled}
        onClick={() => {
          setDictating(!dictating);
          onVoice({ state: dictating ? "stop" : "start" });
        }}
        className="relative size-8! rounded-full! text-muted-foreground hover:text-foreground data-dictating:text-accent-text"
      >
        {dictating ? (
          <span
            aria-hidden="true"
            data-slot="ai-prompt-input-level"
            style={{ transform: `scale(${1 + Math.min(1, Math.max(0, level)) * 0.3})` }}
            className="absolute inset-0.5 rounded-full border-[length:var(--ai-prompt-input-level-width,2px)] border-accent transition-transform duration-(--duration-fast) ease-standard motion-reduce:transform-none! motion-reduce:transition-none"
          />
        ) : null}
        <Icon name="mic" />
      </Button>
    </Tooltip>
  );
}
