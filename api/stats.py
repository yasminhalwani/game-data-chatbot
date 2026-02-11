"""
Vercel Serverless Function: NumPy-based statistical calculations.
Same logic as python-stats/main.py, adapted for Vercel's Python runtime.
"""
from http.server import BaseHTTPRequestHandler
import json
import numpy as np

VALID_COLUMNS = ("dau", "revenue", "avgSessionLength")
VALID_OPS = ("mean", "std", "median", "min", "max", "sum", "percentile", "correlation", "variance")


def compute_stats(body: dict) -> dict:
    operation = body.get("operation")
    column = body.get("column")
    data = body.get("data", [])

    if operation not in VALID_OPS:
        raise ValueError(f"Invalid operation: {operation}")
    if column not in VALID_COLUMNS:
        raise ValueError(f"Invalid column: {column}")

    arr = np.array([d.get(column) for d in data if column in d], dtype=float)
    if len(arr) == 0:
        raise ValueError(f"No valid data for column '{column}'")

    if operation == "mean":
        result = float(np.mean(arr))
    elif operation == "std":
        result = float(np.std(arr))
    elif operation == "variance":
        result = float(np.var(arr))
    elif operation == "median":
        result = float(np.median(arr))
    elif operation == "min":
        result = float(np.min(arr))
    elif operation == "max":
        result = float(np.max(arr))
    elif operation == "sum":
        result = float(np.sum(arr))
    elif operation == "percentile":
        p = body.get("percentile")
        if p is None:
            raise ValueError("percentile operation requires 'percentile' (0-100)")
        result = float(np.percentile(arr, float(p)))
    elif operation == "correlation":
        column2 = body.get("column2")
        if column2 is None or column2 not in VALID_COLUMNS:
            raise ValueError("correlation requires 'column2'")
        arr2 = np.array([d.get(column2) for d in data if column2 in d], dtype=float)
        if len(arr2) != len(arr):
            raise ValueError("Both columns must have the same number of values")
        corr = np.corrcoef(arr, arr2)[0, 1]
        result = float(corr) if not np.isnan(corr) else 0.0
    else:
        raise ValueError(f"Unknown operation: {operation}")

    return {"value": result, "operation": operation, "column": column}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps({"status": "ok"}).encode())

    def do_POST(self):
        try:
            content_length = int(self.headers.get("Content-Length", 0))
            body = json.loads(self.rfile.read(content_length).decode()) if content_length else {}
            result = compute_stats(body)
            self.send_response(200)
            self.send_header("Content-type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(json.dumps(result).encode())
        except ValueError as e:
            self.send_response(400)
            self.send_header("Content-type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"detail": str(e)}).encode())
        except Exception as e:
            self.send_response(500)
            self.send_header("Content-type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"detail": str(e)}).encode())
