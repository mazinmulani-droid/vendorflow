// Scores how similar two names are, from 0 (nothing alike) to 1 (the same).
// Used to compare a vendor's legal name with the bank account holder's name.

// Words that describe the legal form, not the identity, of a business.
const LEGAL_WORDS = new Set(["PRIVATE", "PVT", "LIMITED", "LTD", "LLP", "THE"]);

export function normaliseName(name) {
  const words = String(name ?? "")
    .toUpperCase()
    .replace(/\bM\s*\/\s*S\b\.?/g, " ") // "M/s" prefix
    .replace(/\(\s*P\s*\)/g, " ") // "(P)" meaning private
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9]+/g, " ")
    .split(" ")
    .filter((word) => word && !LEGAL_WORDS.has(word));

  return words.join(" ").replace(/ AND (CO|COMPANY)$/, "");
}

// Share of distinct words the two names have in common (ignores word order).
export function wordOverlap(a, b) {
  const first = new Set(a.split(" "));
  const second = new Set(b.split(" "));
  const shared = [...first].filter((word) => second.has(word)).length;
  return shared / new Set([...first, ...second]).size;
}

// Number of single-character edits needed to turn one string into the other.
export function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    previous = current;
  }
  return previous[b.length];
}

// The higher of the word score and the spelling score, so that both reordered
// words and small spelling differences are treated as similar.
export function nameSimilarity(nameA, nameB) {
  const a = normaliseName(nameA);
  const b = normaliseName(nameB);
  if (!a || !b) return 0;

  const spelling = 1 - editDistance(a, b) / Math.max(a.length, b.length);
  return Math.max(wordOverlap(a, b), spelling);
}
