import { useEffect, useState, type RefObject } from "react";
import { Bold, Italic, Underline, Link2, RemoveFormatting } from "lucide-react";
import { publicMailLink } from "@shared/mail-formatted-body";
import {
  composeParts,
  setFormat,
  type FormatName,
  type FormatSpan,
} from "@shared/mail-compose-format";

export function MailFormatTools({
  input,
  body,
  format = [],
  change,
  disabled,
}: {
  input: RefObject<HTMLTextAreaElement | null>;
  body: string;
  format?: FormatSpan[];
  change: (format: FormatSpan[]) => void;
  disabled: boolean;
}) {
  const [notice, setNotice] = useState(""),
    [link, setLink] = useState(""),
    [linkRange, setLinkRange] = useState<{
      range: [number, number];
      body: string;
    } | null>(null);
  const select = (): [number, number] | null => {
    const el = input.current;
    if (!el || el.selectionStart === el.selectionEnd) {
      setNotice("Select the text to format.");
      return null;
    }
    return [el.selectionStart, el.selectionEnd];
  };
  const apply = (
    field: FormatName | "clear",
    range = select(),
    value?: string,
  ) => {
    if (!range) return;
    const result = setFormat(format, ...range, field, value);
    if (result.length > 150) {
      setNotice("This message has reached its formatting limit.");
      return;
    }
    change(result);
    setNotice("");
    setLinkRange(null);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(...range);
    });
  };
  const openLink = () => {
    const range = select();
    if (range) {
      setLinkRange({ range, body });
      setLink("");
      setNotice("");
    }
  };
  useEffect(() => {
    const field = input.current;
    if (!field || disabled) return;
    function shortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.repeat ||
          event.isComposing || field!.selectionStart === field!.selectionEnd) return;
      const key = event.key.toLowerCase();
      if (!["b", "i", "u", "k"].includes(key)) return;
      event.preventDefault();
      event.stopPropagation();
      if (key === "k") openLink();
      else apply(key === "b" ? "bold" : key === "i" ? "italic" : "underline");
    }
    field.addEventListener("keydown", shortcut);
    return () => field.removeEventListener("keydown", shortcut);
  });
  return (
    <div className="sm-format">
      <div role="toolbar" aria-label="Message formatting">
        {(["bold", "italic", "underline"] as const).map((s) => (
          <button
            key={s}
            aria-label={s[0].toUpperCase() + s.slice(1)}
            title={s[0].toUpperCase() + s.slice(1) + " (⌘/Ctrl + " + s[0].toUpperCase() + ")"}
            type="button"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(s)}
          >
            {s === "bold" ? <Bold size={15}/> : s === "italic" ? <Italic size={15}/> : <Underline size={15}/>}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          aria-label="Add link" title="Add link (⌘/Ctrl + K)"
          onClick={openLink}
        >
          <Link2 size={15}/>
        </button>
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          aria-label="Clear formatting" title="Clear formatting"
          onClick={() => apply("clear")}
        >
          <RemoveFormatting size={15}/>
        </button>
      </div>
      {linkRange && (
        <div>
          <label>
            Link URL
            <input
              type="url" autoFocus
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={
              disabled || linkRange.body !== body || !publicMailLink(link)
            }
            onClick={() => apply("href", linkRange.range, publicMailLink(link))}
          >
            Apply link
          </button>
          <button type="button" onClick={() => setLinkRange(null)}>
            Cancel
          </button>
        </div>
      )}
      {!!format.length && (
        <details open>
          <summary>Formatting preview</summary>
          <div className="sm-body">
            {composeParts(body, format).map(({ text, style }, i) => (
              <span
                key={i}
                style={{
                  fontWeight: style.bold ? 700 : undefined,
                  fontStyle: style.italic ? "italic" : undefined,
                  textDecoration:
                    style.underline || style.href ? "underline" : undefined,
                }}
                title={style.href}
              >
                {text}
              </span>
            ))}
          </div>
        </details>
      )}
      {notice && <small role="status">{notice}</small>}
    </div>
  );
}
