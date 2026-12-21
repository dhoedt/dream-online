import re, sys, csv, json
from pathlib import Path
# Input: text produced by `pdftotext -raw -enc UTF-8`. In that mode each subject row is printed as
# "<type> [<grade>] <exemption cycle>" on one line, followed by the subject name on the next line.
# (`-layout` mode is not used: it scrambles the columns of the 2025-2026 notifications.)
raw = [line.strip() for line in open(sys.argv[1], encoding="utf-8").read().splitlines()]
TYPES = r"(Inscrit oral|Inscrit écrit|Inscrit|Dispensé HJ|Dispensé|Ne présente pas)"
# The exemption cycle runs to the end of the line: partial exemptions such as "23-24/2 -DE-32,5/60" can hold a space
record_re = re.compile(r"^" + TYPES + r"(?: (\d+(?:,\d+)?))?(?: (.+))?$")
session_re = re.compile(r"^(\d{4}) - (\d{4}) / (\d)$")
page_header_re = re.compile(r"^(CESS P|Type d'inscription Note Cycle dispense|Résultats \d+ sur \d+)$")
# Section headings misprinted in a notification, corrected here so that a new run keeps the correction.
# Listed in data/exam-results/rules.json; prepare.py copies them into the page's data, so the page shows the printed heading.
# Keyed by session and heading as printed; each one is checked against the official sources first.
CONFIG_PATH = Path(__file__).resolve().parents[1] / "rules.json"
HEADING_CORRECTIONS = {(correction["session"], correction["printed"]): correction["section"]
    for correction in json.loads(CONFIG_PATH.read_text(encoding="utf-8"))["headingCorrections"]["corrections"]}
session = None; section = None; cand = None; pending = None
rows = []; cands = []; unparsed = []
record_lines = 0   # subject rows read, to check that each one got its subject name
for i, line in enumerate(raw):
    next_line = raw[i + 1] if i + 1 < len(raw) else ""
    if next_line == "CESS P":   # the section name is printed just above "CESS P" on every page
        section = line; continue
    m = session_re.match(line)
    if m:
        session = f"{m.group(1)}-{m.group(2)}/{m.group(3)}"; continue
    if not line or page_header_re.match(line) or section is None:   # blank line, page header or cover page
        continue
    if re.fullmatch(r"\d{13}", line) and next_line == "Matricule :":
        if pending:   # the previous subject row had no subject name
            unparsed.append(" ".join(part or "" for part in pending)); pending = None
        cand = {"matricule": line, "section": HEADING_CORRECTIONS.get((session, section), section), "decision": None}
        cands.append(cand); continue
    if line == "Matricule :":
        continue
    m = re.match(r"Décision : (\S+)$", line)
    if m and cand:
        cand["decision"] = m.group(1); continue
    if pending:   # the line after a subject row holds the subject name
        typ, note, cyc = pending; pending = None
        if record_re.match(line):   # a subject row where a subject name was expected: the name is missing
            unparsed.append(" ".join(part or "" for part in (typ, note, cyc)))
            pending = record_re.match(line).groups(); record_lines += 1; continue
        rows.append({"session": session, "section": cand["section"], "matricule": cand["matricule"], "subject": line,
                     "type": typ, "note": note.replace(",", ".") if note else "", "cycle_dispense": cyc or ""})
        continue
    m = record_re.match(line)
    if m and cand:
        pending = m.groups(); record_lines += 1; continue
    unparsed.append(line)
if pending:   # the last subject row had no subject name
    unparsed.append(" ".join(part or "" for part in pending))
dec = {c["matricule"]: c["decision"] for c in cands}
for r in rows: r["decision"] = dec[r["matricule"]]
with open(sys.argv[2], "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["session", "section", "matricule", "decision", "subject", "type", "note", "cycle_dispense"])
    w.writeheader(); w.writerows(rows)
print("session", session, ":", len(cands), "candidates", len(rows), "rows", "unparsed:", unparsed[:20], len(unparsed))
# Candidates without a decision or without any subject row would silently skew the statistics
matricules_with_rows = {row["matricule"] for row in rows}
missing_decision = [candidate["matricule"] for candidate in cands if not candidate["decision"]]
missing_rows = [candidate["matricule"] for candidate in cands if candidate["matricule"] not in matricules_with_rows]
unused_corrections = [key for key in HEADING_CORRECTIONS if key[0] == session and not any(
    candidate["section"] == HEADING_CORRECTIONS[key] for candidate in cands)]
if missing_decision or missing_rows or unparsed or not cands or record_lines != len(rows) or unused_corrections:
    print("ERROR: no decision:", missing_decision, "| no subject rows:", missing_rows,
          "| unparsed lines:", len(unparsed), "| subject rows read:", record_lines, "written:", len(rows),
          "| candidates:", len(cands), "| heading corrections not applied:", unused_corrections,
          "(was the text made with `pdftotext -raw -enc UTF-8`?)", file=sys.stderr)
    sys.exit(1)
