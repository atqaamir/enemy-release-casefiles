# Enemy Release: Three Case Files

**Live application:** https://atqaamir.github.io/enemy-release-casefiles/

An interactive comparison of how three freshwater studies interpret, operationalize and test the **enemy release hypothesis**, using the H-O-C-E framework (Hypothesis, Operationalization, Context, Evidence). Built for the EcoAIRE candidate screening task (TIB, Ref. 44/2026).

![Overview](docs/screenshots/1-overview.png)

## What the app shows

| View | What it does |
|---|---|
| **Overview → Dashboard** | Three case cards; H-O-C-E lens switcher lining up the studies on one question; a flow diagram (Sankey-style) tracing each study from *comparison baseline* (meaning) to *measures* (measurement) to *verdict*; a **meaning map** placing each study by *who the invader is compared with* (home range vs native neighbours) and *what release means* (fewer enemies vs less harm); meaning-vs-measurement explanations; a verdict scale. |
| **Case files 001-003** | One per study, in six steps: The case → The claim (H) → The method (O) → The scene (C) → The verdict (E) → Cross-examination. Each has an interactive exhibit. |
| **Overview → Data lab** | The research view: study designs (samples, sites, statistics), an operationalization matrix, and key results re-plotted from the papers' tables (95% CIs, ± SD, 1994 vs 2009 per-taxon prevalence, zero-inflation estimates), each downloadable as CSV; and the Hi Knowledge expert annotations (code legend, our cases coded, verdicts per sub-hypothesis, the 19 freshwater studies). |
| **Overview → Briefing** | A two-minute introduction to enemy release, its narrower sub-hypotheses and the H-O-C-E lenses, for non-specialists. |
| **Overview → Method** | Selection, extraction and classification approach, with full references. |

Every statement carries a **§ source button** giving the section and page, table or figure, and linking to the paper (to the exact figure or table anchor where the publisher allows).

## Screenshots

**Flow diagram:** each study traced from comparison (meaning) to measures (measurement) to verdict.
![Flow diagram](docs/screenshots/2-flow-diagram.png)

**Meaning map:** which version of the hypothesis each study tests.
![Meaning map](docs/screenshots/3-meaning-map.png)

**Case file:** six steps per study, every note linked to its page, table or figure.
![Case file](docs/screenshots/4-case-file.png)

**Interactive exhibit:** the same amphipods, two questions (infection vs harm).
![Exhibit](docs/screenshots/5-exhibit.png)

**Data lab:** results re-plotted from the papers' tables, downloadable as CSV.
![Data lab](docs/screenshots/6-data-lab.png)

**Hi Knowledge expert annotations:** the network's sub-hypothesis codes, our cases coded, and the sheet's freshwater studies.
![Hi Knowledge annotations](docs/screenshots/7-hi-knowledge.png)

## The hypothesis and the three publications

**Hypothesis.** Enemy release (ER), from the [Hi Knowledge invasion biology hypothesis network](https://v2020.hi-knowledge.org/invasion-biology/). Definition as published in Enders et al. 2020, Table 1: *"The absence of enemies in the exotic range is a cause of invasion success."* Narrower versions follow the hierarchy-of-hypotheses approach (Heger & Jeschke 2014).

| Case | Publication | Invader, system | Compared against | Verdict |
|---|---|---|---|---|
| 001 | Tierney, P.A., Caffrey, J.M., Matthews, S.M., Costantini, E. & Holland, C.V. (2020). Evidence for enemy release in invasive common dace *Leuciscus leuciscus* in Ireland: a helminth community survey and systematic review. *Journal of Helminthology* 94, e191. [doi:10.1017/S0022149X20000759](https://doi.org/10.1017/S0022149X20000759) | Common dace, Irish rivers | Itself in its native range; invasion core vs front | Supports |
| 002 | Gendron, A.D., Marcogliese, D.J. & Thomas, M. (2012). Invasive species are less parasitized than native competitors, but for how long? The case of the round goby in the Great Lakes-St. Lawrence Basin. *Biological Invasions* 14, 367-384. [doi:10.1007/s10530-011-0083-y](https://doi.org/10.1007/s10530-011-0083-y) | Round goby, St. Lawrence River and Lake St. Clair | Native competitors in the same place; 1994 vs 2009 | Supports, but fading |
| 003 | Galipaud, M., Bollache, L. & Lagrue, C. (2017). Variations in infection levels and parasite-induced mortality among sympatric cryptic lineages of native amphipods and a congeneric invasive species: Are native hosts always losing? *International Journal for Parasitology: Parasites and Wildlife* 6(3), 439-447. [doi:10.1016/j.ijppaw.2017.04.005](https://doi.org/10.1016/j.ijppaw.2017.04.005) | *Gammarus roeseli*, Burgundy rivers | Hidden native lineages: infection *and* harm | Partly supports |

Background references: Hi Knowledge, Invasion Biology hypothesis network, https://v2020.hi-knowledge.org/invasion-biology/, and its expert-annotated sheet Hi-K_Enemy_release.xlsx; Enders, M. et al. (2020) *Global Ecology and Biogeography* 29, 978-991 ([doi](https://doi.org/10.1111/geb.13082)); Heger, T. & Jeschke, J.M. (2014) *Oikos* 123, 741-750; Heger, T. et al. (2024) *Research Ideas and Outcomes* 10, e107393 ([doi](https://doi.org/10.3897/rio.10.e107393)).

## Methodology (summary)

1. **Hi Knowledge expert annotations.** The network's [expert-annotated sheet](https://v2020.hi-knowledge.org/invasion-biology/excel/Hi-K_Enemy_release.xlsx) for enemy release (248 annotation rows, literature search up to 16 Nov 2016) codes each study by what is compared (HA = native vs invaded range, AN = aliens vs natives) and what is measured (I = infestation, D = damage, P = performance). These codes became the axes of the meaning map, and our three cases were coded the same way. Case 002 is in the sheet as ANI, Supported, matching our reading; cases 001 and 003 are newer than the sheet. Only 19 of the 248 rows are freshwater studies.
2. **Hypothesis choice.** Enemy release was chosen because its freshwater literature is large and its studies vary not only in *how* they measure release but in *what* they claim. That makes the measurement-vs-meaning distinction visible.
3. **Study selection.** Three studies were chosen to differ on every H-O-C-E dimension:
   - **H:** release relative to the home range (biogeographic) vs relative to native competitors (community) vs reduced *harm*, plus claims about duration.
   - **O:** parasite richness, abundance, prevalence, intensity, size-based parasite-induced mortality and resistance after contact.
   - **C:** Irish rivers with no native cyprinids; a recently invaded river vs a long-invaded lake; a crustacean host with cryptic native lineages.
   - **E:** supports; supports but fades over time; partly supports.
4. **Extraction.** Each paper was read in full. For each H, O, C and E element we recorded a plain-language summary, the supporting finding, its direction (supports / does not support / mixed), and its location (section, page, table or figure). Verbatim passages are kept short (under 15 words). The authors' own caveats are recorded. Findings that cut against the hypothesis are kept, so verdicts reflect each paper's full results.
5. **Classifying differences.**
   - **Measurement:** studies test the same claim with different variables or methods (e.g. richness vs prevalence; literature checklists vs dissections).
   - **Meaning:** the claim itself changes: a different comparison baseline, harm instead of enemy numbers, or an added duration claim.
6. **Verdict scale.** A qualitative placement based on each paper's reported results, not a computed effect size.
7. **Visualization.** A static, client-side app: a dashboard for quick comparison, one case file per study for depth, and a data lab for re-plotted results. The flow diagram uses equal band widths, so paths, not quantities, carry the information; the meaning map then separates the two axes on which the hypothesis' meaning varies.

**Limitations.** Three studies illustrate the range of interpretations; they are not a systematic review. Page references for case 003 point to section, figure and table numbers in the open-access PubMed Central version. One value (the Nordic count in Tierney et al. Fig. 1, ≈27) is read from a bar chart. Data-lab values are transcribed from published tables, not re-analysed from raw data. The four sub-hypothesis labels are a plain-language simplification of the published hierarchy.

## Extracted material

All extracted content lives in [`data/studies.json`](data/studies.json). The app reads it directly, so the data and the interface cannot drift apart. [`data/hi-knowledge-freshwater.csv`](data/hi-knowledge-freshwater.csv) holds the 19 freshwater rows of the Hi Knowledge expert sheet (source: Hi-K_Enemy_release.xlsx). Per study it holds the H, O, C and E blocks with source locations, the exhibit data, the caveats and the cross-study differences, plus a glossary.

## Run locally

No build step and no dependencies.

```bash
git clone https://github.com/atqaamir/enemy-release-casefiles.git
cd enemy-release-casefiles
python3 -m http.server 8000   # then open http://localhost:8000
```

(Opening `index.html` directly from disk will not load the JSON because of browser file restrictions; any static server works.)

## Repository structure

```
index.html              app shell
assets/css/style.css    styles
assets/js/app.js        routing, dashboard, flow diagram, meaning map, case files, exhibits, data lab charts
data/studies.json       extracted H-O-C-E data with source locations
docs/screenshots/       interface screenshots
```

## AI-assisted tools

This project was developed with **Claude (Anthropic)**. The AI assistant was used to:
- search the literature and shortlist candidate papers;
- draft the H-O-C-E extraction from the full texts, with page, table and figure references;
- write the HTML, CSS and JavaScript;
- draft this README.

The author chose the hypothesis, the three studies and the case-file design, and reviewed the extracted statements against the papers. Responsibility for the content lies with the author.

## License

Code: MIT. Extracted summaries refer to the cited publications, which remain under their publishers' terms; no publication PDFs are redistributed here.
