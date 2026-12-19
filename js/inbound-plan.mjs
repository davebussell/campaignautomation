export const channels = ['Website form','Shared inbox','Phone enquiry'];
export const owners = ['Sales queue','Dispatch','Owner'];
export const windows = [10,30,60,240];

export function normalize(v) {
  if (!channels.includes(v?.channel) || !owners.includes(v?.owner)) return null;
  if (!['number','string'].includes(typeof v.minutes) || !windows.includes(Number(v.minutes))) return null;
  return {channel:v.channel, owner:v.owner, minutes:Number(v.minutes)};
}

export function plan(v) {
  const input = normalize(v);
  if (!input) return [];
  const source = {'Website form':'form submission', 'Shared inbox':'inbox conversation', 'Phone enquiry':'phone enquiry'};
  return [
    'Create one record per ' + source[input.channel] + '. Check for duplicate enquiries before assigning it.',
    'Assign the enquiry to ' + input.owner + '. Aim for a human reply within ' + input.minutes + ' minutes. For after-hours requests, start the clock when the team returns.',
    'If nobody has replied by the deadline, alert the backup owner and flag the enquiry for review.',
    'At the start of the next business day, check for a reply before following up. Track time to first human response and the number of unassigned enquiries.'
  ];
}
