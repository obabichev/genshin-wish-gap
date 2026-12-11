import type { Dict } from './en';

/**
 * Translates a squad name the app generated ("My squad", "Squad 3", "... (copy)") into another
 * language, so switching the language does not leave stale default names. Names the player typed
 * are returned unchanged.
 */
export function translateDefaultName(name: string, from: Dict, to: Dict): string {
  let base = name;
  let copies = 0;
  while (base.endsWith(from.squads.copySuffix) && base.length > from.squads.copySuffix.length) {
    base = base.slice(0, -from.squads.copySuffix.length);
    copies++;
  }
  const n = Number(base.match(/\d+/)?.[0]);
  const translated =
    base === from.squads.defaultName
      ? to.squads.defaultName
      : base === from.squads.fromLink
        ? to.squads.fromLink
        : Number.isInteger(n) && base === from.squads.numbered(n)
          ? to.squads.numbered(n)
          : null;
  return translated === null ? name : translated + to.squads.copySuffix.repeat(copies);
}
