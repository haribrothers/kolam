// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface ConfirmationDetail {
  label: string;
  value: string;
}

/** What the block shows for each prop it doesn't get. */
export const confirmationSample = {
  title: "Send an email to 12 customers?",
  tool: "send_email",
  hint: "needs your OK",
  details: [
    { label: "To", value: "Customers on the Team plan" },
    { label: "Subject", value: "Your plan is changing on 1 January" },
  ] satisfies ConfirmationDetail[],
  note: "Nothing is sent until you allow it. Sent emails can't be recalled.",
};
