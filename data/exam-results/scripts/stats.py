import sys
from pathlib import Path
import pandas as pd
import results

results_path = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
# Cleaning and merging shared with the page's data (prepare.py), following data/exam-results/rules.json
session_data = results.load_session(results_path)
SAT_TYPES = list(results.SAT_TYPES)
NOT_PRESENT = results.NOT_PRESENT
PASS_MARK = results.PASS_MARK
MIN_GROUP = 5   # same default as the page's « Taille min. d'un groupe »: smaller groups are flagged
is_general_course = results.general_course_test(session_data["rules"])
merged_exams = session_data["rules"]["mergedExams"]["exams"]
section_aliases = session_data["rules"]["sectionAliases"]["names"]

raw = pd.read_csv(results_path, dtype={"matricule": str})   # rows as printed, for the type counts and the exempted grades
raw["note"] = pd.to_numeric(raw["note"])
session = session_data["session"]
# Figures printed on the cover page of each official notification (notifications/), quoted for comparison only:
# (absent from at least one exam, sat every exam, passed among those). The notifications before 2025-2026/2 give none.
OFFICIAL_FIGURES = {"2025-2026/2": (567, 472, 277), "2026-2027/1": (464, 331, 118)}
official = OFFICIAL_FIGURES.get(session)

FLAG_TYPES = {"sat": bool, "zero": bool, "absent_or_zero": bool, "note": float}
# A row is absent or zero when it is « Ne présente pas » or a 0 on an exam sat this session (most absences are recorded as 0)
d = pd.DataFrame(session_data["rows"]).drop(columns="parts").astype(FLAG_TYPES)   # before merging

# A subject passed this session (>= 10) should be exactly a subject exempted from this session on
sat_rows = d[d.sat]
exemption_mismatches = sat_rows[(sat_rows.note >= PASS_MARK) != (sat_rows.cycle_dispense == session)]

exams = pd.DataFrame(session_data["exams"]).drop(columns="parts").astype(FLAG_TYPES)   # merged exams count as one
ins = exams[exams.sat].copy()   # exams sat this session

# A trade course with the same name in several sections is a different exam in each: grouped per section
sections_per_subject = ins.groupby("subject").section.nunique()
ins["subject_group"] = [subject if is_general_course(subject) or sections_per_subject[subject] < 2 else f"{subject} ({section})"
                        for subject, section in zip(ins.subject, ins.section)]

def percent(part, whole):
    return round(100 * part / whole, 1) if whole else None

def grade_figures(group):
    """Headline figures over the exams taken (not absent or zero); the « avec0 » figures keep the zeros, as a check."""
    taken = group.note[~group.absent_or_zero & group.note.notna()]
    with_zeros = group.note[group.note.notna()]
    return {
        "n_inscrits": len(group), "n_manques": int(group.absent_or_zero.sum()), "n_presentes": len(taken),
        "reussis_>=10": int((taken >= PASS_MARK).sum()), "taux_reussite_%": percent((taken >= PASS_MARK).sum(), len(taken)),
        "moyenne": round(taken.mean(), 2) if len(taken) else None, "mediane": round(taken.median(), 2) if len(taken) else None,
        "ecart_type": round(taken.std(), 2) if len(taken) > 1 else None,
        "min": round(taken.min(), 2) if len(taken) else None, "max": round(taken.max(), 2) if len(taken) else None,
        "Q1": round(taken.quantile(.25), 2) if len(taken) else None, "Q3": round(taken.quantile(.75), 2) if len(taken) else None,
        "taux_reussite_avec0_%": percent((with_zeros >= PASS_MARK).sum(), len(with_zeros)),
        "moyenne_avec0": round(with_zeros.mean(), 2) if len(with_zeros) else None,
        "petit_groupe": len(taken) < MIN_GROUP,
    }

def figures_by(rows, keys):
    table = pd.DataFrame([{**dict(zip(keys, key if isinstance(key, tuple) else (key,))), **grade_figures(group)}
                          for key, group in rows.groupby(keys)])
    return table.set_index(keys)

# candidates
c = exams.groupby("matricule").agg(section=("section", "first"), decision=("decision", "first"),
    n_matieres=("subject", "size"),
    n_inscrit=("sat", "sum"),
    n_dispense=("type", lambda t: t.str.startswith("Dispensé").sum()),
    n_ne_presente_pas=("type", lambda t: (t == NOT_PRESENT).sum()),
    n_zero=("zero", "sum"))
c["absent_ou_zero"] = (c.n_zero + c.n_ne_presente_pas) > 0
c["moyenne_session"] = ins.groupby("matricule").note.mean().round(2).reindex(c.index)
c.to_csv(out / "candidats.csv", lineterminator="\n")

sec = c.groupby("section").agg(candidats=("decision", "size"),
    reussite=("decision", lambda x: (x == "Réussite").sum()),
    ajournement=("decision", lambda x: (x == "Ajournement").sum()),
    absent_ou_zero=("absent_ou_zero", "sum"))
sec["taux_reussite_%"] = (100 * sec.reussite / sec.candidats).round(1)
pres = c[~c.absent_ou_zero].groupby("section").decision.agg(lambda x: (x == "Réussite").sum()).reindex(sec.index, fill_value=0)
sec["presents_tout"] = sec.candidats - sec.absent_ou_zero
sec["taux_reussite_presents_%"] = (100 * pres / sec.presents_tout.where(sec.presents_tout > 0)).round(1)
sec = sec.sort_values("candidats", ascending=False)
tot = sec.sum(numeric_only=True)
tot["taux_reussite_%"] = round(100 * tot.reussite / tot.candidats, 1)
tot["taux_reussite_presents_%"] = round(100 * pres.sum() / tot.presents_tout, 1)
passed_with_absence = int(((c.decision == "Réussite") & c.absent_ou_zero).sum())
sec.loc["TOTAL"] = tot
count_columns = ["candidats", "reussite", "ajournement", "absent_ou_zero", "presents_tout"]
sec[count_columns] = sec[count_columns].astype(int)
sec["petit_groupe"] = (sec.candidats < MIN_GROUP) & (sec.index != "TOTAL")
small_sections = int(sec.petit_groupe.sum())
sec.to_csv(out / "stats_par_section.csv", lineterminator="\n")

subj = figures_by(ins, ["subject_group"]).rename_axis("matiere").sort_values("n_inscrits", ascending=False)
subj.to_csv(out / "stats_par_matiere.csv", lineterminator="\n")
ss = figures_by(ins, ["section", "subject"])
ss.to_csv(out / "stats_par_section_et_matiere.csv", lineterminator="\n")
glob = pd.Series(grade_figures(ins)).drop("petit_groupe"); glob.to_csv(out / "stats_globales_notes.csv", lineterminator="\n")

# types & dispensed grades (rows as printed, before merging)
types = raw.type.value_counts()
disp = raw[raw.type == "Dispensé"].note.describe()

def md(df, idx=True): return df.to_markdown(index=idx)
big = subj[subj.n_presentes >= 20]
if official:
    official_absent, official_sat_all, official_passed = official
    present_row = (f"| Réussite parmi présents à tout : calcul {int(pres.sum())}/{int(tot.presents_tout)} ; officiel {official_passed}/{official_sat_all} "
                   f"| {int(pres.sum())} | {tot['taux_reussite_presents_%']:.1f} (officiel {100*official_passed/official_sat_all:.1f}) |")
    absence_note = f"L'absence est estimée ici à {c.absent_ou_zero.sum()} candidats contre {official_absent} dans le document officiel : quelques vrais zéros sont comptés comme absences."
else:
    present_row = (f"| Réussite parmi présents à tout : calcul {int(pres.sum())}/{int(tot.presents_tout)} (pas de chiffre officiel) "
                   f"| {int(pres.sum())} | {tot['taux_reussite_presents_%']:.1f} |")
    absence_note = f"L'absence est estimée ici à {c.absent_ou_zero.sum()} candidats ; le document officiel ne donne pas de chiffre pour cette session. Quelques vrais zéros peuvent être comptés comme absences."
if exemption_mismatches.empty:
    pass_note = f"confirmé : correspond exactement à la dispense « {session} »"
else:
    mismatch_lines = "\n".join(f"  - {row.matricule}, {row.subject} : {row.type} {row.note:g}, dispense « {row.cycle_dispense} »"
                               for row in exemption_mismatches.itertuples())
    pass_note = f"attention : ne correspond pas à la dispense « {session} » pour {len(exemption_mismatches)} ligne(s) :\n{mismatch_lines}"
renamed = sorted({(old, new) for old, new in section_aliases.items() if old in set(raw.section)})
merged_note = " ; ".join(f"{merge['section']} : {merge['exam']}" for merge in merged_exams)
rename_note = ("- Sections renommées, comptées sous leur nom le plus récent : " + " ; ".join(f"« {old} » → « {new} »" for old, new in renamed) + ".\n"
               if renamed else "")

rep = f"""# CESS P {session} – Statistiques des résultats

Source : notification des résultats. Extraction : `{results_path.as_posix()}` ({len(raw)} lignes candidat×matière, {len(exams)} après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | {len(c)} | 100 |
| Réussite | {(c.decision=='Réussite').sum()} | {100*(c.decision=='Réussite').mean():.1f} |
| Ajournement | {(c.decision=='Ajournement').sum()} | {100*(c.decision=='Ajournement').mean():.1f} |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | {c.absent_ou_zero.sum()} | {100*c.absent_ou_zero.mean():.1f} |
{present_row}

Candidats absents ou avec un 0 ayant réussi : {passed_with_absence}.

## Types d'inscription (lignes de la notification)
{md(types.to_frame('lignes'))}

## Notes globales (épreuves présentées cette session, /20)
{md(glob.to_frame('valeur'))}

Notes des matières dispensées (acquises antérieurement) : moyenne {disp['mean']:.2f}, σ {disp['std']:.2f}, min {disp['min']}, max {disp['max']}, n={int(disp['count'])}.

## Par section (examen, ≥{MIN_GROUP} candidats ; {small_sections} sections plus petites dans `stats_par_section.csv`)
{md(sec[~sec.petit_groupe].drop(columns="petit_groupe"))}

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
{md(big[['n_inscrits','n_manques','n_presentes','taux_reussite_%','moyenne','mediane','ecart_type','min','max','Q1','Q3','taux_reussite_avec0_%','moyenne_avec0']])}

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties ({merged_note}).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de {MIN_GROUP} candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
{rename_note}- Réussite d'une matière = note ≥ {PASS_MARK}/20 ({pass_note}).
- {absence_note}
"""
open(out / "rapport_statistiques.md", "w", encoding="utf-8", newline="\n").write(rep)
sys.stdout.reconfigure(encoding="utf-8")   # the report has characters (≥, ×) that a cp1252 console or pipe cannot encode
print(rep)
