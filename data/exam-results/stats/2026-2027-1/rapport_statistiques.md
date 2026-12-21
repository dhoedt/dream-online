# CESS P 2026-2027/1 – Statistiques des résultats

Source : notification des résultats. Extraction : `data/exam-results/extracted/2026-2027-1/resultats_extraits.csv` (5964 lignes candidat×matière, 4396 après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | 795 | 100 |
| Réussite | 118 | 14.8 |
| Ajournement | 677 | 85.2 |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | 470 | 59.1 |
| Réussite parmi présents à tout : calcul 118/325 ; officiel 118/331 | 118 | 36.3 (officiel 35.6) |

Candidats absents ou avec un 0 ayant réussi : 0.

## Types d'inscription (lignes de la notification)
| type            |   lignes |
|:----------------|---------:|
| Inscrit         |     3986 |
| Dispensé        |     1221 |
| Ne présente pas |      474 |
| Dispensé HJ     |      235 |
| Inscrit écrit   |       34 |
| Inscrit oral    |       14 |

## Notes globales (épreuves présentées cette session, /20)
|                       |   valeur |
|:----------------------|---------:|
| n_inscrits            |  2971    |
| n_manques             |  1211    |
| n_presentes           |  1760    |
| reussis_>=10          |   770    |
| taux_reussite_%       |    43.8  |
| moyenne               |     8.79 |
| mediane               |     9    |
| ecart_type            |     3.98 |
| min                   |     1    |
| max                   |    20    |
| Q1                    |     6    |
| Q3                    |    12    |
| taux_reussite_avec0_% |    25.9  |
| moyenne_avec0         |     5.21 |

Notes des matières dispensées (acquises antérieurement) : moyenne 12.14, σ 1.95, min 10.0, max 19.0, n=1221.

## Par section (examen, ≥5 candidats ; 20 sections plus petites dans `stats_par_section.csv`)
| section                             |   candidats |   reussite |   ajournement |   absent_ou_zero |   taux_reussite_% |   presents_tout |   taux_reussite_presents_% |
|:------------------------------------|------------:|-----------:|--------------:|-----------------:|------------------:|----------------:|---------------------------:|
| Assistant en maintenance PC-réseaux |         442 |         62 |           380 |              242 |              14   |             200 |                       31   |
| Peintre décorateur                  |         131 |         12 |           119 |               84 |               9.2 |              47 |                       25.5 |
| Cuisinier de collectivité           |          85 |         11 |            74 |               63 |              12.9 |              22 |                       50   |
| Auxiliaire administratif d'accueil  |          36 |         16 |            20 |               14 |              44.4 |              22 |                       72.7 |
| Restaurateur                        |          20 |          1 |            19 |               17 |               5   |               3 |                       33.3 |
| vendeur                             |          16 |          4 |            12 |                9 |              25   |               7 |                       57.1 |
| Installateur électricien            |          10 |          0 |            10 |                9 |               0   |               1 |                        0   |
| Boulanger - Pâtissier               |           9 |          0 |             9 |                8 |               0   |               1 |                        0   |
| Carreleur-chapiste                  |           5 |          2 |             3 |                2 |              40   |               3 |                       66.7 |
| TOTAL                               |         795 |        118 |           677 |              470 |              14.8 |             325 |                       36.3 |

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
| matiere                                                   |   n_inscrits |   n_manques |   n_presentes |   taux_reussite_% |   moyenne |   mediane |   ecart_type |   min |   max |   Q1 |   Q3 |   taux_reussite_avec0_% |   moyenne_avec0 |
|:----------------------------------------------------------|-------------:|------------:|--------------:|------------------:|----------:|----------:|-------------:|------:|------:|-----:|-----:|------------------------:|----------------:|
| Formation scientifique                                    |          588 |         202 |           386 |              43.3 |      9.09 |         9 |         2.89 |     1 |    17 |    7 |   11 |                    28.4 |            5.96 |
| Français                                                  |          549 |         231 |           318 |              45   |      8.01 |         7 |         5.02 |     1 |    19 |    4 |   13 |                    26   |            4.64 |
| Formation sociale et économique                           |          492 |         220 |           272 |              54.8 |     10.05 |        10 |         3.03 |     1 |    17 |    8 |   12 |                    30.3 |            5.56 |
| Mathématique                                              |          359 |          93 |           266 |              30.5 |      7.47 |         7 |         4.29 |     1 |    19 |    4 |   10 |                    22.6 |            5.53 |
| Laboratoire + T.P. et méthodes                            |          273 |         133 |           140 |              47.1 |      9.19 |         9 |         2.61 |     4 |    16 |    7 |   11 |                    24.2 |            4.71 |
| Structure des ordinateurs + Télécommunication et réseaux  |          268 |          99 |           169 |              24.9 |      7.18 |         7 |         3.02 |     2 |    14 |    5 |    9 |                    15.7 |            4.53 |
| Cours techniques + T.P. et méthodes (Peintre décorateur)  |          123 |          62 |            61 |              27.9 |      8.1  |         6 |         5.07 |     3 |    19 |    5 |   10 |                    13.8 |            4.02 |
| T.P.M. service + Cuisine de collectivité                  |           80 |          52 |            28 |              64.3 |     10.86 |        11 |         3.99 |     4 |    18 |    7 |   14 |                    22.5 |            3.8  |
| Connaissance des matières + matériel + économat + hygiène |           73 |          30 |            43 |              55.8 |      9.42 |        10 |         2.71 |     3 |    15 |    8 |   11 |                    32.9 |            5.55 |

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties (Assistant en maintenance PC-réseaux : Laboratoire + T.P. et méthodes ; Assistant en maintenance PC-réseaux : Structure des ordinateurs + Télécommunication et réseaux ; Cuisinier de collectivité : Connaissance des matières + matériel + économat + hygiène ; Cuisinier de collectivité : T.P.M. service + Cuisine de collectivité ; Peintre décorateur : Cours techniques + T.P. et méthodes ; Peintre décorateur : Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie ; Carreleur-chapiste : Cours techniques + T.P. et méthodes ; Maçon : Cours techniques + T.P. et méthodes ; Auxiliaire administratif d'accueil : Bureautique + Techniques commerciales + Techniques d'accueil ; vendeur : Documents commerciaux + étalage + gestion informatique + secrétariat + vente + T.P. ; Electricien installateur en résidentiel : Electricité + laboratoire + schémas + T.P. + technologie ; Installateur électricien : Electricité + T.P. électricité ; Métallier soudeur : Dessin technique + Technique des constructions soudées + Technologie ; Restaurateur : T.P. Cuisine + T.P. Salle ; Restaurateur : Technologie du métier : salle + cuisine ; Restaurateur : Déontologie + Technologie de la cuisine-salle-sommellerie).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de 5 candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
- Réussite d'une matière = note ≥ 10/20 (confirmé : correspond exactement à la dispense « 2026-2027/1 »).
- L'absence est estimée ici à 470 candidats contre 464 dans le document officiel : quelques vrais zéros sont comptés comme absences.
