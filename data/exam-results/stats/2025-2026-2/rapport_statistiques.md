# CESS P 2025-2026/2 – Statistiques des résultats

Source : notification des résultats. Extraction : `data/exam-results/extracted/2025-2026-2/resultats_extraits.csv` (7833 lignes candidat×matière, 5815 après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | 1039 | 100 |
| Réussite | 277 | 26.7 |
| Ajournement | 762 | 73.3 |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | 568 | 54.7 |
| Réussite parmi présents à tout : calcul 277/471 ; officiel 277/472 | 277 | 58.8 (officiel 58.7) |

Candidats absents ou avec un 0 ayant réussi : 0.

## Types d'inscription (lignes de la notification)
| type            |   lignes |
|:----------------|---------:|
| Inscrit         |     5780 |
| Dispensé        |     1264 |
| Ne présente pas |      414 |
| Dispensé HJ     |      326 |
| Inscrit écrit   |       36 |
| Inscrit oral    |       13 |

## Notes globales (épreuves présentées cette session, /20)
|                       |   valeur |
|:----------------------|---------:|
| n_inscrits            |  4327    |
| n_manques             |  1659    |
| n_presentes           |  2668    |
| reussis_>=10          |  1696    |
| taux_reussite_%       |    63.6  |
| moyenne               |    10.81 |
| mediane               |    11    |
| ecart_type            |     3.67 |
| min                   |     1    |
| max                   |    20    |
| Q1                    |     8    |
| Q3                    |    14    |
| taux_reussite_avec0_% |    39.2  |
| moyenne_avec0         |     6.66 |

Notes des matières dispensées (acquises antérieurement) : moyenne 12.12, σ 2.08, min 10.0, max 20.0, n=1264.

## Par section (examen, ≥5 candidats ; 17 sections plus petites dans `stats_par_section.csv`)
| section                             |   candidats |   reussite |   ajournement |   absent_ou_zero |   taux_reussite_% |   presents_tout |   taux_reussite_presents_% |
|:------------------------------------|------------:|-----------:|--------------:|-----------------:|------------------:|----------------:|---------------------------:|
| Assistant en maintenance PC-réseaux |         595 |        202 |           393 |              269 |              33.9 |             326 |                       62   |
| Peintre décorateur                  |         162 |         14 |           148 |              108 |               8.6 |              54 |                       25.9 |
| Cuisinier de collectivité           |          99 |         14 |            85 |               76 |              14.1 |              23 |                       60.9 |
| Auxiliaire administratif d'accueil  |          43 |         14 |            29 |               20 |              32.6 |              23 |                       60.9 |
| Restaurateur                        |          23 |          1 |            22 |               22 |               4.3 |               1 |                      100   |
| vendeur                             |          19 |          6 |            13 |                8 |              31.6 |              11 |                       54.5 |
| Boulanger - Pâtissier               |          17 |          1 |            16 |               15 |               5.9 |               2 |                       50   |
| Installateur électricien            |          13 |          1 |            12 |               12 |               7.7 |               1 |                      100   |
| Coiffeur                            |          10 |          5 |             5 |                5 |              50   |               5 |                      100   |
| Carreleur-chapiste                  |           7 |          1 |             6 |                4 |              14.3 |               3 |                       33.3 |
| Mécanicien d'entretien              |           6 |          0 |             6 |                6 |               0   |               0 |                      nan   |
| Aide familiale                      |           5 |          2 |             3 |                3 |              40   |               2 |                      100   |
| Soins de beauté                     |           5 |          5 |             0 |                0 |             100   |               5 |                      100   |
| TOTAL                               |        1039 |        277 |           762 |              568 |              26.7 |             471 |                       58.8 |

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
| matiere                                                   |   n_inscrits |   n_manques |   n_presentes |   taux_reussite_% |   moyenne |   mediane |   ecart_type |   min |   max |   Q1 |    Q3 |   taux_reussite_avec0_% |   moyenne_avec0 |
|:----------------------------------------------------------|-------------:|------------:|--------------:|------------------:|----------:|----------:|-------------:|------:|------:|-----:|------:|------------------------:|----------------:|
| Formation scientifique                                    |          856 |         254 |           602 |              47.8 |      9.61 |         9 |         2.94 |     2 |    18 |    7 | 12    |                    33.6 |            6.76 |
| Français                                                  |          763 |         363 |           400 |              68.5 |     10.77 |        11 |         3.13 |     2 |    19 |    9 | 13    |                    35.9 |            5.65 |
| Formation sociale et économique                           |          713 |         265 |           448 |              75.9 |     12.28 |        13 |         3.87 |     2 |    20 |   10 | 15    |                    47.7 |            7.72 |
| Mathématique                                              |          513 |         138 |           375 |              47.2 |      9.18 |         9 |         4.21 |     1 |    19 |    6 | 12    |                    34.5 |            6.71 |
| Structure des ordinateurs + Télécommunication et réseaux  |          475 |         134 |           341 |              82.1 |     11.77 |        12 |         2.43 |     6 |    18 |   10 | 14    |                    58.9 |            8.45 |
| Laboratoire + T.P. et méthodes                            |          473 |         174 |           299 |              86.3 |     13.21 |        14 |         3    |     5 |    18 |   11 | 15    |                    54.5 |            8.35 |
| Cours techniques + T.P. et méthodes (Peintre décorateur)  |          151 |          83 |            68 |              22.1 |      7.94 |         6 |         4.21 |     4 |    18 |    5 |  8.25 |                     9.9 |            3.58 |
| T.P.M. service + Cuisine de collectivité                  |           78 |          57 |            21 |              38.1 |      8.57 |         9 |         4.3  |     1 |    17 |    5 | 12    |                    10.3 |            2.31 |
| Connaissance des matières + matériel + économat + hygiène |           67 |          16 |            51 |              29.4 |      8.14 |         8 |         2.34 |     3 |    13 |    7 | 10    |                    22.4 |            6.19 |

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties (Assistant en maintenance PC-réseaux : Laboratoire + T.P. et méthodes ; Assistant en maintenance PC-réseaux : Structure des ordinateurs + Télécommunication et réseaux ; Cuisinier de collectivité : Connaissance des matières + matériel + économat + hygiène ; Cuisinier de collectivité : T.P.M. service + Cuisine de collectivité ; Peintre décorateur : Cours techniques + T.P. et méthodes ; Peintre décorateur : Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie ; Carreleur-chapiste : Cours techniques + T.P. et méthodes ; Maçon : Cours techniques + T.P. et méthodes ; Auxiliaire administratif d'accueil : Bureautique + Techniques commerciales + Techniques d'accueil ; vendeur : Documents commerciaux + étalage + gestion informatique + secrétariat + vente + T.P. ; Electricien installateur en résidentiel : Electricité + laboratoire + schémas + T.P. + technologie ; Installateur électricien : Electricité + T.P. électricité ; Métallier soudeur : Dessin technique + Technique des constructions soudées + Technologie ; Restaurateur : T.P. Cuisine + T.P. Salle ; Restaurateur : Technologie du métier : salle + cuisine ; Restaurateur : Déontologie + Technologie de la cuisine-salle-sommellerie).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de 5 candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
- Sections renommées, comptées sous leur nom le plus récent : « Peintre » → « Peintre décorateur ».
- Réussite d'une matière = note ≥ 10/20 (confirmé : correspond exactement à la dispense « 2025-2026/2 »).
- L'absence est estimée ici à 568 candidats contre 567 dans le document officiel : quelques vrais zéros sont comptés comme absences.
