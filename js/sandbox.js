// Browser sandboxes: a DuckDB-WASM SQL playground and an IGV.js genome browser.
// Both load only when the visitor asks, so the page itself stays fast.
(function () {
    const DUCKDB_ESM = 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.32.0/+esm';
    const IGV_JS = 'https://cdn.jsdelivr.net/npm/igv@3.8.10/dist/igv.min.js';
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const base = new URL('.', document.baseURI).href;

    // ── SQL PLAYGROUND ──────────────────────────────────────────────
    const TABLES = [
        ['amr_dim_sites', 'data/amr_dim_sites.csv'],
        ['amr_dim_samples', 'data/amr_dim_samples.csv'],
        ['amr_fct_gene_abundance', 'data/amr_fct_gene_abundance.csv'],
        ['amr_mart_arg_by_site_over_time', 'data/amr_mart_arg_by_site_over_time.csv'],
        ['amr_mart_gene_trends', 'data/amr_mart_gene_trends.csv'],
        ['germline_happy_summary', 'data/germline_happy_summary.csv'],
        ['germline_errors_by_stratum', 'data/germline_errors_by_stratum.csv'],
        ['germline_test_prioritised', 'data/germline_test_prioritised.csv'],
    ];
    const PRESETS = [
        ['Rising resistance genes',
`-- AMR platform: which gene families rise month on month, by site?
SELECT site_id, gene_family, drug_class,
       round(relative_slope_per_month * 100, 1) AS pct_change_per_month,
       first_fpkm, last_fpkm
FROM amr_mart_gene_trends
WHERE trend = 'rising'
ORDER BY pct_change_per_month DESC;`],
        ['Carbapenemase load over time',
`-- AMR platform: the planted carbapenemase trend at the hospital site
SELECT strftime(collection_month, '%Y-%m') AS month, gene_family,
       round(sum(fpkm), 0) AS fpkm
FROM amr_fct_gene_abundance
WHERE site_id = 'DEMO-HOSPITAL'
  AND gene_family IN ('blaOXA', 'blaNDM')
GROUP BY ALL
ORDER BY gene_family, month;`],
        ['Caller accuracy (full chr20)',
`-- Germline pipeline, full chr20 run: GATK vs bcftools against GIAB
SELECT caller, type, filter,
       round(metric_recall * 100, 1)    AS recall_pct,
       round(metric_precision * 100, 1) AS precision_pct,
       round(metric_f1_score * 100, 1)  AS f1_pct
FROM germline_happy_summary
WHERE filter = 'PASS'
ORDER BY type, f1_pct DESC;`],
        ['Where errors come from',
`-- Germline pipeline: which genome regions are false calls enriched in?
SELECT caller, decision, stratum, n_in_stratum,
       round(enrichment, 1) AS times_over_baseline
FROM germline_errors_by_stratum
WHERE stratum <> 'not_in_all_difficult'
ORDER BY times_over_baseline DESC
LIMIT 10;`],
        ['Variant triage by gene',
`-- Germline pipeline (test window): calls per gene, how many pass QC,
-- how many may change the protein, and any ClinVar labels
SELECT gene,
       count(*) AS variants,
       count(*) FILTER (WHERE qc_fail IS NULL) AS pass_qc,
       count(*) FILTER (WHERE impact IN ('MODERATE', 'HIGH')) AS protein_changing,
       string_agg(DISTINCT clnsig, ', ') AS clinvar
FROM germline_test_prioritised
WHERE gene IN ('ASXL1', 'TM9SF4', 'KIF3B', 'HCK', 'POFUT1', 'PLAGL2')
GROUP BY gene
ORDER BY variants DESC;`],
    ];

    const sqlBox = document.getElementById('sqlBox');
    if (sqlBox) {
        const initBtn = document.getElementById('sqlInit');
        const runBtn = document.getElementById('sqlRun');
        const status = document.getElementById('sqlStatus');
        const out = document.getElementById('sqlOut');
        const presets = document.getElementById('sqlPresets');
        let conn = null, loading = null;
        presets.innerHTML = PRESETS.map((p, i) => '<button type="button" class="sb-chip" data-i="' + i + '">' + esc(p[0]) + '</button>').join('');
        sqlBox.value = PRESETS[0][1];

        async function init() {
            if (conn) return conn;
            if (loading) return loading;
            loading = (async () => {
                initBtn.disabled = true;
                status.textContent = 'Downloading the DuckDB engine (about 7 MB, once)…';
                const duckdb = await import(DUCKDB_ESM);
                const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
                const workerUrl = URL.createObjectURL(new Blob(['importScripts("' + bundle.mainWorker + '");'], { type: 'text/javascript' }));
                const worker = new Worker(workerUrl);
                const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
                await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
                URL.revokeObjectURL(workerUrl);
                const c = await db.connect();
                let n = 0;
                for (const [name, path] of TABLES) {
                    status.textContent = 'Loading tables… ' + (++n) + ' of ' + TABLES.length;
                    const text = await (await fetch(new URL(path, base))).text();
                    await db.registerFileText(name + '.csv', text);
                    await c.query('CREATE TABLE ' + name + " AS SELECT * FROM read_csv_auto('" + name + ".csv', header = true)");
                }
                conn = c;
                status.textContent = 'Ready. ' + TABLES.length + ' tables loaded in your browser.';
                initBtn.textContent = 'Engine ready';
                runBtn.disabled = false;
                return c;
            })().catch(err => {
                loading = null;
                initBtn.disabled = false;
                status.textContent = 'Could not start the engine here (' + (err && err.message ? err.message : err) + '). The tables are on GitHub in /data.';
                throw err;
            });
            return loading;
        }

        function render(table, ms) {
            const cols = table.schema.fields.map(f => f.name);
            const isDate = {};
            table.schema.fields.forEach(f => { isDate[f.name] = /Date|Timestamp/.test(String(f.type)); });
            const rows = table.toArray().slice(0, 200);
            const fmt = v => {
                if (v === null || v === undefined) return '';
                if (typeof v === 'bigint') return v.toString();
                if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);
                if (v instanceof Date) return v.toISOString().slice(0, 10);
                return String(v);
            };
            out.innerHTML = '<div class="sb-meta">' + table.numRows + ' row' + (table.numRows === 1 ? '' : 's') + ' · ' + ms.toFixed(0) + ' ms</div>' +
                '<div class="sb-table-wrap"><table class="sb-table"><thead><tr>' + cols.map(c => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
                rows.map(r => '<tr>' + cols.map(c => {
                    const v = isDate[c] && r[c] != null ? new Date(Number(r[c])).toISOString().slice(0, 10) : fmt(r[c]);
                    return '<td' + (/^-?[\d.]+$/.test(v) ? ' class="num"' : '') + '>' + esc(v) + '</td>';
                }).join('') + '</tr>').join('') + '</tbody></table></div>';
        }

        async function run() {
            try {
                const c = await init();
                const t0 = performance.now();
                const res = await c.query(sqlBox.value);
                render(res, performance.now() - t0);
            } catch (err) {
                out.innerHTML = '<div class="sb-error">' + esc(err && err.message ? err.message : err) + '</div>';
            }
        }

        initBtn.addEventListener('click', () => { init().then(run).catch(() => {}); });
        runBtn.addEventListener('click', run);
        presets.addEventListener('click', e => {
            const b = e.target.closest('.sb-chip');
            if (!b) return;
            sqlBox.value = PRESETS[+b.dataset.i][1];
            if (conn) run(); else init().then(run).catch(() => {});
        });
        sqlBox.addEventListener('keydown', e => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
        });
    }

    // ── GENOME BROWSER ──────────────────────────────────────────────
    const LOCI = [
        ['True positive SNV in ASXL1', 'chr20:310,438-310,518', 'A homozygous A>G call in ASXL1 that hap.py confirms against the GIAB truth set: nearly every read carries the G.'],
        ['Homopolymer indel the caller got wrong', 'chr20:310,031-310,101', 'Inside a run of repeated A bases the truth is a one-base deletion on both copies, but the caller reports a mix of one- and two-base deletions. hap.py scores it as a miss (FN) plus a false positive: the homopolymer error mode the full run found.'],
        ['False positive outside difficult regions', 'chr20:339,900-340,010', 'Two low-quality heterozygous calls (QUAL 6 and 14) that the truth set does not contain. The pipeline\u2019s LowQual filter catches both, which is why SNP precision rises to 100% on PASS calls in this test window.'],
        ['ASXL1 gene overview', 'chr20:308,266-389,319', 'The whole ASXL1 gene. Zoom in below about 30 kb to see individual reads.'],
    ];
    const igvBox = document.getElementById('igvBox');
    if (igvBox) {
        const btn = document.getElementById('igvInit');
        const status = document.getElementById('igvStatus');
        const lociEl = document.getElementById('igvLoci');
        const note = document.getElementById('igvNote');
        let browser = null, loading = null;
        lociEl.innerHTML = LOCI.map((l, i) => '<button type="button" class="sb-chip" data-i="' + i + '">' + esc(l[0]) + '</button>').join('');
        note.textContent = LOCI[0][2];
        const g = p => new URL('genomics/' + p, base).href;

        function loadScript(src) {
            return new Promise((res, rej) => {
                if (window.igv) return res();
                const s = document.createElement('script');
                s.src = src; s.onload = res; s.onerror = () => rej(new Error('could not load igv.js'));
                document.head.appendChild(s);
            });
        }
        async function init(locus) {
            if (browser) return browser;
            if (loading) return loading;
            loading = (async () => {
                btn.disabled = true;
                status.textContent = 'Loading the genome browser…';
                await loadScript(IGV_JS);
                igvBox.innerHTML = '';
                browser = await window.igv.createBrowser(igvBox, {
                    reference: { id: 'hg002-chr20-window', name: 'GRCh38 chr20 test window', fastaURL: g('ref.fa'), indexURL: g('ref.fa.fai') },
                    locus: locus || LOCI[0][1],
                    showNavigation: true,
                    showCenterGuide: true,
                    tracks: [
                        { name: 'Genes (Ensembl 116)', type: 'annotation', format: 'bed', url: g('genes.bed'), displayMode: 'EXPANDED', height: 50 },
                        { name: 'hap.py: truth vs calls', type: 'variant', format: 'vcf', url: g('happy.vcf.gz'), indexURL: g('happy.vcf.gz.tbi'), displayMode: 'EXPANDED' },
                        { name: 'bcftools calls', type: 'variant', format: 'vcf', url: g('calls.bcftools.vcf.gz'), indexURL: g('calls.bcftools.vcf.gz.tbi') },
                        { name: 'HG002 reads (~12x)', type: 'alignment', format: 'bam', url: g('HG002.bam'), indexURL: g('HG002.bam.bai'), height: 300 },
                    ],
                });
                status.textContent = 'Click a locus, or drag and zoom inside the browser.';
                btn.style.display = 'none';
                return browser;
            })().catch(err => {
                loading = null;
                btn.disabled = false;
                status.textContent = 'Could not start the genome browser here (' + (err && err.message ? err.message : err) + ').';
                throw err;
            });
            return loading;
        }
        btn.addEventListener('click', () => { init().catch(() => {}); });
        lociEl.addEventListener('click', e => {
            const b = e.target.closest('.sb-chip');
            if (!b) return;
            const l = LOCI[+b.dataset.i];
            lociEl.querySelectorAll('.sb-chip').forEach(x => x.classList.toggle('active', x === b));
            note.textContent = l[2];
            if (browser) browser.search(l[1]); else init(l[1]).catch(() => {});
        });
        lociEl.querySelector('.sb-chip').classList.add('active');
    }
})();
