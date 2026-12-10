import { useState, type RefObject } from "react";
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
  return (
    <div className="sm-format">
      <div role="toolbar" aria-label="Message formatting">
        {(["bold", "italic", "underline"] as const).map((s) => (
          <button
            key={s}
            type="button"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(s)}
          >
            {s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const r = select();
            if (r) {
              setLinkRange({ range: r, body });
              setLink("");
              setNotice("");
            }
          }}
        >
          Add link
        </button>
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => apply("clear")}
        >
          Clear formatting
        </button>
      </div>
      {linkRange && (
        <div>
          <label>
            Link URL
            <input
              type="url"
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
