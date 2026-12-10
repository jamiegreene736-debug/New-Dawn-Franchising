import type { StaffText } from "../shared/workspace-texts";

type QuoMessage = {
  id: string;
  phoneNumberId: string;
  from: string;
  to: string[];
  direction: string;
  text?: string;
  createdAt: string;
  status: string;
};

export function directText(
  raw: QuoMessage,
  lineId: string,
  ownNumber: string,
): StaffText | null {
  const outgoing = raw.direction === "outgoing";
  if (
    raw.phoneNumberId !== lineId ||
    !Array.isArray(raw.to) ||
    raw.to.length !== 1 ||
    (outgoing
      ? raw.from !== ownNumber
      : raw.direction !== "incoming" || raw.to[0] !== ownNumber)
  )
    return null;
  const phone = outgoing ? raw.to[0] : raw.from;
  if (
    !/^\+[1-9]\d{6,14}$/.test(phone) ||
    !raw.id ||
    !Number.isFinite(Date.parse(raw.createdAt))
  )
    return null;
  return {
    id: raw.id,
    phone,
    body: raw.text || "[Media message]",
    outgoing,
    at: raw.createdAt,
    status: raw.status,
  };
}

// The versioned feed returns all SMS on a line. The v1 participant endpoint
// returns the history of one specific conversation, including older pages.
export class TextProvider {
  private lineCache?: { number: string; until: number };
  constructor(
    readonly lineId: string,
    private readonly token: string,
    private readonly request: typeof fetch = fetch,
  ) {}
  get configured() {
    return Boolean(this.lineId && this.token);
  }

  private async get<T>(
    path: string,
    params?: URLSearchParams,
    versioned = false,
  ): Promise<T> {
    const url = new URL(path, "https://api.quo.com");
    if (params) url.search = params.toString();
    const response = await this.request(url, {
      headers: {
        Authorization: this.token,
        ...(versioned ? { "Quo-Api-Version": "2026-03-30" } : {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw new Error(
        "Quo could not load this line. Check the connection and try again.",
      );
    return response.json() as Promise<T>;
  }

  async line(): Promise<string> {
    if (this.lineCache && Date.now() < this.lineCache.until)
      return this.lineCache.number;
    const { data } = await this.get<{ data: { id: string; number: string } }>(
      "/v1/phone-numbers/" + encodeURIComponent(this.lineId),
    );
    if (data.id !== this.lineId || !/^\+[1-9]\d{6,14}$/.test(data.number))
      throw new Error("Quo did not return the configured line.");
    this.lineCache = { number: data.number, until: Date.now() + 300000 };
    return data.number;
  }

  async messages(
    phone?: string,
    cursor?: string,
  ): Promise<{ messages: StaffText[]; cursor: string | null }> {
    const line = await this.line();
    const params = new URLSearchParams({ phoneNumberId: this.lineId });
    if (phone) {
      params.set("participants", phone);
      params.set("maxResults", "50");
    } else params.set("limit", "50");
    if (cursor) params.set(phone ? "pageToken" : "after", cursor);
    const response = await this.get<{
      data: QuoMessage[];
      nextCursor?: string | null;
      nextPageToken?: string | null;
    }>(phone ? "/v1/messages" : "/messages", params, !phone);
    if (!Array.isArray(response.data))
      throw new Error("Quo returned an unreadable message history.");
    const messages = response.data
      .map((record) => directText(record, this.lineId, line))
      .filter((m): m is StaffText => !!m && (!phone || m.phone === phone));
    return {
      messages,
      cursor: (phone ? response.nextPageToken : response.nextCursor) ?? null,
    };
  }
}
