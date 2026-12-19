# Inbound workflow pilot

Use a staging deployment with isolated Netlify Identity, email confirmation required, email login enabled and signup open. Confirmation and recovery links must target the staging origin. Default links to the site root forward to /workflows/inbound/. An unavailable or unsafe configuration keeps the planner public and credentials hidden. Keep this change in draft until the full verification flow passes.

## Checks

- Run npm ci, npm run build:workflow and node --test workflow.test.mjs.
- Confirm the template, guide link, canonical URL and sitemap are public. Verify keyboard navigation, mobile width, colour themes and the no-JavaScript view.
- With an approved staging account, build a plan, verify by email, return to the original tab and save. Check recovery, expired sessions, fresh-session reload, sign-out, deletion and isolation from a second test account. Deploy previews use deploy-specific storage. Retest after redeploying.
- Verify the Identity settings response actually requires confirmation. Use a separate test project when Identity shares a production account pool. Do not run account tests on production.

## Data and measurement

The planner stores the source, routing role, response target and UTC save date under the verified account ID. There is no free-text customer field. A pre-login draft lasts only in its browser tab. The workflow sends no messages and triggers no charges, marketing enrolment or contact requests.

With analytics consent, the existing analytics integration receives the following events without workflow fields, identity information or URL parameters.

| Event | Trigger |
| --- | --- |
| inbound_plan_created | User explicitly generates the plan |
| inbound_email_verified | Successful confirmation callback |
| inbound_workflow_saved | Successful private save |
| inbound_repeat_save | A successful save that replaces one from an earlier UTC day |

Repeat saves are a subset of saves. Do not add them to the total. A page refresh, a sign-in, or reopening a workflow counts as none of these actions. Keep any sales enquiries in the existing separate contact reporting. Verify events in a staging analytics view before using them to decide on expansion.
