import { createElement, useState } from "react";
import {
  mailTextTags,
  publicMailLink,
  type MailTextNode,
} from "@shared/mail-formatted-body";
import type { MailMessage } from "@shared/staff-mailboxes";
const permitted = new Set<string>(mailTextTags);
function renderNodes(nodes: MailTextNode[]): React.ReactNode[] {
  return nodes.map((node, index) => {
    if (typeof node === "string") return node;
    if (!permitted.has(node.tag)) return null;
    if (node.tag === "br") return <br key={index} />;
    const content = renderNodes(node.children);
    if (node.tag === "a") {
      const href = publicMailLink(node.href);
      return href ? (
        <a
          key={index}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
        >
          {content}
        </a>
      ) : (
        content
      );
    }
    return createElement(node.tag, { key: index }, content);
  });
}
export function FormattedMail({ message }: { message: MailMessage }) {
  const [plain, setPlain] = useState(false);
  if (!message.formattedBody?.length)
    return (
      <p className="sm-body" data-mail-body={message.id}>
        {message.body}
      </p>
    );
  return (
    <>
      <button type="button" onClick={() => setPlain((value) => !value)}>
        {plain ? "Show formatted message" : "Show plain text"}
      </button>
      {plain ? (
        <p className="sm-body" data-mail-body={message.id}>
          {message.body}
        </p>
      ) : (
        <div className="sm-formatted-body" data-mail-body={message.id}>
          {renderNodes(message.formattedBody)}
        </div>
      )}
    </>
  );
}
