// Realistic stand-in values for template preview/test-send, keyed by the
// {{variable}} names used across the editable email templates. Falls back
// to a readable "Sample Foo Bar" for any variable name not listed here,
// rather than leaving the raw {{token}} or an ugly "[Sample foo_bar]"
// bracket placeholder in what's supposed to be a preview of the real thing.
export const SAMPLE_VARS: Record<string, string> = {
  client_name: "Jordan Lee",
  name: "Jordan Lee",
  email: "jordan@example.com",
  password: "Xk9-Trial-42",
  title: "Service Agreement — Website Redesign",
  contract_url: "https://elifstudio.in/login",
  invoice_number: "INV-2044",
  currency: "INR",
  total: "1,50,000",
  amount: "1,50,000",
  due_date: "Aug 5, 2026",
  invoice_url: "https://elifstudio.in/login",
  project_name: "Website Redesign",
  new_status: "In Review",
  message_preview: "The homepage mockups are ready for your review.",
};

function titleCase(name: string): string {
  return name
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function fillSampleVars(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => SAMPLE_VARS[name] || `Sample ${titleCase(name)}`);
}
