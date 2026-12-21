# CESS P 2023-2024/2 – Statistiques des résultats

Source : notification des résultats. Extraction : `data/exam-results/extracted/2023-2024-2/resultats_extraits.csv` (5593 lignes candidat×matière, 3842 après fusion des épreuves notées ensemble).

## Décisions
| | Nombre | % |
|---|---|---|
| Candidats | 688 | 100 |
| Réussite | 152 | 22.1 |
| Ajournement | 536 | 77.9 |
| Avec ≥1 note 0 ou « Ne présente pas » (absent ou zéro) | 371 | 53.9 |
| Réussite parmi présents à tout : calcul 152/317 (pas de chiffre officiel) | 152 | 47.9 |

Candidats absents ou avec un 0 ayant réussi : 0.

## Types d'inscription (lignes de la notification)
| type            |   lignes |
|:----------------|---------:|
| Inscrit         |     4551 |
| Dispensé        |      673 |
| Ne présente pas |      215 |
| Dispensé HJ     |      130 |
| Inscrit écrit   |       16 |
| Inscrit oral    |        8 |

## Notes globales (épreuves présentées cette session, /20)
|                       |   valeur |
|:----------------------|---------:|
| n_inscrits            |  3149    |
| n_manques             |  1049    |
| n_presentes           |  2100    |
| reussis_>=10          |  1218    |
| taux_reussite_%       |    58    |
| moyenne               |     9.93 |
| mediane               |    10    |
| ecart_type            |     3.64 |
| min                   |     1    |
| max                   |    19    |
| Q1                    |     8    |
| Q3                    |    13    |
| taux_reussite_avec0_% |    38.7  |
| moyenne_avec0         |     6.64 |

Notes des matières dispensées (acquises antérieurement) : moyenne 11.94, σ 2.16, min 10.0, max 20.0, n=673.

## Par section (examen, ≥5 candidats ; 15 sections plus petites dans `stats_par_section.csv`)
| section                                 |   candidats |   reussite |   ajournement |   absent_ou_zero |   taux_reussite_% |   presents_tout |   taux_reussite_presents_% |
|:----------------------------------------|------------:|-----------:|--------------:|-----------------:|------------------:|----------------:|---------------------------:|
| Assistant en maintenance PC-réseaux     |         363 |         97 |           266 |              146 |              26.7 |             217 |                       44.7 |
| Cuisinier de collectivité               |         111 |         25 |            86 |               80 |              22.5 |              31 |                       80.6 |
| Peintre décorateur                      |          83 |          4 |            79 |               55 |               4.8 |              28 |                       14.3 |
| Auxiliaire administratif d'accueil      |          29 |          8 |            21 |               18 |              27.6 |              11 |                       72.7 |
| Boulanger - Pâtissier                   |          18 |          1 |            17 |               17 |               5.6 |               1 |                      100   |
| Restaurateur                            |          15 |          1 |            14 |               12 |               6.7 |               3 |                       33.3 |
| Electricien installateur en résidentiel |          11 |          0 |            11 |               11 |               0   |               0 |                      nan   |
| Coiffeur                                |           9 |          7 |             2 |                1 |              77.8 |               8 |                       87.5 |
| vendeur                                 |           9 |          1 |             8 |                5 |              11.1 |               4 |                       25   |
| Mécanicien d'entretien                  |           8 |          0 |             8 |                8 |               0   |               0 |                      nan   |
| Menuisier d'intérieur et d'extérieur    |           5 |          0 |             5 |                5 |               0   |               0 |                      nan   |
| TOTAL                                   |         688 |        152 |           536 |              371 |              22.1 |             317 |                       47.9 |

## Par matière (≥20 épreuves présentées ; toutes dans `stats_par_matiere.csv`)
| matiere                                                               |   n_inscrits |   n_manques |   n_presentes |   taux_reussite_% |   moyenne |   mediane |   ecart_type |   min |   max |   Q1 |    Q3 |   taux_reussite_avec0_% |   moyenne_avec0 |
|:----------------------------------------------------------------------|-------------:|------------:|--------------:|------------------:|----------:|----------:|-------------:|------:|------:|-----:|------:|------------------------:|----------------:|
| Formation scientifique                                                |          601 |         192 |           409 |              53.5 |      9.85 |     10    |         3.35 |     1 |    18 | 7    | 12    |                    36.4 |            6.7  |
| Formation sociale et économique                                       |          567 |         185 |           382 |              69.6 |     11.15 |     11.5  |         3.25 |     2 |    18 | 9    | 13    |                    46.9 |            7.51 |
| Français                                                              |          557 |         163 |           394 |              69   |     11.02 |     11    |         3.4  |     2 |    18 | 9    | 13    |                    48.8 |            7.8  |
| Mathématique                                                          |          337 |          59 |           278 |              23.7 |      6.53 |      6    |         3.66 |     1 |    19 | 4    |  9    |                    19.6 |            5.38 |
| Laboratoire + T.P. et méthodes                                        |          313 |         105 |           208 |              69.7 |     10.45 |     11    |         2.78 |     3 |    17 | 8.75 | 12    |                    46.3 |            6.98 |
| Structure des ordinateurs + Télécommunication et réseaux              |          304 |          67 |           237 |              68.4 |     10.56 |     10    |         2.44 |     1 |    18 | 9    | 12    |                    53.3 |            8.27 |
| T.P.M. service + Cuisine de collectivité                              |           91 |          67 |            24 |              66.7 |     10.71 |     11    |         2.35 |     5 |    14 | 9    | 12.25 |                    17.6 |            2.82 |
| Connaissance des matières + matériel + économat + hygiène             |           81 |          23 |            58 |              24.1 |      7.55 |      7.5  |         2.3  |     2 |    12 | 6    |  9    |                    17.3 |            5.41 |
| Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie |           75 |          46 |            29 |              13.8 |      4.94 |      3.67 |         3.98 |     1 |    16 | 2    |  7    |                     5.3 |            1.95 |

## Notes méthodologiques
- Seules les lignes « Inscrit / Inscrit oral / Inscrit écrit » sont comptées comme épreuves présentées cette session.
- Les matières notées ensemble sont fusionnées en une épreuve, comme sur la page : la note est la moyenne des parties (Assistant en maintenance PC-réseaux : Laboratoire + T.P. et méthodes ; Assistant en maintenance PC-réseaux : Structure des ordinateurs + Télécommunication et réseaux ; Cuisinier de collectivité : Connaissance des matières + matériel + économat + hygiène ; Cuisinier de collectivité : T.P.M. service + Cuisine de collectivité ; Peintre décorateur : Cours techniques + T.P. et méthodes ; Peintre décorateur : Cahiers de charges + styles + dessin + hygiène + T.P.M. + technologie ; Carreleur-chapiste : Cours techniques + T.P. et méthodes ; Maçon : Cours techniques + T.P. et méthodes ; Auxiliaire administratif d'accueil : Bureautique + Techniques commerciales + Techniques d'accueil ; vendeur : Documents commerciaux + étalage + gestion informatique + secrétariat + vente + T.P. ; Electricien installateur en résidentiel : Electricité + laboratoire + schémas + T.P. + technologie ; Installateur électricien : Electricité + T.P. électricité ; Métallier soudeur : Dessin technique + Technique des constructions soudées + Technologie ; Restaurateur : T.P. Cuisine + T.P. Salle ; Restaurateur : Technologie du métier : salle + cuisine ; Restaurateur : Déontologie + Technologie de la cuisine-salle-sommellerie).
- Une épreuve est absente ou à zéro quand elle porte « Ne présente pas », ou une note de 0 à une épreuve présentée cette session (le plus souvent une absence). Les chiffres par matière portent sur les autres épreuves ; les colonnes « avec0 » gardent les zéros, pour contrôle.
- Un cours technique donné dans plusieurs sections est un examen différent dans chacune : il est compté par section, avec la section entre parenthèses.
- Les groupes de moins de 5 candidats ou épreuves sont signalés (`petit_groupe`) : leurs taux ne sont pas fiables.
- Sections renommées, comptées sous leur nom le plus récent : « Menuisier » → « Menuisier d'intérieur et d'extérieur » ; « Monteur en sanitaire et chauffage » → « Monteur en chauffage et sanitaire » ; « Peintre » → « Peintre décorateur » ; « Plafonneur » → « Plafonneur cimentier ».
- Réussite d'une matière = note ≥ 10/20 (attention : ne correspond pas à la dispense « 2023-2024/2 » pour 2 ligne(s) :
  - 5420241124818, Formation scientifique : Inscrit 11, dispense « 2023-2024/25 »
  - 5420231114966, Langue moderne I - Néerlandais (4h) : Inscrit 13, dispense « 2023-2024/1 »).
- L'absence est estimée ici à 371 candidats ; le document officiel ne donne pas de chiffre pour cette session. Quelques vrais zéros peuvent être comptés comme absences.
