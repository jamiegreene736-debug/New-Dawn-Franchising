export interface SharedDraftSummary {
  id: string;
  ownerId: string;
  editorIds: string[];
  subject: string;
  version: number;
  updatedAt: string;
}

export interface SharedDraft extends SharedDraftSummary {
  body: string;
  comments: {
    id: string;
    authorId: string;
    body: string;
    createdAt: string;
  }[];
}
