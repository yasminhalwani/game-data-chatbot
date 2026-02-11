"""
Statistical computation service using NumPy.
Used by the Game Analytics chatbot for mean, std, median, correlation, etc.
"""
from typing import Literal

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Game Analytics Stats", version="1.0.0")

VALID_COLUMNS = ("dau", "revenue", "avgSessionLength")


class StatsRequest(BaseModel):
    operation: Literal["mean", "std", "median", "min", "max", "sum", "percentile", "correlation", "variance"]
    column: Literal["dau", "revenue", "avgSessionLength"]
    column2: Literal["dau", "revenue", "avgSessionLength"] | None = None  # for correlation
    percentile: float | None = None  # for percentile (0-100)
    data: list[dict]


@app.post("/stats")
def compute_stats(req: StatsRequest) -> dict:
    """Run NumPy statistical calculations on the provided data."""
    try:
        arr = np.array([d.get(req.column) for d in req.data if req.column in d], dtype=float)
        if len(arr) == 0:
            raise ValueError(f"No valid data for column '{req.column}'")

        if req.operation == "mean":
            result = float(np.mean(arr))
        elif req.operation == "std":
            result = float(np.std(arr))
        elif req.operation == "variance":
            result = float(np.var(arr))
        elif req.operation == "median":
            result = float(np.median(arr))
        elif req.operation == "min":
            result = float(np.min(arr))
        elif req.operation == "max":
            result = float(np.max(arr))
        elif req.operation == "sum":
            result = float(np.sum(arr))
        elif req.operation == "percentile":
            if req.percentile is None:
                raise ValueError("percentile operation requires 'percentile' (0-100)")
            result = float(np.percentile(arr, req.percentile))
        elif req.operation == "correlation":
            if req.column2 is None:
                raise ValueError("correlation requires 'column2'")
            arr2 = np.array([d.get(req.column2) for d in req.data if req.column2 in d], dtype=float)
            if len(arr2) != len(arr):
                raise ValueError("Both columns must have the same number of values")
            corr = np.corrcoef(arr, arr2)[0, 1]
            result = float(corr) if not np.isnan(corr) else 0.0
        else:
            raise ValueError(f"Unknown operation: {req.operation}")

        return {"value": result, "operation": req.operation, "column": req.column}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/health")
def health():
    return {"status": "ok"}
