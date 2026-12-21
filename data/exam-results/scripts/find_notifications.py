"""Look for the CESS P results notification of one or more sessions, in every source we know.

Usage:
  python find_notifications.py <session> [<session> ...] [--skip SOURCE ...] [fetch options]

A session is written as in the notification file names: 2023-2024-1.

Sources, in order (each can be skipped with --skip):
  live      the official folder on jurys.cfwb.be, under every file name pattern seen so far
  wayback   the Wayback Machine index: every archived jurys.cfwb.be URL holding the session
  crawl     the Common Crawl indexes of the two years after the session started: same filter
  search    DuckDuckGo searches with operators (site:, inurl:, filetype:, quoted phrases)

Writes data/exam-results/fetched/find-<session>/report.txt, with every candidate URL,
and downloads every PDF found on the live site to data/exam-results/fetched/downloads/.
Fetch options (--proxy, --headed, --channel) are the same as in fetch.py.
"""
import argparse
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import quote

from fetch import FETCHED_DIR, TIMEOUT_MS, download, launch, new_context, search_hits
from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import sync_playwright

SITE = "jurys.cfwb.be"
LIVE_FOLDER = f"https://{SITE}/fileadmin/sites/jurys/secondaire/uploads/BDD_document/Publication_des_resultats/CESS/CESS_P/"
# File names seen on the site so far, {session} being 2025-2026-1
LIVE_NAMES = [
    "CESS-P-{session}-Notification-des-resultats.pdf",
    "CESS_P_-_{session}-_Notification_des_resultats.pdf",
    "CESS_P_-_{session}_-_Notification_des_resultats.pdf",
    "CESS_P_-_{session}_Notification_des_resultats.pdf",
    "CESS_P_{session}_Notification_des_resultats.pdf",
]
WAYBACK_INDEX = "https://web.archive.org/cdx/search/cdx"
CRAWL_LIST = "https://index.commoncrawl.org/collinfo.json"
SEARCH_QUERIES = [
    "CESS P {label} notification des résultats",
    '"CESS P" "{label}" "notification des résultats"',
    '"CESS-P-{session}"',
    '"CESS_P" "{session}" filetype:pdf',
    'site:{site} "{session}" résultats',
    'site:{site} inurl:ressource "{session}"',
    '"notification des résultats" "CESS P" "{label}" -site:{site}',
]
RESULT_WORDS = re.compile(r"notif|r[eé]_?sultat", re.IGNORECASE)
INDEX_ATTEMPTS = 3
INDEX_RETRY_PAUSE_S = 20
# DuckDuckGo throttles quick repeated searches (HTTP 202, no hits)
SEARCH_PAUSE_S = 15
SESSION_FORMAT = re.compile(r"^(\d{4})-(\d{4})-[12]$")


def get_text(context, url: str) -> str | None:
    """Return the body of url, retrying when the server is temporarily unavailable; None on failure."""
    for attempt in range(1, INDEX_ATTEMPTS + 1):
        try:
            response = context.request.get(url, timeout=TIMEOUT_MS)
        except PlaywrightError as error:
            print(f"  request failed ({error.message.splitlines()[0]})", file=sys.stderr)
            response = None
        if response is not None and response.ok:
            return response.text()
        if response is not None and response.status not in (429, 502, 503, 504):
            print(f"  HTTP {response.status} for {url}", file=sys.stderr)
            return None
        if attempt < INDEX_ATTEMPTS:
            time.sleep(INDEX_RETRY_PAUSE_S)
    print(f"  gave up after {INDEX_ATTEMPTS} attempts: {url}", file=sys.stderr)
    return None


def check_live(context, session: str) -> list[str]:
    found = []
    for name in LIVE_NAMES:
        url = LIVE_FOLDER + name.format(session=session)
        response = context.request.head(url, timeout=TIMEOUT_MS)
        print(f"  {response.status} {url}")
        if response.ok:
            found.append(url)
            download(context, url, FETCHED_DIR / "downloads")
    return found


def search_wayback(context, session: str) -> list[str]:
    url = (
        f"{WAYBACK_INDEX}?url={SITE}&matchType=domain&collapse=urlkey&output=json"
        f"&filter=original:.*{quote(session)}.*"
    )
    text = get_text(context, url)
    if not text or not text.strip():
        return []
    rows = json.loads(text)[1:]  # the first row holds the column names
    # Columns: urlkey, timestamp, original, mimetype, statuscode, digest, length
    return [f"https://web.archive.org/web/{row[1]}id_/{row[2]}  ({row[3]}, HTTP {row[4]})" for row in rows]


def search_common_crawl(context, session: str) -> list[str]:
    text = get_text(context, CRAWL_LIST)
    if not text:
        return []
    first_year = int(SESSION_FORMAT.match(session).group(1))
    years = (str(first_year + 1), str(first_year + 2))
    crawl_ids = [crawl["id"] for crawl in json.loads(text) if crawl["id"].split("-")[2] in years]
    found = []
    for crawl_id in crawl_ids:
        url = (
            f"https://index.commoncrawl.org/{crawl_id}-index?url={SITE}&matchType=domain&output=json"
            f"&filter=~url:.*{quote(session)}.*"
        )
        text = get_text(context, url)
        records = [json.loads(line) for line in (text or "").splitlines() if line.startswith("{")]
        print(f"  {crawl_id}: {len(records)} captures", flush=True)
        found += [f"{record['url']}  ({crawl_id}, {record.get('mime', '?')}, HTTP {record.get('status', '?')})"
                  for record in records]
    return found


def search_web(context, session: str) -> list[str]:
    label = session[:9] + "/" + session[10:]  # 2023-2024-1 -> 2023-2024/1
    page = context.new_page()
    found = []
    for index, template in enumerate(SEARCH_QUERIES):
        if index:
            time.sleep(SEARCH_PAUSE_S)
        query = template.format(session=session, label=label, site=SITE)
        hits, status = search_hits(page, query)
        throttled = " (throttled?)" if status == 202 else ""
        print(f"  {len(hits)} hits (HTTP {status}){throttled}: {query}", flush=True)
        found += [f"{hit['url']}  [{query}]\n      {hit['title']}" for hit in hits]
    return found


SOURCES = {
    "live": check_live,
    "wayback": search_wayback,
    "crawl": search_common_crawl,
    "search": search_web,
}


def write_report(session: str, results: dict[str, list[str]]) -> None:
    out_dir = FETCHED_DIR / f"find-{session}"
    out_dir.mkdir(parents=True, exist_ok=True)
    lines = []
    for source, candidates in results.items():
        likely = [candidate for candidate in candidates if RESULT_WORDS.search(candidate)]
        lines.append(f"## {source}: {len(candidates)} candidates, {len(likely)} mention results")
        lines += [f"* {candidate}" for candidate in likely]
        lines += [f"  {candidate}" for candidate in candidates if candidate not in likely]
        lines.append("")
    report = out_dir / "report.txt"
    report.write_text("\n".join(lines), encoding="utf-8")
    print(f"report: {report}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("sessions", nargs="+")
    parser.add_argument("--skip", nargs="*", default=[], choices=SOURCES)
    parser.add_argument("--proxy")
    parser.add_argument("--headed", action="store_true")
    parser.add_argument("--channel", default="chrome")
    args = parser.parse_args()
    for session in args.sessions:
        if not SESSION_FORMAT.match(session):
            parser.error(f"{session!r} is not a session such as 2023-2024-1")

    with sync_playwright() as playwright:
        browser = launch(playwright, args)
        context = new_context(browser)
        try:
            for session in args.sessions:
                print(f"# {session}")
                results = {}
                for source, finder in SOURCES.items():
                    if source in args.skip:
                        continue
                    print(f"- {source}")
                    results[source] = finder(context, session)
                write_report(session, results)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
