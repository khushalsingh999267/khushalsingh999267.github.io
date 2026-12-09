// Interactive Lab: every project from the master CV, stage by stage.
// Each stage: [name, tools, what it does, [[label, value], ...]]
(function () {
    const GH = 'https://github.com/khushalsingh999267/';
    const PUB = 'https://doi.org/10.3390/microorganisms14030527';
    const LAB = [
        { group: 'Bioinformatics pipelines', items: [
            { key: 'amr', name: 'AMR data platform', repo: GH + 'amr-for-beginners',
              summary: 'Nextflow → PostgreSQL → dbt → Dagster. Runs end to end with one Docker Compose command, tested on every push.',
              stages: [
                ['Ingest', 'ENA API · Nextflow', 'Pulls real sewage metagenomes from ENA, or generates 12 synthetic spike-in samples (3 sites × 4 months) with a planted resistance trend.', [['Tools', 'ENA API, Nextflow DSL2'], ['Why', 'Synthetic data with a known answer lets the whole platform be tested, not just run.']]],
                ['Quality control', 'fastp', 'Trims adapters and filters low-quality reads before any gene is called.', [['Tools', 'fastp'], ['Runs in', 'A Nextflow process, containerised']]],
                ['Resistance gene calling', 'KMA · ResFinder', 'Aligns reads against about 3,200 ResFinder resistance genes to count which ones are present in each sample.', [['Tools', 'KMA, ResFinder database'], ['Output', 'Per-sample gene hit tables']]],
                ['Load to warehouse', 'PostgreSQL', 'Loads hits and sample metadata into a PostgreSQL schema.', [['Tools', 'PostgreSQL, Python'], ['Quality gate', 'Database constraints reject malformed rows at load time']]],
                ['Transform', 'dbt', 'dbt models turn raw hits into tidy, documented tables of resistance burden by site and month.', [['Tools', 'dbt'], ['Quality gate', 'About 50 dbt tests']]],
                ['Orchestrate', 'Dagster', 'Dagster runs every step as a tracked asset, so each table knows what it was built from.', [['Tools', 'Dagster, Docker Compose'], ['Quality gate', '6 Dagster asset checks']]],
                ['Result', 'GitHub Actions · pytest', 'Recovers the planted rising carbapenemase trend (blaOXA-48, blaNDM-1) end to end. Query the real output tables in the SQL playground below.', [['Metric', 'Planted trend recovered across 3 sites × 4 months'], ['Also ships', 'An 11-chapter learning guide']]],
              ] },
            { key: 'germline', name: 'Germline variant calling', repo: GH + 'clinvar-snakemake-pipeline',
              summary: 'FASTQ to a single HTML report on GIAB HG002 chr20, in about 27 minutes on a laptop.',
              stages: [
                ['Reads in + QC', 'fastp', 'Starts from GIAB HG002 chr20 reads at about 12x depth, trimmed and quality-checked.', [['Tools', 'fastp, MultiQC'], ['Data', 'GIAB HG002, chromosome 20']]],
                ['Alignment', 'bwa-mem2 · samtools', 'Aligns reads to the reference and measures coverage.', [['Tools', 'bwa-mem2, samtools, mosdepth'], ['Quality gate', 'Coverage and QC summaries in MultiQC']]],
                ['Variant calling', 'GATK · bcftools', 'Calls variants with two independent callers so their accuracy can be compared on the same data.', [['Tools', 'GATK HaplotypeCaller, bcftools']]],
                ['Benchmarking', 'hap.py · GIAB', 'Scores both call sets against the GIAB truth set, broken down by GIAB genome stratifications.', [['Metric', 'SNV F1 95.0% (GATK), 94.6% (bcftools) at 11.8x'], ['Finding', 'Error analysis traced the gap to low depth and homopolymer repeats']]],
                ['Annotation', 'SnpEff · ClinVar · gnomAD', 'Adds gene effect, clinical significance and population frequency to every variant.', [['Tools', 'SnpEff, ClinVar, gnomAD']]],
                ['Triage', 'Python package', 'ACMG-inspired, rule-based triage shortlists variants worth a closer look, with the rules kept transparent.', [['Quality gate', '63 unit tests (pytest), run in GitHub Actions']]],
                ['Report', 'Jinja2 · matplotlib', 'Produces one self-contained HTML report with metrics, plots and the shortlist. See its calls in the genome browser below.', [['Runtime', 'About 27 minutes on a laptop']]],
              ] },
            { key: 'chipseq', name: 'ChIP-seq (hg38)', repo: GH + 'chipseq-analysis-pipeline',
              summary: 'Modular Snakemake workflow that runs the same command locally or on a SLURM cluster, with pinned environments and a CI smoke test.',
              stages: [
                ['Trim + QC', 'Trim Galore · FastQC', 'Trims reads and checks their quality before alignment.', [['Tools', 'Trim Galore, FastQC, MultiQC']]],
                ['Alignment', 'Bowtie2 · samtools', 'Aligns reads to hg38.', [['Tools', 'Bowtie2, samtools']]],
                ['Filtering', 'Picard · BEDTools', 'Removes duplicates, low-MAPQ reads, chrM reads and ENCODE blacklist regions.', [['Tools', 'Picard, samtools, BEDTools'], ['Why', 'Artefact regions otherwise show up as false peaks']]],
                ['Peak calling', 'MACS2', 'Calls narrow or broad peaks per sample, because transcription factors and histone marks bind in very different shapes.', [['Tools', 'MACS2']]],
                ['Signal + QC', 'deepTools', 'Builds signal tracks and enrichment QC (fingerprint plots, FRiP).', [['Tools', 'deepTools, MultiQC']]],
                ['Annotation', 'ChIPseeker · clusterProfiler', 'Annotates peaks to nearby genes and runs GO enrichment.', [['Tools', 'ChIPseeker, clusterProfiler (R)']]],
                ['Differential binding', 'DiffBind', 'Optional comparison of binding between conditions.', [['Tools', 'DiffBind, DESeq2'], ['Quality gate', 'Validated end to end on a synthetic test dataset with a CI smoke test (pytest)']]],
              ] },
            { key: 'biomarker', name: 'Transcriptomic biomarkers', repo: GH + 'transcriptomics-biomarker-pipeline',
              summary: 'From a bulk RNA-seq count matrix to a small, predictive set of tumour vs normal biomarker genes.',
              stages: [
                ['Download', 'GEOparse · NCBI GEO', 'Fetches the dataset from GEO, with a reproducible synthetic fallback modelled on GSE183947.', [['Tools', 'GEOparse, NCBI GEO']]],
                ['Differential expression', 'PyDESeq2', 'Finds genes that differ between tumour and normal, with FDR correction.', [['Tools', 'PyDESeq2']]],
                ['Figures', 'matplotlib · seaborn', 'PCA, volcano and heatmap plots.', [['Tools', 'matplotlib, seaborn, PCA']]],
                ['Classifier', 'scikit-learn', 'Trains a Random Forest on the top 20 DE genes with leakage-safe 5-fold cross-validation.', [['Tools', 'scikit-learn (Random Forest)'], ['Why', 'Gene selection happens inside each fold so the score is not inflated']]],
                ['Result', 'Validation', 'On a 120-sample synthetic breast-cancer dataset with 350 planted DE genes, it recovered 315 and separated tumour from normal perfectly in cross-validation.', [['Metric', '315 of 350 planted DE genes recovered']]],
              ] },
            { key: 'colon', name: 'Gut microbiome & colon ageing', repo: GH + 'gut-microbiome-and-colon-ageing',
              summary: 'Does the gut microbiome or biological ageing have the bigger effect on colon gene expression? (GEO GSE278548)',
              stages: [
                ['Data', 'NCBI GEO', 'GSE278548: conventional vs germ-free mice across age groups.', [['Tools', 'NCBI GEO, pandas']]],
                ['Normalise', 'CPM', 'CPM normalisation of the count matrix inside a Snakemake pipeline.', [['Tools', 'Snakemake, Python']]],
                ['Differential expression', 'PyDESeq2', 'Compares colonised vs germ-free and young vs old.', [['Tools', 'PyDESeq2']]],
                ['Ordination', 'scikit-bio PCoA', 'PCoA shows which factor separates samples most.', [['Tools', 'scikit-bio']]],
                ['Pathways', 'GSEA', 'Gene set enrichment analysis of the ranked genes.', [['Tools', 'GSEA']]],
                ['Dashboard', 'Streamlit · plotly', 'Interactive Streamlit dashboard of the results.', [['Metric', 'Microbial status, not age, is the dominant driver'], ['Finding', 'Reg3b and Reg3g up in colonised mice; butyrate metabolism enriched']]],
              ] },
            { key: 'mcl', name: 'RNA-seq: venetoclax resistance', repo: GH + 'RNA-seq-Analysis-of-Venetoclax-Resistance-in-Mantle-Cell-Lymphoma-HBL-2-Cells',
              summary: 'Which genes and pathways change when lymphoma cells become resistant to venetoclax? University of Leeds MSc project, run on the ARC4 HPC cluster.',
              stages: [
                ['Data', 'Public RNA-seq', '3 sensitive vs 3 resistant HBL-2 mantle cell lymphoma samples.', [['Tools', 'Bash, ARC4 HPC']]],
                ['Trim + QC', 'Trim Galore · FastQC', 'Adapter trimming and read QC.', [['Tools', 'Trim Galore, FastQC']]],
                ['Quantify', 'Salmon · GENCODE v44', 'Transcript quantification, summarised to genes with tximport.', [['Tools', 'Salmon, tximport']]],
                ['Differential expression', 'DESeq2 (apeglm)', 'Shrunken fold changes between resistant and sensitive cells.', [['Tools', 'DESeq2, apeglm, R']]],
                ['Enrichment', 'clusterProfiler', 'GO enrichment, reported in RMarkdown with GitHub Actions.', [['Tools', 'clusterProfiler, RMarkdown, GitHub Actions']]],
                ['Result', 'Findings', 'BCL2, the drug’s target, about 5x lower in resistant cells; near loss of pro-apoptotic PMAIP1 (NOXA) and lower TCF4, with MCL1 unchanged.', [['Metric', 'BCL2 about 5x lower in resistant cells'], ['Pathways', 'B cell receptor signalling and chemotaxis enriched']]],
              ] },
            { key: 'meta10x', name: 'Metagenome-10x pilot', repo: GH + 'gut-microbiome-aging-pipleline',
              summary: 'Sanity-check a public metagenomics BioProject on its first 10 samples before committing to a full analysis.',
              stages: [
                ['Find runs', 'ENA API', 'Pulls paired-end run IDs for a BioProject from the ENA API.', [['Tools', 'ENA API, Bash']]],
                ['Download', 'SRA Toolkit · pigz', 'Downloads and compresses the first 10 samples.', [['Tools', 'SRA Toolkit, pigz']]],
                ['QC', 'fastp · MultiQC', 'Read QC with a combined report.', [['Tools', 'fastp, MultiQC']]],
                ['Profile', 'MetaPhlAn', 'Taxonomic profiling of each sample.', [['Tools', 'MetaPhlAn'], ['Runs on', 'A laptop or an HPC cluster, configurable with conda']]],
              ] },
            { key: 'dhaka', name: 'Dhaka gut resistome (MSc)', repo: PUB,
              summary: 'Longitudinal gut resistome profiling of healthy adults in Dhaka, published in MDPI Microorganisms (2026).',
              stages: [
                ['Data', '111 → 186 samples', '~200 GB of paired-end Illumina data from 111 stool samples, now extending to 186 longitudinal samples from 62 volunteers.', [['Tools', 'AIRE HPC, Slurm']]],
                ['QC + host depletion', 'FastQC · Trimmomatic · Bowtie2', 'Read QC, trimming and removal of human reads.', [['Tools', 'FastQC, Trimmomatic, Bowtie2']]],
                ['Taxonomy', 'Kraken2/Bracken · MetaPhlAn4', 'Who is in each gut microbiome.', [['Tools', 'Kraken2, Bracken, MetaPhlAn4']]],
                ['Resistance genes', 'AMR++ · DIAMOND · MEGAN', 'Antimicrobial resistance gene quantification and annotation.', [['Tools', 'AMR++, DIAMOND, MEGAN, HUMAnN']]],
                ['Diversity', 'R vegan', 'Alpha and beta diversity, NMDS on Bray-Curtis distances.', [['Tools', 'R (vegan), NMDS, Bray-Curtis']]],
                ['Result', 'Published', 'Unexpected microbiome resilience in people exposed to routine, unregulated antibiotic use.', [['Metric', 'Median Shannon diversity +0.21 (p = 0.0025)'], ['Finding', '3.37% bloom in F. prausnitzii; Blastocystis eliminated (0%) in exposed individuals']]],
              ] },
        ] },
        { group: 'Data engineering & analytics', items: [
            { key: 'retail', name: 'Retail intelligence dashboard', repo: GH + 'retail-intelligence-dashboard',
              summary: 'Which products, suppliers and seasons drive revenue?',
              stages: [
                ['Ingest', 'Python · SQLite', 'Loads raw CSV sales data into SQLite.', [['Tools', 'Python, pandas, SQLite']]],
                ['Features', 'SQL · pandas', 'Engineers sales, season and marketing features.', [['Tools', 'SQL, pandas']]],
                ['Segment', 'ABC / Pareto', 'ABC segmentation of 3,000+ products and seasonality analysis.', [['Tools', 'pandas, ABC/Pareto analysis']]],
                ['Dashboard', 'Streamlit · Plotly', 'Interactive dashboard for decision-makers.', [['Metric', 'Top 27% of products drive 80% of revenue'], ['Finding', 'Top 5 suppliers drive 60%; seasonal peaks over 40% above winter in some categories']]],
              ] },
            { key: 'salary', name: 'Data science salaries (Power BI)', repo: null,
              summary: 'Making salary data across many companies easy to compare.',
              stages: [
                ['Clean + model', 'Power Query', 'Cleans the dataset and builds a data model.', [['Tools', 'Power BI, Power Query, data modelling']]],
                ['Dashboard', 'Power BI', 'KPI cards, gauges, bar charts, treemaps and company-level tables.', [['Metric', '642 companies covered'], ['Quality', 'Consistent, reliable KPI calculations']]],
              ] },
            { key: 'maternal', name: 'Maternal mortality 1960–2020 (R)', repo: GH + 'Projects-on-R',
              summary: 'Which regions carry the highest maternal mortality burden over six decades?',
              stages: [
                ['Data', 'tidyverse', 'A global maternal death dataset, 1960–2020.', [['Tools', 'R, dplyr, countrycode']]],
                ['Analysis', 'ggplot2 · maps', 'Heatmaps, regression scatter plots and time-series charts.', [['Tools', 'ggplot2, ggthemes, maps, regression']]],
                ['Result', 'Finding', 'Sub-Saharan African nations are the most affected, showing where attention is most needed.', [['Tools', 'Jupyter (R kernel)']]],
              ] },
        ] },
        { group: 'Machine learning & cheminformatics', items: [
            { key: 'dna', name: 'DNA promoter classifier', repo: GH + 'DNA-CLASSIFIER',
              summary: 'Spotting promoters, the regions that tell a cell where to start reading a gene, in raw DNA.',
              stages: [
                ['Tokenise', '6-mers', 'Splits sequences into overlapping 6-mers.', [['Tools', 'Python, k-mer tokenisation']]],
                ['Vectorise', 'Python', 'Turns k-mers into numeric features.', [['Tools', 'Data vectorisation']]],
                ['Train', 'Neural network', 'Classifies promoter vs non-promoter DNA, with the training run reproducible through Snakemake.', [['Tools', 'Neural networks, Snakemake']]],
                ['Serve', 'Flask', 'A web app where anyone can paste a sequence and get a prediction.', [['Tools', 'Flask (REST API, model serving)']]],
              ] },
            { key: 'drug', name: 'SARS-CoV replicase inhibitors', repo: GH + 'Bioinformatics-Projects',
              summary: 'Which compounds are likely to inhibit the coronavirus replicase polyprotein 1ab?',
              stages: [
                ['Fetch', 'ChEMBL', 'Pulls IC50 bioactivity data for the target (CHEMBL5118).', [['Tools', 'ChEMBL web services, Python']]],
                ['Label', 'pandas', 'Labels compounds active, intermediate or inactive.', [['Tools', 'pandas']]],
                ['Descriptors', 'RDKit', 'Computes Lipinski drug-likeness descriptors.', [['Tools', 'RDKit']]],
                ['Compare', 'Mann-Whitney U', 'Tests how active and inactive compounds differ.', [['Tools', 'Mann-Whitney U, seaborn, Jupyter']]],
              ] },
            { key: 'breast', name: 'Breast cancer classifier', repo: GH + 'Data-Science-Projects',
              summary: 'Predicting whether a breast tumour is malignant or benign from clinical measurements.',
              stages: [
                ['Prepare', 'pandas', 'Cleans and encodes the data.', [['Tools', 'Python, pandas']]],
                ['Compare models', 'scikit-learn', 'Logistic regression vs Random Forest with cross-validation.', [['Tools', 'scikit-learn, cross-validation']]],
                ['Tune', 'Grid + randomised search', 'Tunes the best model.', [['Tools', 'GridSearchCV, RandomizedSearchCV']]],
                ['Result', 'Test set', 'Logistic regression outperformed Random Forest (96.5%).', [['Metric', '97.7% test accuracy (F1 0.97)']]],
              ] },
        ] },
    ];

    const tabs = document.getElementById('labTabs');
    const flow = document.getElementById('labFlow');
    const detail = document.getElementById('labDetail');
    const summary = document.getElementById('labSummary');
    const repo = document.getElementById('labRepo');
    if (!flow || !tabs) return;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const all = {};
    LAB.forEach(g => g.items.forEach(p => { all[p.key] = p; }));
    let current = null;

    tabs.innerHTML = LAB.map(g =>
        '<div class="lab-group"><div class="lab-group-name">' + esc(g.group) + '</div><div class="lab-group-tabs" role="tablist">' +
        g.items.map(p => '<button type="button" class="lab-tab" role="tab" aria-selected="false" data-pipe="' + p.key + '">' + esc(p.name) + '</button>').join('') +
        '</div></div>').join('');

    function show(i) {
        const p = all[current], st = p.stages[i];
        flow.querySelectorAll('.lab-node').forEach((n, j) => {
            n.classList.toggle('active', j === i);
            n.setAttribute('aria-pressed', j === i ? 'true' : 'false');
        });
        const n = String(p.stages.length).padStart(2, '0');
        detail.innerHTML =
            '<div class="lab-detail-step">Stage ' + String(i + 1).padStart(2, '0') + ' of ' + n + '</div>' +
            '<h3>' + esc(st[0]) + '</h3><p>' + esc(st[2]) + '</p>' +
            '<dl class="lab-kv">' + st[3].map(kv => '<dt>' + esc(kv[0]) + '</dt><dd' + (kv[0] === 'Metric' ? ' class="metric"' : '') + '>' + esc(kv[1]) + '</dd>').join('') + '</dl>';
    }
    function load(key) {
        current = key;
        const p = all[key];
        tabs.querySelectorAll('.lab-tab').forEach(t => {
            const on = t.dataset.pipe === key;
            t.classList.toggle('active', on);
            t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        flow.innerHTML = p.stages.map((st, i) =>
            '<li><button type="button" class="lab-node" aria-pressed="false"><span class="lab-node-num">' + String(i + 1).padStart(2, '0') +
            '</span><span class="lab-node-name">' + esc(st[0]) + '</span><span class="lab-node-tools">' + esc(st[1]) + '</span></button></li>').join('');
        flow.querySelectorAll('.lab-node').forEach((b, i) => b.addEventListener('click', () => show(i)));
        summary.textContent = p.summary;
        if (p.repo) {
            repo.href = p.repo;
            repo.textContent = p.repo.indexOf('doi.org') > -1 ? 'Read the publication ↗' : 'Open the repository ↗';
            repo.style.display = '';
        } else {
            repo.style.display = 'none';
        }
        show(0);
    }
    tabs.addEventListener('click', e => {
        const t = e.target.closest('.lab-tab');
        if (t) load(t.dataset.pipe);
    });
    load('amr');
})();
