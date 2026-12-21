"""Reads and cleans one session's extracted results, following data/exam-results/rules.json.

Shared by prepare.py, which writes the page's data, and stats.py, which writes the statistics: both see the same
exams, with the same names and the same absence rule. Standard library only.
"""
import csv
import json
import re
from pathlib import Path

RULES_PATH = Path(__file__).resolve().parents[1] / "rules.json"
SAT_TYPES = ("Inscrit", "Inscrit oral", "Inscrit écrit")
NOT_PRESENT = "Ne présente pas"
PASSED = "Réussite"
PASS_MARK = 10


def load_rules():
    return json.loads(RULES_PATH.read_text(encoding="utf-8"))


def read_rows(csv_path):
    """The rows as printed in the notification, one per candidate and subject, with the grade as a number."""
    with open(csv_path, encoding="utf-8", newline="") as file:
        rows = list(csv.DictReader(file))
    for row in rows:
        row["note"] = float(row["note"]) if row["note"] != "" else None
    return rows


def clean_rows(rows, rules):
    """Copies of the rows with one name per subject and section, and the absence rule applied to each row.

    sat: an exam sat this session. absent_or_zero: « Ne présente pas », or a 0 on an exam sat this session; most absences
    are recorded as a 0, so a real 0 counts too. An exemption never counts. « Ne présente pas » has no grade: the CSV
    stores 0, here it is None.
    """
    subject_aliases = rules["subjectAliases"]["names"]
    section_aliases = rules["sectionAliases"]["names"]
    cleaned = []
    for row in rows:
        not_present = row["type"] == NOT_PRESENT
        sat = row["type"] in SAT_TYPES
        note = None if not_present else row["note"]
        zero = sat and note == 0
        cleaned.append({**row,
                        "subject": subject_aliases.get(row["subject"], row["subject"]),
                        "section": section_aliases.get(row["section"], row["section"]),
                        "note": note, "sat": sat, "zero": zero, "absent_or_zero": zero or not_present, "parts": None})
    return cleaned


def merge_exams(rows, rules):
    """Replaces the parts of each merged exam with one exam row, per candidate, at the place of its first part.

    The exam takes the type and cycle of a part sat this session when there is one, the mean of the parts' grades, and
    is sat, zero or absent_or_zero when any part is. Its parts stay in "parts". A candidate with a single part of a
    merged exam keeps that part as it is.
    """
    by_candidate = {}
    for row in rows:
        by_candidate.setdefault(row["matricule"], []).append(row)
    merged_rows = []
    for candidate_rows in by_candidate.values():
        section = candidate_rows[0]["section"]
        for merge in rules["mergedExams"]["exams"]:
            if merge["section"] != section:
                continue
            parts = [row for row in candidate_rows if row["subject"] in merge["subjects"]]
            if len(parts) < 2:
                continue
            grades = [part["note"] for part in parts if part["note"] is not None]
            first_sat = next((part for part in parts if part["sat"]), parts[0])
            exam = {**first_sat,
                    "subject": merge["exam"],
                    "note": sum(grades) / len(grades) if grades else None,
                    "sat": any(part["sat"] for part in parts),
                    "zero": any(part["zero"] for part in parts),
                    "absent_or_zero": any(part["absent_or_zero"] for part in parts),
                    "parts": parts}
            part_ids = {id(part) for part in parts}
            position = next(index for index, row in enumerate(candidate_rows) if row is parts[0])
            candidate_rows = [row for row in candidate_rows if id(row) not in part_ids]
            candidate_rows.insert(position, exam)
        merged_rows.extend(candidate_rows)
    return merged_rows


def general_course_test(rules):
    """A function telling whether a subject is a general course (not tied to a trade)."""
    patterns = [re.compile(source) for source in rules["generalCourses"]["patterns"]]
    return lambda subject: any(pattern.search(subject) for pattern in patterns)


def merged_exam_label(rules, section, subject):
    """The short name of a merged exam in the student view, else the subject name."""
    return next((merge["label"] for merge in rules["mergedExams"]["exams"]
                 if merge["section"] == section and merge["exam"] == subject), subject)


def is_acquired(row, pass_mark=PASS_MARK):
    """Passed this session or exempted (an exemption « Dispensé HJ » has no grade)."""
    return row["type"].startswith("Dispensé") or (not row["absent_or_zero"] and row["note"] is not None and row["note"] >= pass_mark)


def load_session(csv_path, rules=None):
    """One session: its label, the rows as printed (cleaned) and the exams (merged)."""
    rules = rules or load_rules()
    rows = clean_rows(read_rows(csv_path), rules)
    return {"session": rows[0]["session"], "rows": rows, "exams": merge_exams(rows, rules), "rules": rules}
