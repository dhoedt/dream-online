# CESS P 2025-2026/1 – Statistiques des résultats

Source : notification des résultats. Extraction : `data/exam-results/extracted/2025-2026-1/resultats_extraits.csv` (5433 lignes candidat×matière, 4020 après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | 713 | 100 |
| Réussite | 120 | 16.8 |
| Ajournement | 593 | 83.2 |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | 438 | 61.4 |
| Réussite parmi présents à tout : calcul 120/275 (pas de chiffre officiel) | 120 | 43.6 |

Candidats absents ou avec un 0 ayant réussi : 0.

## Types d'inscription (lignes de la notification)
| type            |   lignes |
|:----------------|---------:|
| Inscrit         |     3487 |
| Dispensé        |     1202 |
| Ne présente pas |      479 |
| Dispensé HJ     |      205 |
| Inscrit écrit   |       39 |
| Inscrit oral    |       21 |

## Notes globales (épreuves présentées cette session, /20)
|                       |   valeur |
|:----------------------|---------:|
| n_inscrits            |  2682    |
| n_manques             |  1123    |
| n_presentes           |  1559    |
| reussis_>=10          |   773    |
| taux_reussite_%       |    49.6  |
| moyenne               |     9.66 |
| mediane               |     9    |
| ecart_type            |     3.65 |
| min                   |     1    |
| max                   |    19    |
| Q1                    |     7    |
| Q3                    |    12    |
| taux_reussite_avec0_% |    28.8  |
| moyenne_avec0         |     5.62 |

Notes des matières dispensées (acquises antérieurement) : moyenne 12.05, σ 1.99, min 10.0, max 20.0, n=1202.

## Par section (examen, ≥5 candidats ; 14 sections plus petites dans `stats_par_section.csv`)
| section                             |   candidats |   reussite |   ajournement |   absent_ou_zero |   taux_reussite_% |   presents_tout |   taux_reussite_presents_% |
|:------------------------------------|------------:|-----------:|--------------:|-----------------:|------------------:|----------------:|---------------------------:|
| Assistant en maintenance PC-réseaux |         427 |         82 |           345 |              221 |              19.2 |             206 |                       39.8 |
| Cuisinier de collectivité           |          77 |         11 |            66 |               61 |              14.3 |              16 |                       68.8 |
| Peintre décorateur                  |          75 |          7 |            68 |               57 |               9.3 |              18 |                       38.9 |
| Auxiliaire administratif d'accueil  |          26 |          2 |            24 |               18 |               7.7 |               8 |                       25   |
| Boulanger - Pâtissier               |          20 |          1 |            19 |               18 |               5   |               2 |                       50   |
| Restaurateur                        |          15 |          1 |            14 |               14 |               6.7 |               1 |                      100   |
| vendeur                             |          12 |          2 |            10 |                7 |              16.7 |               5 |                       40   |
| Coiffeur                            |          11 |          5 |             6 |                5 |              45.5 |               6 |                       83.3 |
| Mécanicien d'entretien              |          10 |          1 |             9 |                9 |              10   |               1 |                      100   |
| Installateur électricien            |           8 |          2 |             6 |                6 |              25   |               2 |                      100   |
| Carreleur-chapiste                  |           6 |          0 |             6 |                6 |               0   |               0 |                      nan   |
| TOTAL                               |         713 |        120 |           593 |              438 |              16.8 |             275 |                       43.6 |

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
| matiere                                                   |   n_inscrits |   n_manques |   n_presentes |   taux_reussite_% |   moyenne |   mediane |   ecart_type |   min |   max |   Q1 |    Q3 |   taux_reussite_avec0_% |   moyenne_avec0 |
|:----------------------------------------------------------|-------------:|------------:|--------------:|------------------:|----------:|----------:|-------------:|------:|------:|-----:|------:|------------------------:|----------------:|
| Formation scientifique                                    |          505 |         200 |           305 |              35.1 |      8.52 |         9 |         2.75 |     1 |    17 |  6   | 10    |                    21.2 |            5.14 |
| Français                                                  |          490 |         255 |           235 |              73.2 |     11.37 |        12 |         3.1  |     2 |    18 |  9   | 13    |                    35.1 |            5.45 |
| Formation sociale et économique                           |          439 |         147 |           292 |              78.4 |     12.09 |        12 |         3.53 |     1 |    19 | 10   | 15    |                    52.2 |            8.04 |
| Mathématique                                              |          374 |          92 |           282 |              43.6 |      9.07 |         9 |         3.83 |     1 |    17 |  6   | 12    |                    32.9 |            6.84 |
| Structure des ordinateurs + Télécommunication et réseaux  |          274 |          94 |           180 |              22.8 |      7.75 |         8 |         2.13 |     4 |    13 |  6   |  9    |                    15   |            5.09 |
| Laboratoire + T.P. et méthodes                            |          263 |         112 |           151 |              27.8 |      7.64 |         7 |         3.14 |     2 |    15 |  5   | 10    |                    16   |            4.38 |
| Cours techniques + T.P. et méthodes (Peintre décorateur)  |           67 |          40 |            27 |              33.3 |      9.22 |         7 |         4.86 |     3 |    18 |  5.5 | 12    |                    13.4 |            3.72 |
| Connaissance des matières + matériel + économat + hygiène |           48 |          22 |            26 |              38.5 |      9.19 |         8 |         2.93 |     5 |    16 |  7   | 10.75 |                    20.8 |            4.98 |

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties (Assistant en maintenance PC-réseaux : Laboratoire + T.P. et méthodes ; Assistant en maintenance PC-réseaux : Structure des ordinateurs + Télécommunication et réseaux ; Cuisinier de collectivité : Connaissance des matières + matériel + économat + hygiène ; Cuisinier de collectivité : T.P.M. service + Cuisine de collectivité ; Peintre décorateur : Cours techniques + T.P. et méthodes ; Peintre décorateur : Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie ; Carreleur-chapiste : Cours techniques + T.P. et méthodes ; Maçon : Cours techniques + T.P. et méthodes ; Auxiliaire administratif d'accueil : Bureautique + Techniques commerciales + Techniques d'accueil ; vendeur : Documents commerciaux + étalage + gestion informatique + secrétariat + vente + T.P. ; Electricien installateur en résidentiel : Electricité + laboratoire + schémas + T.P. + technologie ; Installateur électricien : Electricité + T.P. électricité ; Métallier soudeur : Dessin technique + Technique des constructions soudées + Technologie ; Restaurateur : T.P. Cuisine + T.P. Salle ; Restaurateur : Technologie du métier : salle + cuisine ; Restaurateur : Déontologie + Technologie de la cuisine-salle-sommellerie).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de 5 candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
- Sections renommées, comptées sous leur nom le plus récent : « Carrossier Spécialisé » → « Carrossier » ; « Peintre » → « Peintre décorateur ».
- Réussite d'une matière = note ≥ 10/20 (confirmé : correspond exactement à la dispense « 2025-2026/1 »).
- L'absence est estimée ici à 438 candidats ; le document officiel ne donne pas de chiffre pour cette session. Quelques vrais zéros peuvent être comptés comme absences.
