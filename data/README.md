# Game Analytics Data

Store your CSV datasets here. The app loads data from CSV files in this folder.

## Adding your own data

1. Add a CSV file to this folder (e.g. `my-dataset.csv`)
2. Ensure the CSV has these columns: `date`, `dateIso`, `country`, `platform`, `impressions`, `clicks`, `plays`, `dau`, `ccu`, `revenue`, `avgSessionLength`
3. Run `npm run load-data` to regenerate the app's data
4. Rebuild or restart the dev server

## CSV format

```csv
date,dateIso,country,platform,impressions,clicks,plays,dau,ccu,revenue,avgSessionLength
Jan 1, 26,2026-01-01,US,ios,15000,420,5000,450,600.50,22.5
```

- **date**: Display label (e.g. "Jan 1, 26")
- **dateIso**: ISO date (YYYY-MM-DD)
- **country**: Country code (e.g. US, UK, DE, FR)
- **platform**: Platform (ios, android, web)
- **impressions**, **clicks**, **plays**: Numeric metrics
- **dau**: Daily active users
- **ccu**: Peak concurrent users
- **revenue**: Revenue (decimal)
- **avgSessionLength**: Average session length in minutes

## Multiple datasets

When you add multiple CSV files (e.g. `game-data.csv`, `q4-campaign.csv`), each becomes a named dataset. The app uses `game-data` by default. To use another, set:

```
DATA_SET=q4-campaign
```

## Commands

- `npm run export-data` — Export current in-memory data to `game-data.csv`
- `npm run load-data` — Load all CSVs in `data/` and rebuild the app's data file (runs automatically before `npm run build`)
