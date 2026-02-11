# Python Stats Service

Uses **NumPy** to perform statistical calculations (mean, std, median, correlation, etc.) for the chatbot.

## Setup

```bash
cd python-stats
pip install -r requirements.txt
```

## Run

```bash
uvicorn main:app --reload --port 8000
```

The service listens on `http://localhost:8000`. Set `STATS_SERVICE_URL=http://localhost:8000` in your `.env.local` to enable stats in the chatbot.
