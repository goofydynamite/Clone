/**
 * Client notification helpers.
 *
 * NOTE: This target project does not yet have an email-sending layer
 * (`@/lib/email`, `@/lib/email-automations`) ported over, so these
 * functions are fire-and-forget no-ops that log intent. Once the email
 * module is ported, wire the actual sends back in here — the call sites
 * in the Projects module already invoke these with the correct signatures.
 */

type NotificationType =
  | "invoice_received"
  | "payment_confirmed"
  | "status_changed"
  | "new_message"
  | "new_deliverable"
  | "change_request_update";

function logNotification(type: NotificationType, details: Record<string, unknown>) {
  console.log(`[notifications] ${type}`, details);
}

/**
 * Notify client about a new invoice.
 */
export async function notifyInvoiceSent(
  clientId: string,
  invoiceNumber: string,
  total: number,
  currency: string,
  dueDate: string,
  invoiceId: string
): Promise<void> {
  logNotification("invoice_received", { clientId, invoiceNumber, total, currency, dueDate, invoiceId });
}

/**
 * Notify client about a successful payment.
 */
export async function notifyPaymentConfirmed(
  clientId: string,
  invoiceNumber: string,
  amount: number,
  currency: string
): Promise<void> {
  logNotification("payment_confirmed", { clientId, invoiceNumber, amount, currency });
}

/**
 * Notify client about a project status change.
 */
export async function notifyStatusChanged(
  clientId: string,
  projectName: string,
  newStatus: string
): Promise<void> {
  logNotification("status_changed", { clientId, projectName, newStatus });
}

/**
 * Notify client about a new message from the team.
 */
export async function notifyNewMessage(
  clientId: string,
  projectName: string,
  messagePreview: string
): Promise<void> {
  logNotification("new_message", { clientId, projectName, messagePreview });
}

/**
 * Notify client about a new deliverable ready for review.
 */
export async function notifyNewDeliverable(
  clientId: string,
  projectName: string,
  deliverableTitle: string
): Promise<void> {
  logNotification("new_deliverable", { clientId, projectName, deliverableTitle });
}

/**
 * Notify client about a change request status update.
 */
export async function notifyChangeRequestUpdate(
  clientId: string,
  projectName: string,
  newStatus: string
): Promise<void> {
  logNotification("change_request_update", { clientId, projectName, newStatus });
}
