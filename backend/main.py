"""Market-data backend for the Orvane simulator.

Only ticker symbols ever reach this server; no user financial data is sent here.
All prices come from Yahoo Finance via yfinance (often delayed, never invented).
"""
import math
import os
import time
from pathlib import Path

import yfinance as yf
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

if os.getenv("VERCEL"):  # serverless filesystem is read-only except /tmp
    yf.set_tz_cache_location("/tmp/yf-cache")

app = FastAPI(title="Orvane market data")
@app.middleware("http")
async def no_store(request, call_next):
    resp = await call_next(request)
    if request.url.path.startswith("/api/"):
        resp.headers["Cache-Control"] = "no-store"  # prices must never come from a CDN/browser cache
    return resp


app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"])

_cache: dict[str, tuple[float, object]] = {}


def cached(key: str, ttl: float, fn):
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    val = fn()
    _cache[key] = (time.time(), val)
    return val


def num(v):
    try:
        f = float(v)
        return None if math.isnan(f) or math.isinf(f) else f
    except (TypeError, ValueError):
        return None


def clean_symbol(s: str) -> str:
    s = s.strip().upper()
    if not s or len(s) > 20 or not all(c.isalnum() or c in "^.-=" for c in s):
        raise HTTPException(400, f"Invalid symbol: {s!r}")
    return s


def fetch_quote(sym: str) -> dict:
    t = yf.Ticker(sym)
    daily = t.history(period="5d", interval="1d", auto_adjust=False)
    if daily.empty:
        return {"symbol": sym, "error": "Keine Kursdaten verfügbar"}
    last = daily.iloc[-1]
    prev_close = num(daily["Close"].iloc[-2]) if len(daily) > 1 else None
    price = num(last["Close"])
    # Intraday bar gives a fresher price when the market is open.
    try:
        intra = t.history(period="1d", interval="1m")
        if not intra.empty:
            price = num(intra["Close"].iloc[-1]) or price
            as_of = intra.index[-1].isoformat()
        else:
            as_of = daily.index[-1].isoformat()
    except Exception:
        as_of = daily.index[-1].isoformat()
    try:
        currency = t.fast_info.get("currency") or "USD"
    except Exception:
        currency = "USD"
    change = price - prev_close if price is not None and prev_close else None
    return {
        "symbol": sym,
        "price": price,
        "prevClose": prev_close,
        "change": change,
        "changePct": (change / prev_close * 100) if change is not None else None,
        "dayHigh": num(last["High"]),
        "dayLow": num(last["Low"]),
        "volume": num(last["Volume"]),
        "currency": currency,
        "asOf": as_of,
    }


@app.get("/api/quotes")
def quotes(symbols: str = Query(..., max_length=500)):
    out = []
    for raw in symbols.split(",")[:40]:
        sym = clean_symbol(raw)
        try:
            out.append(cached(f"q:{sym}", 10, lambda: fetch_quote(sym)))
        except Exception as e:  # network / Yahoo errors stay per-symbol
            out.append({"symbol": sym, "error": f"Datenquelle nicht erreichbar ({type(e).__name__})"})
    return {"quotes": out, "fetchedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}


RANGES = {
    "1D": ("1d", "5m"), "1W": ("5d", "30m"), "1M": ("1mo", "1d"), "3M": ("3mo", "1d"),
    "6M": ("6mo", "1d"), "1Y": ("1y", "1d"), "5Y": ("5y", "1wk"),
}


@app.get("/api/history/{symbol}")
def history(symbol: str, range: str = "1M"):
    sym = clean_symbol(symbol)
    if range not in RANGES:
        raise HTTPException(400, "Unknown range")
    period, interval = RANGES[range]

    def load():
        df = yf.Ticker(sym).history(period=period, interval=interval)
        return [
            {"t": int(idx.timestamp() * 1000), "c": num(r["Close"]), "h": num(r["High"]), "l": num(r["Low"])}
            for idx, r in df.iterrows() if num(r["Close"]) is not None
        ]

    try:
        pts = cached(f"h:{sym}:{range}", 60 if range in ("1D", "1W") else 900, load)
    except Exception as e:
        raise HTTPException(502, f"Datenquelle nicht erreichbar ({type(e).__name__})")
    if not pts:
        raise HTTPException(404, "Keine historischen Daten verfügbar")
    return {"symbol": sym, "range": range, "points": pts}


@app.get("/api/search")
def search(q: str = Query(..., min_length=1, max_length=40)):
    def load():
        res = yf.Search(q, max_results=10, news_count=0).quotes
        return [
            {"symbol": r.get("symbol"), "name": r.get("shortname") or r.get("longname") or r.get("symbol"),
             "exchange": r.get("exchDisp"), "type": r.get("quoteType")}
            for r in res if r.get("symbol") and r.get("quoteType") in ("EQUITY", "ETF", "INDEX")
        ]
    try:
        return {"results": cached(f"s:{q.lower()}", 3600, load)}
    except Exception as e:
        raise HTTPException(502, f"Suche nicht verfügbar ({type(e).__name__})")


# Serve the built frontend (npm run build) from the same origin.
_HERE = Path(__file__).resolve().parent
DIST = next((d for d in (_HERE / "static", _HERE.parent / "frontend" / "dist") if (d / "index.html").exists()), None)
if DIST:
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        f = (DIST / path).resolve()
        if path and f.is_file() and DIST in f.parents:
            return FileResponse(f)
        return FileResponse(DIST / "index.html")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=os.getenv("HOST", "0.0.0.0"), port=int(os.getenv("PORT", "8000")),
                ssl_certfile=os.getenv("SSL_CERT"), ssl_keyfile=os.getenv("SSL_KEY"))
