"use client";

import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import {
  bracketMatching,
  HighlightStyle,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { EditorState, type Extension } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useId, useRef } from "react";

/**
 * Colours of the editor, all from the code tokens: dark in both modes, like every code surface.
 * Keyboard focus shows as the ring colour around the editing area.
 */
const editorTheme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "var(--code-surface)",
      color: "var(--code-text)",
      fontSize: "0.8125rem",
    },
    "&.cm-focused": {
      outline: "var(--ring-width) solid var(--ring)",
      outlineOffset: "calc(var(--ring-width) * -1)",
    },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      lineHeight: "1.75",
      paddingBlock: "var(--k-space-4)",
    },
    ".cm-content": { caretColor: "var(--code-text)", paddingInlineEnd: "var(--k-space-4)" },
    ".cm-cursor, .cm-dropCursor": { borderInlineStartColor: "var(--code-text)" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection":
      { backgroundColor: "color-mix(in oklab, var(--code-text) 22%, transparent)" },
    ".cm-activeLine": { backgroundColor: "color-mix(in oklab, var(--code-text) 5%, transparent)" },
    ".cm-gutters": {
      backgroundColor: "var(--code-surface)",
      color: "var(--code-comment)",
      border: "none",
    },
    ".cm-lineNumbers .cm-gutterElement": {
      minWidth: "2.75rem",
      paddingInline: "0 var(--k-space-3)",
    },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--code-text)" },
    "&.cm-focused .cm-matchingBracket": {
      backgroundColor: "color-mix(in oklab, var(--code-text) 18%, transparent)",
    },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  {
    tag: [tags.keyword, tags.modifier, tags.operatorKeyword, tags.controlKeyword],
    color: "var(--code-keyword)",
  },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--code-string)" },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "var(--code-number)" },
  {
    tag: [
      tags.function(tags.variableName),
      tags.function(tags.propertyName),
      tags.tagName,
      tags.typeName,
      tags.className,
    ],
    color: "var(--code-function)",
  },
  {
    tag: [tags.comment, tags.lineComment, tags.blockComment],
    color: "var(--code-comment)",
    fontStyle: "italic",
  },
  {
    tag: [tags.punctuation, tags.bracket, tags.angleBracket, tags.separator, tags.operator],
    color: "var(--code-punctuation)",
  },
  { tag: [tags.attributeName, tags.propertyName], color: "var(--code-text)" },
]);

function language(path: string): Extension {
  if (path.endsWith(".css")) return css();
  if (path.endsWith(".json")) return json();
  return javascript({ jsx: true, typescript: true });
}

export interface CodeEditorProps {
  /** The open file, such as `App.tsx`. */
  path: string;
  content: string;
  onChange: (path: string, content: string) => void;
}

/**
 * The CodeMirror 6 editor of the open file. Each file keeps its own undo history while the page
 * is open. Tab indents; Escape then Tab moves focus out of the editor. A change made outside the
 * editor (switching primitives, a reset) replaces the text it shows.
 */
export function CodeEditor({ path, content, onChange }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const states = useRef(new Map<string, EditorState>());
  const current = useRef(path);
  const change = useRef(onChange);
  change.current = onChange;
  const hintId = useId();

  const stateFor = (file: string, text: string) => {
    const kept = states.current.get(file);
    if (kept && kept.doc.toString() === text) return kept;
    return EditorState.create({
      doc: text,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        highlightActiveLine(),
        language(file),
        syntaxHighlighting(highlight),
        editorTheme,
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.contentAttributes.of({
          "aria-label": `Code editor: ${file}`,
          "aria-describedby": hintId,
          // Focusable by its own attribute too, so checkers see the scrolling editor as reachable.
          tabindex: "0",
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) change.current(file, update.state.doc.toString());
        }),
      ],
    });
  };

  // The view is made once; files and text are handled below.
  useEffect(() => {
    if (!host.current) return;
    view.current = new EditorView({ parent: host.current, state: stateFor(path, content) });
    return () => {
      if (view.current) states.current.set(current.current, view.current.state);
      view.current?.destroy();
      view.current = null;
    };
  }, []);

  // stateFor reads only refs.
  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    if (current.current !== path) {
      states.current.set(current.current, editor.state);
      current.current = path;
      editor.setState(stateFor(path, content));
      return;
    }
    const shown = editor.state.doc.toString();
    if (shown !== content) {
      editor.dispatch({ changes: { from: 0, to: shown.length, insert: content } });
    }
  }, [path, content]);

  return (
    <div className="relative size-full min-h-0" data-playground-editor="">
      <div ref={host} className="size-full" />
      <p id={hintId} className="sr-only">
        Tab indents. To leave the editor, press Escape, then Tab.
      </p>
    </div>
  );
}
