/** Initial selection for a new activity; existing selections are never changed. */
export function initialActivityPartners(orgId: string | null | undefined): string[] {
  return orgId ? [orgId] : [];
}