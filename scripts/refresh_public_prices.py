"""Refresh only approved studies in the Pages copy. Never write an exchange-wide feed."""
from collections import Counter
from datetime import datetime, timedelta, date
from time import monotonic
import json
import math
from pathlib import Path
import re
import sys
from urllib.request import urlopen

from update_market_data import IST, SOURCE, fetch

PUBLIC_URL = 'https://captainiq.github.io/Company_Analysis/public-data.json'


def nse_symbol(text):
    ticker = text.strip().upper().removeprefix('NSE:').removesuffix('.NS')
    if re.fullmatch(r'[A-Z0-9&._-]+', ticker) and not (
        ticker.endswith('.BO') or re.fullmatch(r'[0-9]{6}', ticker)
    ):
        return 'NSE:' + ticker
    return None


def eligible(data):
    if data.get('format') != 'panapetty-vftc-public-v2':
        return {}
    rows = data['watchlist']
    symbols = [nse_symbol(r['ticker']) for r in rows]
    counts = Counter(symbols)
    return {
        symbol: (row, study)
        for symbol, row, study in zip(symbols, rows, data['details'], strict=True)
        if symbol and counts[symbol] == 1 and row['progress'] == 7
        and study.get('coverage', 'Published') == 'Published'
        and study['ticker'] == row['ticker'] and study['company'] == row['company']
    }


def positive(number):
    return type(number) in (int, float) and math.isfinite(number) and number > 0


def valid_quote(q, latest):
    if not isinstance(q, dict) or not positive(q.get('close')) or not positive(q.get('capCr')):
        return False
    try:
        day = date.fromisoformat(q['date'])
        return day.isoformat() == q['date'] and day <= latest
    except (ValueError, TypeError, KeyError):
        return False


def last_deployment():
    # Only the already published exchange fields are eligible for fallback.
    # Never import a company, note, estimate or model from the previous release.
    try:
        with urlopen(PUBLIC_URL, timeout=10) as res:
            return eligible(json.loads(res.read(8_000_000)))
    except Exception as exc:
        print(f'Previous public close unavailable ({type(exc).__name__}).')
        return {}


def refresh(data, previous, report, latest):
    changed = []
    for symbol, (row, study) in eligible(data).items():
        q = None
        if symbol in previous:
            _, old = previous[symbol]
            saved = old.get('marketQuote')
            if (old.get('company') == study['company'] and valid_quote(saved, latest)
                    and saved.get('symbol') == symbol and saved.get('source') == SOURCE
                    and saved['date'] == old.get('asOf')):
                q = saved
        if report and report.get('source') == SOURCE:
            fresh = report['quotes'].get(symbol)
            if (valid_quote(fresh, latest) and fresh['date'] == report.get('reportDate')
                    and (not q or fresh['date'] >= q['date'])):
                q = fresh
        if not q or (study['asOf'] and q['date'] < study['asOf']):
            continue
        price, cap = q['close'], q['capCr']
        # Construct a new allow-listed object. No raw rows or symbol lists go to Pages.
        public = dict(symbol=symbol, date=q['date'], source=SOURCE, close=price, capCr=cap)
        study.update(price=str(price), asOf=q['date'], cap=str(cap), marketQuote=public)
        fair = row['fair']
        row['mos'] = (1 - price / fair) * 100 if positive(fair) else None
        row['upside'] = (fair / price - 1) * 100 if positive(fair) else None
        changed.append(q['date'])
    return changed


def main(path):
    data = json.loads(path.read_text(encoding='utf-8'))
    if not eligible(data):
        return
    now = datetime.now(IST)
    latest = now.date() if (now.hour, now.minute) >= (15, 30) else now.date() - timedelta(days=1)
    previous = last_deployment()
    report = None
    deadline = monotonic() + 80
    for offset in range(8):
        if monotonic() > deadline:
            break
        day = latest - timedelta(days=offset)
        report = fetch(day)
        if report:
            break
    if not report:
        print('::warning::No recent NSE report. Keeping the last available dated prices.')
    dates = refresh(data, previous, report, latest)
    if dates:
        path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2), encoding='utf-8')
    print('Public closing dates:', dict(Counter(dates)))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
