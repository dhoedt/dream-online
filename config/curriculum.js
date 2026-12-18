import { readFileSync } from "node:fs";
import path from "node:path";

// The exams and the core categories every exam shares, in display order.
export function readCurriculum(dataDir) {
  return JSON.parse(readFileSync(path.join(dataDir, "curriculum.json"), "utf8"));
}

function checkPageGroup(page, curriculum) {
  const { exam, category } = page.data;
  const location = page.inputPath;
  if (!curriculum.exams.some((knownExam) => knownExam.id === exam)) {
    throw new Error(`${location}: exam "${exam}" is not in curriculum.json`);
  }
  if (!curriculum.categories.some((knownCategory) => knownCategory.id === category)) {
    throw new Error(`${location}: category "${category}" is not in curriculum.json`);
  }
}

// Pages grouped by exam, then by category, each in curriculum order. Groups with no page are left out.
export function groupPagesByCurriculum(pages, curriculum) {
  for (const page of pages) {
    checkPageGroup(page, curriculum);
  }
  return curriculum.exams
    .map((exam) => ({
      id: exam.id,
      title: exam.title,
      categories: curriculum.categories
        .map((category) => ({
          id: category.id,
          title: category.title,
          pages: pages.filter(
            (page) => page.data.exam === exam.id && page.data.category === category.id,
          ),
        }))
        .filter((category) => category.pages.length > 0),
    }))
    .filter((exam) => exam.categories.length > 0);
}
