"use client";

import {
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline,
} from "lucide-react";
import { useCallback, useRef } from "react";
import { cn } from "@/lib/utils";

interface RichTextEditorProps {
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: number;
}

const TOOLBAR = [
  { cmd: "bold", icon: Bold, label: "Bold" },
  { cmd: "italic", icon: Italic, label: "Italic" },
  { cmd: "underline", icon: Underline, label: "Underline" },
  { cmd: "insertUnorderedList", icon: List, label: "Bullet list" },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "Numbered list" },
] as const;

const EDITOR_CONTENT_CLASS = cn(
  "px-3 py-2.5 text-sm leading-relaxed text-content outline-none",
  "empty:before:pointer-events-none empty:before:text-content-subtle empty:before:content-[attr(data-placeholder)]",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_li]:my-0.5 [&_li]:pl-1",
);

export function RichTextEditor({
  onChange,
  placeholder = "Describe the issue or suggestion in detail…",
  className,
  minHeight = 180,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const syncValue = useCallback(() => {
    const html = editorRef.current?.innerHTML ?? "";
    onChange(html);
  }, [onChange]);

  function saveSelection() {
    const selection = window.getSelection();
    if (
      !selection ||
      selection.rangeCount === 0 ||
      !editorRef.current?.contains(selection.anchorNode)
    ) {
      return;
    }
    savedRangeRef.current = selection.getRangeAt(0).cloneRange();
  }

  function restoreSelection() {
    const selection = window.getSelection();
    if (!selection || !savedRangeRef.current) return;
    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
  }

  function insertList(type: "ul" | "ol") {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    restoreSelection();

    const command = type === "ul" ? "insertUnorderedList" : "insertOrderedList";
    const applied = document.execCommand(command, false);

    if (!applied) {
      const selection = window.getSelection();
      const list = document.createElement(type);
      const item = document.createElement("li");

      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const text = range.toString();
        item.textContent = text || "";
        list.appendChild(item);
        range.deleteContents();
        range.insertNode(list);

        const nextRange = document.createRange();
        nextRange.selectNodeContents(item);
        nextRange.collapse(false);
        selection.removeAllRanges();
        selection.addRange(nextRange);
      } else {
        item.innerHTML = "<br>";
        list.appendChild(item);
        editor.appendChild(list);

        const nextRange = document.createRange();
        nextRange.setStart(item, 0);
        nextRange.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(nextRange);
      }
    }

    savedRangeRef.current = null;
    syncValue();
  }

  function runCommand(command: string) {
    const editor = editorRef.current;
    if (!editor) return;

    editor.focus();
    restoreSelection();

    if (command === "insertUnorderedList") {
      insertList("ul");
      return;
    }
    if (command === "insertOrderedList") {
      insertList("ol");
      return;
    }
    if (command === "createLink") {
      const url = window.prompt("Link URL");
      if (url) document.execCommand("createLink", false, url);
    } else {
      document.execCommand(command, false);
    }

    savedRangeRef.current = null;
    syncValue();
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    syncValue();
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-surface-elevated",
        className,
      )}
    >
      <div
        className="flex flex-wrap items-center gap-0.5 border-b border-border bg-surface-muted px-2 py-1.5"
        onMouseDown={saveSelection}
      >
        {TOOLBAR.map(({ cmd, icon: Icon, label }) => (
          <button
            key={cmd}
            type="button"
            title={label}
            aria-label={label}
            onMouseDown={(e) => {
              e.preventDefault();
              runCommand(cmd);
            }}
            className="rounded p-1.5 text-content-muted hover:bg-surface-elevated hover:text-content"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
        <button
          type="button"
          title="Insert link"
          aria-label="Insert link"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand("createLink");
          }}
          className="rounded p-1.5 text-content-muted hover:bg-surface-elevated hover:text-content"
        >
          <Link2 className="h-4 w-4" />
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Rich text editor"
        data-placeholder={placeholder}
        suppressContentEditableWarning
        onSelect={saveSelection}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onInput={syncValue}
        onBlur={syncValue}
        onPaste={handlePaste}
        className={EDITOR_CONTENT_CLASS}
        style={{ minHeight }}
      />
    </div>
  );
}
