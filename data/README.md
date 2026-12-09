# Data behind the site's sandboxes

Real outputs of two of my pipelines, used by the SQL playground and genome browser on the home page.

| Files | Source |
|---|---|
| `data/amr_*.csv` | dbt marts from [amr-for-beginners](https://github.com/khushalsingh999267/amr-for-beginners), exported from PostgreSQL after `docker compose up` in demo mode (synthetic spike-in samples, seed 42). |
| `data/germline_happy_summary.csv`, `data/germline_errors_by_stratum.csv` | Full GIAB HG002 chr20 run of [clinvar-snakemake-pipeline](https://github.com/khushalsingh999267/clinvar-snakemake-pipeline) (`docs/runlog/`), both callers combined. |
| `data/germline_test_prioritised.csv`, `genomics/*` | The same pipeline's test run (`make test-run`) on a 400 kb window of GRCh38 chr20 around ASXL1 (window coordinates start at 1): reference, reads, bcftools calls and the hap.py comparison VCF. |
