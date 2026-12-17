// Kept apart from rules.ts, which carries validation the browser does not need for this.

export function supportsLabel(count: number): string {
  return count === 1 ? "1 apoio" : `${count} apoios`;
}
