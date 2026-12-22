import { readFileSync } from "node:fs";
import path from "node:path";

import { pageKindOf } from "./page-kinds.js";

// An exam's subjects: the shared categories first, in their listed order, then the exam's own extras.
function examSubjects(exam, categories) {
  const unknown = Object.keys(exam.categories).filter(
    (categoryId) => !categories.some((category) => category.id === categoryId),
  );
  if (unknown.length > 0) {
    throw new Error(`flashcards.json, exam "${exam.id}": unknown categories: ${unknown.join(", ")}`);
  }
  const coreSubjects = categories.map((category) => ({
    id: category.id,
    title: category.title,
    matieres: exam.categories[category.id] ?? [],
    isCore: true,
  }));
  const extraSubjects = (exam.extras ?? []).map((extra) => ({ ...extra, isCore: false }));
  return [...coreSubjects, ...extraSubjects];
}

// The exams and their subjects, shared by the flashcards, the lessons and the exercises, plus the flashcard sources.
export function loadExams(flashcardsDir) {
  const { sources, categories, exams } = JSON.parse(
    readFileSync(path.join(flashcardsDir, "flashcards.json"), "utf8"),
  );
  return {
    sources,
    exams: exams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      subjects: examSubjects(exam, categories),
    })),
  };
}

// By order; with the same order, the lesson comes before its exercise.
function compareSteps(first, second) {
  return (
    first.data.order - second.data.order ||
    pageKindOf(first.data).rank - pageKindOf(second.data).rank
  );
}

// A step's front matter must name known exams, and a subject that each of them has.
function checkStep(step, exams) {
  const { exams: examIds, subject: subjectId } = step.data;
  if (!Array.isArray(examIds) || examIds.length === 0) {
    throw new Error(`${step.inputPath}: "exams" must list at least one exam`);
  }
  for (const examId of examIds) {
    const exam = exams.find(({ id }) => id === examId);
    if (!exam) {
      throw new Error(`${step.inputPath}: unknown exam "${examId}"`);
    }
    if (!exam.subjects.some(({ id }) => id === subjectId)) {
      throw new Error(`${step.inputPath}: exam "${examId}" has no subject "${subjectId}"`);
    }
  }
}

// Each exam with its subjects, each subject with its steps (lessons and exercises).
// An extra subject is left out until it has a step; a core subject is always there.
export function groupStepsByExam(exams, steps) {
  for (const step of steps) {
    checkStep(step, exams);
  }
  const sortedSteps = [...steps].sort(compareSteps);
  return exams.map((exam) => ({
    id: exam.id,
    title: exam.title,
    subjects: exam.subjects
      .map((subject) => ({
        title: subject.title,
        isCore: subject.isCore,
        steps: sortedSteps.filter(
          ({ data }) => data.exams.includes(exam.id) && data.subject === subject.id,
        ),
      }))
      .filter((subject) => subject.isCore || subject.steps.length > 0),
  }));
}

// What surrounds a step's page: its exams, its subject, the subject's steps in all these exams, and the next one.
export function stepNavigation(examsWithSteps, stepUrl) {
  const places = examsWithSteps.flatMap((exam) =>
    exam.subjects
      .filter((subject) => subject.steps.some((step) => step.url === stepUrl))
      .map((subject) => ({ exam, subject })),
  );
  const steps = [...new Set(places.flatMap(({ subject }) => subject.steps))].sort(compareSteps);
  const position = steps.findIndex((step) => step.url === stepUrl);
  return {
    exams: places.map(({ exam }) => exam),
    subjectTitle: places[0].subject.title,
    steps,
    nextStep: steps[position + 1],
  };
}
