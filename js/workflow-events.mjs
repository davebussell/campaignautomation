// Send action names only. No workflow choices, contact details, account IDs or callback URLs.
const allowed = new Set([
  'inbound_plan_created', 'inbound_email_verified', 'inbound_workflow_saved', 'inbound_repeat_save'
]);
export function track(name, browser = window) {
  try {
    if (!allowed.has(name)) return;
    if (JSON.parse(browser.localStorage.getItem('ca_consent_v1'))?.analytics !== true) return;
    if (browser.location.hash.includes('token=')) return;
    browser.gtag?.('event', name, {page_location:browser.location.origin + '/workflows/inbound/'});
  } catch { /* Measurement must never prevent using or saving the planner. */ }
}
