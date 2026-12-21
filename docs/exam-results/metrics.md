# Exam results page: metrics

Every metric of the exam results explorer, existing or that could be added, the view it goes to and how it shows there. It is a plan, not the spec.

Views: the personal view is about one student, found by their matricule (the student view of the page); the global view is about all candidates (the detailed view). A metric goes to the personal view, the global view, both or neither.

"Absent" below follows the absence rule of `architecture.md` (Absences): a « Ne présente pas », or a 0 on an exam sat this session.

## Exist today

| #   | Metric                                                             | View      | Shown as                                                       |
| --- | ------------------------------------------------------------------ | --------- | -------------------------------------------------------------- |
| 1   | Diploma rate, full attendance                                      | Both      | Big number; tile; line chart in Évolution                      |
| 2   | Diploma rate, all candidates                                       | Both      | Big number; line chart in Évolution; columns per session       |
| 3   | Candidates absent from at least one exam                           | Both      | Part of one stacked bar (see Notes); a line under the figures  |
| 4   | Candidates (the count)                                             | Both      | One stacked bar (see Notes)                                    |
| 5   | Personal verdict                                                   | Personal  | Text badge                                                     |
| 6   | Personal subjects passed                                           | Personal  | Fraction, « 4 / 6 »                                            |
| 7   | Personal grade per subject                                         | Personal  | Dot on the subject bars; table, one row per subject (see Notes) |
| 8   | Subject pass rate                                                  | Both      | Horizontal bars, one per subject; column of the personal table |
| 9   | Mean grade                                                         | Both      | Column of the subject table; mark on the subject bars; column of the personal table |
| 10  | Median grade                                                       | Global    | Column of the subject table                                    |
| 12  | Decisions split                                                    | Global    | 100 % stacked bar                                              |
| 13  | Grade distribution                                                 | Global    | Histogram                                                      |
| 19  | Personal subjects still to pass, by name                           | Personal  | List                                                           |
| 20  | Candidates, full attendance (the count)                            | Global    | Part of one stacked bar (see Notes)                            |
| 21  | Absent per exam                                                    | Global    | Horizontal bars, one per exam (see Notes)                      |
| 22  | Option exam figures: registered, missed, took, passed              | Global    | Horizontal bars (see Notes)                                    |
| 23  | Option exam against the diploma: passed or failed, with or without the diploma | Global    | 2 × 2 table                                      |
| 24  | Near misses: grades from 8 to just under 10                        | Global    | Count column of the subject table                              |
| 26  | Subjects that block the diploma                                    | Global    | Horizontal bars, sorted (see Notes)                            |
| 28  | « Option réussie » this session                                    | Global    | Two stacked bars (see Notes)                                   |

## Not shown

| #   | Metric                                              | Status                                                                                   |
| --- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 11  | « Option acquise »                                  | Removed: the Évolution measure « Option réussie », its column and tooltip line           |
| 14  | Per-candidate figures                               | Removed: the Candidats panel (the list, its figures and grades) and the matricule search of the detailed view |
| 15  | Comparison with other students                      | Removed: « comme 12 des 40 élèves présents » in the personal verdict                     |
| 16  | Grades counted                                      | Removed: the « Notes comptées » tile, the « Comparer par » measure and the summary line count. The « Notes » column of the tables stays, as the size of each group |
| 17  | Share of grades that are 0                          | Removed: the « Comparer par » measure and the « Notes de 0 » column. A 0 is now an absence (3, 21) |
| 18  | Rows by registration type                           | Removed: the Types d'inscription panel. The « Types d'inscription » filter stays         |
| 25  | « Option acquise », with and without the diploma    | Never added                                                                              |
| 27  | Official figures from the ministry's cover page     | Never added. They are quoted in `stats.py` and `architecture.md` (Absences)              |

Also removed: « Candidates with a grade of 0 » and « Candidates marked « Ne présente pas » », their tiles and their filters. Metric 3 counts every candidate that either of them counted, and the « Présence » filter (`attendance`) replaces their filters and the « Exclure les notes de 0 » switch.

## Could be added

| #   | Metric                                                             | View      | Shown as                              |
| --- | ------------------------------------------------------------------ | --------- | ------------------------------------- |
| 29  | A school's students on the graphs                                  | Global    | To decide (see Notes)                 |

## Notes

- **3, 4, 20.** In the global view, one bar: the candidates (4), split into full attendance (20) and absent from at least one exam (3). In the personal view, 3 is a line under the section's figures, which says that every 0 counts as an absence.
- **7.** Once a result is shown, the subject bars keep only the student's subjects and add a dot at the student's grade, green if passed, red if failed, next to the section's mean (9) and the pass mark. A subject with an absence, a 0 or an exemption gets no dot. Under the bars, the table: « absent » for a « Ne présente pas », « absent* » for a 0, a note under the table for the asterisk, « dispense » for an exemption, the grade otherwise. Next to it, the section's pass rate (8) and mean (9) for that subject.
- **21.** Per exam of the session, the share of the candidates registered for it (sat or « Ne présente pas ») who are absent, with the count. Exams with fewer registered candidates than the minimum group size are left out.
- **22, 23, 28.** In one panel, Option. An option exam is a trade course, not a general one, at this session; a merged exam counts as one. Passed means 10/20 or more; a missed option exam counts as failed. 22 and 23 count the candidates registered for at least one option exam this session.
- **26.** For the adjourned candidates: how many have not passed each subject (absent, or under 10/20). An exemption counts as passed.
- **28.** Two bars, each split into passed all and failed at least one, and each a share of its own group: the candidates who sat every trade exam this session, and the candidates exempted from some trade exams, for the ones they sat. Candidates exempted from every trade exam are left out.
  - A missed trade exam (« Ne présente pas » or a 0) counts as failed, shown as a sub-part « dont épreuve manquée ».
  - Each bar's label gives its group size, for example « Toutes les épreuves présentées (n = 14) ».
  - Each part shows its count and its share, « 11 (79 %) »; counts only for a group under 10 candidates.
  - Both bars have the same full width, whatever the group size.
  - A line under the bars gives the number of candidates left out, exempted from every trade exam.
  - An empty group has no bar; one line says so.
- **29.** A school provides a list of matricule and name pairs; the page shows those students, by name, on the graphs. The list is read in the browser, locally, always: never uploaded, never stored on a server, never put in the URL. To decide: which graphs, and how a student is shown on each.
