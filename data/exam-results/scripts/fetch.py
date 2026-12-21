"""Fetch a page, download a file, or run a web search with Chrome, and save the result.

Usage:
  python fetch.py <url> [output_dir] [options]
  python fetch.py --download <url> [output_dir] [options]
  python fetch.py --search "<query>" [output_dir] [options]

A page fetch writes <output_dir>/page.html, page.txt and links.txt (one "url<TAB>text" per line),
and prints the links to PDF files.
A download writes the file under its own name, keeping the server's bytes as they are.
A search writes <output_dir>/results.txt and results.json.
The default output_dir is data/exam-results/fetched/<host>, or fetched/search_<query>.

Options:
  --proxy URL      route traffic through a proxy (http://host:port, socks5://host:port)
  --headed         show the browser window
  --channel NAME   browser channel: "chrome" (default, falls back to the bundled
                   Chromium if Chrome is not installed) or "chromium"
"""
import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import parse_qs, quote_plus, unquote, urlparse

from playwright.sync_api import Error as PlaywrightError
from playwright.sync_api import sync_playwright

SEARCH_URL = "https://html.duckduckgo.com/html/?q={}"
LAUNCH_ARGS = ["--disable-blink-features=AutomationControlled"]
FETCHED_DIR = Path(__file__).resolve().parent.parent / "fetched"
TIMEOUT_MS = 60_000


def check_url(url: str) -> str:
    parts = urlparse(url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        sys.exit(f"refusing {url!r}: only http(s) URLs are supported")
    return url


def launch(playwright, args):
    options = dict(
        headless=not args.headed,
        args=LAUNCH_ARGS,
        ignore_default_args=["--enable-automation"],
    )
    if args.proxy:
        options["proxy"] = {"server": args.proxy}
    if args.channel != "chromium":
        try:
            return playwright.chromium.launch(channel=args.channel, **options)
        except PlaywrightError:
            print(f"channel {args.channel!r} not available, using the bundled Chromium", file=sys.stderr)
    return playwright.chromium.launch(**options)


def new_context(browser):
    # Report the real browser version, without the "HeadlessChrome" tell
    user_agent = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        f"(KHTML, like Gecko) Chrome/{browser.version} Safari/537.36"
    )
    return browser.new_context(user_agent=user_agent, locale="fr-BE", accept_downloads=True)


def load(page, url: str) -> int | None:
    try:
        response = page.goto(url, wait_until="networkidle", timeout=TIMEOUT_MS)
    except PlaywrightError as error:
        if "Timeout" not in str(error):
            raise
        response = page.goto(url, wait_until="domcontentloaded", timeout=TIMEOUT_MS)
    page.wait_for_timeout(2_000)  # let late scripts render
    return response.status if response else None


def fetch(page, url: str, out_dir: Path) -> None:
    status = load(page, url)
    (out_dir / "page.html").write_text(page.content(), encoding="utf-8")
    (out_dir / "page.txt").write_text(page.inner_text("body"), encoding="utf-8")
    links = page.eval_on_selector_all(
        "a[href]",
        "anchors => anchors.map(a => ({url: a.href, text: a.innerText.trim().replace(/\\s+/g, ' ')}))",
    )
    (out_dir / "links.txt").write_text(
        "\n".join(f"{link['url']}\t{link['text']}" for link in links), encoding="utf-8"
    )
    pdf_links = [link for link in links if urlparse(link["url"]).path.lower().endswith(".pdf")]
    for link in pdf_links:
        print(f"{link['url']}\t{link['text']}")
    print(f"\n{len(links)} links, {len(pdf_links)} PDF; saved to {out_dir} (HTTP {status})")


def download(context, url: str, out_dir: Path) -> None:
    # The request shares the browser's cookies, so a page visited first can unlock the file
    response = context.request.get(url, timeout=TIMEOUT_MS)
    if not response.ok:
        sys.exit(f"download failed: HTTP {response.status} for {url}")
    file_name = Path(unquote(urlparse(url).path)).name or "download"
    target = out_dir / file_name
    target.write_bytes(response.body())
    content_type = response.headers.get("content-type", "unknown type")
    print(f"saved {target} ({target.stat().st_size} bytes, {content_type})")


def search_hits(page, query: str) -> tuple[list[dict], int | None]:
    """Return the search hits (title, url, snippet) and the HTTP status of the results page."""
    status = load(page, SEARCH_URL.format(quote_plus(query)))
    hits = page.eval_on_selector_all(
        "a.result__a",
        "anchors => anchors.map(a => ({title: a.innerText.trim(), href: a.href,"
        " snippet: (a.closest('.result')?.querySelector('.result__snippet')?.innerText || '').trim()}))",
    )
    for hit in hits:  # DuckDuckGo wraps targets in a redirect: keep the real URL
        hit["url"] = parse_qs(urlparse(hit.pop("href")).query).get("uddg", [""])[0]
    return hits, status


def search(page, query: str, out_dir: Path) -> None:
    hits, status = search_hits(page, query)
    if not hits:
        sys.exit(f"no results parsed (HTTP {status}); the search engine may be showing a challenge page")
    (out_dir / "results.json").write_text(json.dumps(hits, indent=2, ensure_ascii=False), encoding="utf-8")
    text = "\n\n".join(
        f"{rank}. {hit['title']}\n   {hit['url']}\n   {hit['snippet']}" for rank, hit in enumerate(hits, 1)
    )
    (out_dir / "results.txt").write_text(text, encoding="utf-8")
    print(text)
    print(f"\nsaved to {out_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("target", help="URL to fetch or download, or the query when --search is used")
    parser.add_argument("output_dir", nargs="?")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--search", action="store_true")
    mode.add_argument("--download", action="store_true")
    parser.add_argument("--proxy")
    parser.add_argument("--headed", action="store_true")
    parser.add_argument("--channel", default="chrome")
    args = parser.parse_args()

    if not args.search:
        check_url(args.target)

    if args.output_dir:
        out_dir = Path(args.output_dir)
    elif args.search:
        out_dir = FETCHED_DIR / ("search_" + re.sub(r"\W+", "_", args.target)[:40].strip("_"))
    else:
        out_dir = FETCHED_DIR / urlparse(args.target).netloc.replace(":", "_")
    out_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = launch(playwright, args)
        context = new_context(browser)
        try:
            if args.download:
                download(context, args.target, out_dir)
            elif args.search:
                search(context.new_page(), args.target, out_dir)
            else:
                fetch(context.new_page(), args.target, out_dir)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
