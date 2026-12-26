import { bundledPortfolio } from "./portfolioApi";

export type ContactResult = "accepted" | "activation" | "failed" | "limited";
type Inquiry = { name: string; email: string; subject: string; message: string; website: string };

// Keep the recipient fixed to the published inbox. Never take a destination
// or provider options from submitted form fields.
const inbox = bundledPortfolio.personalInfo.email;

export async function submitInquiry(inquiry: Inquiry, api?: string): Promise<ContactResult> {
  if (inquiry.website) return "failed";
  const url = api || "https://formsubmit.co/ajax/" + inbox;
  const { name, email, subject, message } = inquiry;
  const body = api
    ? JSON.stringify(inquiry)
    : new URLSearchParams({
        name,
        email,
        message,
        _subject: "Portfolio · " + (subject || "Message from " + name),
        _template: "table",
      });
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 40000);
  try {
    const response = await fetch(url, {
      method: "POST",
      body,
      credentials: "omit",
      signal: controller.signal,
      headers: api
        ? { "Content-Type": "application/json", Accept: "application/json" }
        : { Accept: "application/json" },
    });
    if (response.status === 429) return "limited";
    const result = await response.json();
    if (!api && /activat(?:e|ion)|confirm your email/i.test(result?.message ?? "")) return "activation";
    const accepted = result?.success === true || (!api && result?.success === "true");
    return response.ok && accepted ? "accepted" : "failed";
  } catch {
    // A timed out request might have gone through. Avoid a second submission.
    return "failed";
  } finally {
    clearTimeout(timeout);
  }
}
