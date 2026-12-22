// The kinds of step, by page tag: the name, the icon, and the rank between steps with the same order.
const PAGE_KINDS = {
  lesson: { label: "Leçon", icon: "book", rank: 0 },
  exercise: { label: "Exercice", icon: "edit", rank: 1 },
};

export const STEP_TAGS = Object.keys(PAGE_KINDS);

// Null for a page that is not a step. Front matter may give `tags` as one string or as a list.
export function pageKindOf(data) {
  const tags = Array.isArray(data.tags) ? data.tags : [data.tags];
  const kindName = tags.find((tag) => STEP_TAGS.includes(tag));
  return kindName ? PAGE_KINDS[kindName] : null;
}
