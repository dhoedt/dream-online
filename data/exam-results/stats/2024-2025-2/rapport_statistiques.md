# CESS P 2024-2025/2 – Statistiques des résultats

Source : notification des résultats. Extraction : `data/exam-results/extracted/2024-2025-2/resultats_extraits.csv` (6886 lignes candidat×matière, 5013 après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | 898 | 100 |
| Réussite | 230 | 25.6 |
| Ajournement | 668 | 74.4 |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | 494 | 55.0 |
| Réussite parmi présents à tout : calcul 230/404 (pas de chiffre officiel) | 230 | 56.9 |

Candidats absents ou avec un 0 ayant réussi : 0.

## Types d'inscription (lignes de la notification)
| type            |   lignes |
|:----------------|---------:|
| Inscrit         |     5120 |
| Dispensé        |     1098 |
| Ne présente pas |      407 |
| Dispensé HJ     |      210 |
| Inscrit écrit   |       28 |
| Inscrit oral    |       23 |

## Notes globales (épreuves présentées cette session, /20)
|                       |   valeur |
|:----------------------|---------:|
| n_inscrits            |  3828    |
| n_manques             |  1441    |
| n_presentes           |  2387    |
| reussis_>=10          |  1485    |
| taux_reussite_%       |    62.2  |
| moyenne               |    10.41 |
| mediane               |    11    |
| ecart_type            |     3.49 |
| min                   |     1    |
| max                   |    20    |
| Q1                    |     8    |
| Q3                    |    13    |
| taux_reussite_avec0_% |    38.8  |
| moyenne_avec0         |     6.49 |

Notes des matières dispensées (acquises antérieurement) : moyenne 12.14, σ 2.00, min 10.0, max 20.0, n=1098.

## Par section (examen, ≥5 candidats ; 11 sections plus petites dans `stats_par_section.csv`)
| section                              |   candidats |   reussite |   ajournement |   absent_ou_zero |   taux_reussite_% |   presents_tout |   taux_reussite_presents_% |
|:-------------------------------------|------------:|-----------:|--------------:|-----------------:|------------------:|----------------:|---------------------------:|
| Assistant en maintenance PC-réseaux  |         527 |        158 |           369 |              247 |              30   |             280 |                       56.4 |
| Cuisinier de collectivité            |         121 |         22 |            99 |               87 |              18.2 |              34 |                       64.7 |
| Peintre décorateur                   |         101 |         14 |            87 |               65 |              13.9 |              36 |                       38.9 |
| Auxiliaire administratif d'accueil   |          32 |          9 |            23 |               20 |              28.1 |              12 |                       75   |
| vendeur                              |          18 |          5 |            13 |               10 |              27.8 |               8 |                       62.5 |
| Boulanger - Pâtissier                |          16 |          1 |            15 |               14 |               6.2 |               2 |                       50   |
| Restaurateur                         |          15 |          2 |            13 |               11 |              13.3 |               4 |                       50   |
| Coiffeur                             |           8 |          2 |             6 |                3 |              25   |               5 |                       40   |
| Maçon                                |           7 |          2 |             5 |                5 |              28.6 |               2 |                      100   |
| Menuisier d'intérieur et d'extérieur |           6 |          1 |             5 |                5 |              16.7 |               1 |                      100   |
| Monteur en chauffage et sanitaire    |           6 |          0 |             6 |                5 |               0   |               1 |                        0   |
| Métallier soudeur                    |           5 |          1 |             4 |                3 |              20   |               2 |                       50   |
| Aide-soignant/e                      |           5 |          3 |             2 |                1 |              60   |               4 |                       75   |
| Carreleur-chapiste                   |           5 |          0 |             5 |                5 |               0   |               0 |                      nan   |
| Installateur électricien             |           5 |          0 |             5 |                4 |               0   |               1 |                        0   |
| Boucher - Charcutier                 |           5 |          3 |             2 |                2 |              60   |               3 |                      100   |
| TOTAL                                |         898 |        230 |           668 |              494 |              25.6 |             404 |                       56.9 |

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
| matiere                                                   |   n_inscrits |   n_manques |   n_presentes |   taux_reussite_% |   moyenne |   mediane |   ecart_type |   min |   max |   Q1 |    Q3 |   taux_reussite_avec0_% |   moyenne_avec0 |
|:----------------------------------------------------------|-------------:|------------:|--------------:|------------------:|----------:|----------:|-------------:|------:|------:|-----:|------:|------------------------:|----------------:|
| Formation scientifique                                    |          732 |         271 |           461 |              55.3 |      9.85 |      10   |         2.8  |     1 |    17 |    8 | 12    |                    34.8 |            6.21 |
| Formation sociale et économique                           |          706 |         205 |           501 |              77.6 |     11.77 |      12   |         2.97 |     3 |    19 |   10 | 14    |                    55.1 |            8.35 |
| Français                                                  |          688 |         314 |           374 |              65.5 |     10.85 |      11   |         3.23 |     2 |    18 |    9 | 13    |                    35.6 |            5.9  |
| Mathématique                                              |          484 |          96 |           388 |              42.5 |      8.53 |       8.5 |         4.11 |     1 |    20 |    5 | 12    |                    34.1 |            6.83 |
| Laboratoire + T.P. et méthodes                            |          369 |         135 |           234 |              75.6 |     11.35 |      11   |         2.82 |     3 |    17 |   10 | 13.75 |                    48   |            7.2  |
| Structure des ordinateurs + Télécommunication et réseaux  |          363 |         119 |           244 |              64.8 |     10.73 |      11   |         2.93 |     2 |    17 |    8 | 13    |                    43.5 |            7.21 |
| T.P.M. service + Cuisine de collectivité                  |          107 |          76 |            31 |              58.1 |      9.35 |      10   |         4.14 |     1 |    17 |    8 | 11.5  |                    16.8 |            2.71 |
| Connaissance des matières + matériel + économat + hygiène |          100 |          34 |            66 |              48.5 |      9.55 |       9   |         2.58 |     5 |    14 |    7 | 12    |                    32   |            6.3  |
| Cours techniques + T.P. et méthodes (Peintre décorateur)  |           93 |          54 |            39 |              38.5 |      7.33 |       4   |         6.49 |     1 |    20 |    2 | 13    |                    16.1 |            3.08 |

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties (Assistant en maintenance PC-réseaux : Laboratoire + T.P. et méthodes ; Assistant en maintenance PC-réseaux : Structure des ordinateurs + Télécommunication et réseaux ; Cuisinier de collectivité : Connaissance des matières + matériel + économat + hygiène ; Cuisinier de collectivité : T.P.M. service + Cuisine de collectivité ; Peintre décorateur : Cours techniques + T.P. et méthodes ; Peintre décorateur : Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie ; Carreleur-chapiste : Cours techniques + T.P. et méthodes ; Maçon : Cours techniques + T.P. et méthodes ; Auxiliaire administratif d'accueil : Bureautique + Techniques commerciales + Techniques d'accueil ; vendeur : Documents commerciaux + étalage + gestion informatique + secrétariat + vente + T.P. ; Electricien installateur en résidentiel : Electricité + laboratoire + schémas + T.P. + technologie ; Installateur électricien : Electricité + T.P. électricité ; Métallier soudeur : Dessin technique + Technique des constructions soudées + Technologie ; Restaurateur : T.P. Cuisine + T.P. Salle ; Restaurateur : Technologie du métier : salle + cuisine ; Restaurateur : Déontologie + Technologie de la cuisine-salle-sommellerie).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de 5 candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
- Sections renommées, comptées sous leur nom le plus récent : « Carrossier Spécialisé » → « Carrossier » ; « Peintre » → « Peintre décorateur ».
- Réussite d'une matière = note ≥ 10/20 (confirmé : correspond exactement à la dispense « 2024-2025/2 »).
- L'absence est estimée ici à 494 candidats ; le document officiel ne donne pas de chiffre pour cette session. Quelques vrais zéros peuvent être comptés comme absences.
