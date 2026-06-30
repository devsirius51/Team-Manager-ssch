export interface FeedbackAttachmentMeta {
  id: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface FeedbackSubmission {
  id: string;
  bidderId: string;
  bidderName: string;
  bidderEmail: string;
  subject: string;
  bodyHtml: string;
  attachments: FeedbackAttachmentMeta[];
  allowFollowUp: boolean;
  status: "submitted";
  createdAt: string;
}

export interface FeedbackDraftInput {
  subject: string;
  bodyHtml: string;
  attachments: FeedbackAttachmentMeta[];
  allowFollowUp: boolean;
}
