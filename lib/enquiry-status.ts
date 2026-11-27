export const enquiryStatuses = {
  new: 'New',
  in_progress: 'In progress',
  closed: 'Closed',
} as const;

export function isEnquiryStatus(value: unknown): value is keyof typeof enquiryStatuses {
  return typeof value === 'string' && Object.hasOwn(enquiryStatuses, value);
}
