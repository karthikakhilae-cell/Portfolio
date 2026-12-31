import { SOCIAL_LINKS } from "../constants";

export const NOT_SENT = "Your message wasn't sent.";

/** The same message, ready to send from the visitor's own email. */
export function emailInstead(form: { name: string; message: string; project?: string }) {
  const subject = `${form.project ? `${form.project}: ` : ""}message from ${form.name}`;
  return `${SOCIAL_LINKS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(form.message)}`;
}
