export function matchesTitle(title: string, query: string): boolean {
  return title.toLocaleLowerCase("de-DE").includes(query.trim().toLocaleLowerCase("de-DE"));
}

export function titleSuggestions(titles: string[], query: string): string[] {
  if (!query.trim()) return [];
  return [...new Set(titles)].filter((title) => matchesTitle(title, query));
}