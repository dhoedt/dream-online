"""Writes the exam results page's data: one JSON file per session, from the extracted CSV files.

    python data/exam-results/scripts/prepare.py

Reads every data/exam-results/extracted/<session>/resultats_extraits.csv and writes site/exam-results/data/<session>.json.
The cleaning and merging is done here once (results.py), so the page only filters and counts. The student view's figures,
which no filter changes, are computed here too. Standard library only.
"""
import json
import sys
from pathlib import Path

import results

ROOT = Path(__file__).resolve().parents[3]
EXTRACTED_DIR = ROOT / "data" / "exam-results" / "extracted"
OUTPUT_DIR = ROOT / "site" / "exam-results" / "data"
# Grades are means of a few parts at most: four decimals keep every comparison with the pass mark exact
GRADE_DECIMALS = 4


def compact_grade(note):
    if note is None:
        return None
    rounded = round(note, GRADE_DECIMALS)
    return int(rounded) if rounded == int(rounded) else rounded


class Index:
    """Values listed once in the file and referenced by their position, which keeps the file small."""

    def __init__(self):
        self.values = []
        self.positions = {}

    def __call__(self, value):
        if value not in self.positions:
            self.positions[value] = len(self.values)
            self.values.append(value)
        return self.positions[value]


def group_candidates(exams):
    candidates = {}
    for row in exams:
        candidate = candidates.setdefault(row["matricule"], {
            "matricule": row["matricule"], "section": row["section"], "decision": row["decision"], "rows": []})
        candidate["rows"].append(row)
    for candidate in candidates.values():
        candidate["absent_or_zero"] = any(row["absent_or_zero"] for row in candidate["rows"])
    return list(candidates.values())


def section_figures(candidates, rules, is_general):
    """The student view's figures for each section, at the jury's pass mark: diploma rates and, per subject,
    the exams taken this session (not absent or zero), how many reached the pass mark, and their mean."""
    sections = {}
    for candidate in candidates:
        section = sections.setdefault(candidate["section"], {
            "candidates": 0, "passed": 0, "absentOrZero": 0, "satEveryExam": 0, "satEveryExamPassed": 0, "subjects": {}})
        passed = candidate["decision"] == results.PASSED
        section["candidates"] += 1
        section["passed"] += passed
        if candidate["absent_or_zero"]:
            section["absentOrZero"] += 1
        else:
            section["satEveryExam"] += 1
            section["satEveryExamPassed"] += passed
        for row in candidate["rows"]:
            subject = section["subjects"].setdefault(row["subject"], {
                "subject": row["subject"], "label": results.merged_exam_label(rules, candidate["section"], row["subject"]),
                "general": is_general(row["subject"]), "parts": [], "taken": 0, "passes": 0, "total": 0})
            for part in row["parts"] or []:
                if part["subject"] not in subject["parts"]:
                    subject["parts"].append(part["subject"])
            if not row["sat"] or row["absent_or_zero"] or row["note"] is None:
                continue
            subject["taken"] += 1
            subject["passes"] += row["note"] >= results.PASS_MARK
            subject["total"] += row["note"]
    for section in sections.values():
        subjects = []
        for subject in section["subjects"].values():
            total = subject.pop("total")
            subject["mean"] = compact_grade(total / subject["taken"]) if subject["taken"] else None
            subjects.append(subject)
        # Highest pass rate first, subjects nobody took this session last
        subjects.sort(key=lambda subject: -(subject["passes"] / subject["taken"]) if subject["taken"] else 1)
        section["subjects"] = subjects
    return sections


def session_file(csv_path, rules):
    session = results.load_session(csv_path, rules)
    is_general = results.general_course_test(rules)
    candidates = group_candidates(session["exams"])
    sections, subjects, types, decisions = Index(), Index(), Index(), Index()
    # One candidate: [matricule, section, decision, rows]; one row: [subject, type, grade, cycle, absent or zero, parts];
    # one part of a merged exam: [subject, grade]. Lists, not objects, keep the file small.
    encoded = []
    for candidate in candidates:
        rows = []
        for row in candidate["rows"]:
            parts = [[subjects(part["subject"]), compact_grade(part["note"])] for part in row["parts"]] if row["parts"] else None
            encoded_row = [subjects(row["subject"]), types(row["type"]), compact_grade(row["note"]), row["cycle_dispense"],
                           int(row["absent_or_zero"])]
            if parts:
                encoded_row.append(parts)
            rows.append(encoded_row)
        encoded.append([candidate["matricule"], sections(candidate["section"]), decisions(candidate["decision"]), rows])
    return {
        "session": session["session"],
        "sections": sections.values,
        "subjects": subjects.values,
        "types": types.values,
        "decisions": decisions.values,
        "generalSubjects": [index for index, subject in enumerate(subjects.values) if is_general(subject)],
        "headingCorrections": [{"printed": correction["printed"], "section": correction["section"]}
                               for correction in rules["headingCorrections"]["corrections"] if correction["session"] == session["session"]],
        "sectionFigures": section_figures(candidates, rules, is_general),
        "candidates": encoded,
    }


def main():
    rules = results.load_rules()
    csv_paths = sorted(EXTRACTED_DIR.glob("*/resultats_extraits.csv"))
    if not csv_paths:
        sys.exit(f"No extracted results in {EXTRACTED_DIR}")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for csv_path in csv_paths:
        data = session_file(csv_path, rules)
        output_path = OUTPUT_DIR / f"{csv_path.parent.name}.json"
        output_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{output_path.relative_to(ROOT).as_posix()}: {len(data['candidates'])} candidates, "
              f"{output_path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
