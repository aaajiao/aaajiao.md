"""Check the local media archive without contacting any external service."""

import hashlib
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unicodedata
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "docs/media"
SKILL = ROOT / "skills/aaajiao"
PDFINFO = shutil.which("pdfinfo")


def read(path):
    return unicodedata.normalize("NFC", path.read_text(encoding="utf-8"))


def require(ok, message):
    if not ok:
        sys.exit(f"Media check failed: {message}")


def files(folder, suffix):
    return {unicodedata.normalize("NFC", str(p.relative_to(ROOT)))
            for p in (MEDIA / folder).glob(f"*.{suffix}")}


def check_pair(pdf, text):
    scan = ROOT / pdf
    data = scan.read_bytes()
    require(data.startswith(b"%PDF-") and b"%%EOF" in data[-4096:], f"empty or invalid PDF: {pdf}")
    transcript = read(ROOT / text)
    digest = hashlib.sha256(data).hexdigest()
    require(f"<!-- PDF SHA256 {digest} -->" in transcript, f"PDF changed: {pdf}")
    links = re.findall(r"\]\(\.\./pdf/([^)]+)\)", transcript)
    require([unquote(link) for link in links] == [scan.name], f"wrong source link: {text}")
    sections = re.split(r"^## Page (\d+)\s*$", transcript.split("<!-- PDF SHA256")[0], flags=re.M)
    declared = re.search(r"· (\d+) 页 ·", sections[0])
    require(declared, f"missing page count: {text}")
    count = int(declared[1])
    require(count and sections[1::2] == [str(i + 1) for i in range(count)], f"page sequence: {text}")
    require(all(page.strip() for page in sections[2::2]), f"empty page in {text}")
    if PDFINFO:
        info = subprocess.run([PDFINFO, scan], capture_output=True, text=True)
        match = re.search(r"^Pages:\s+(\d+)", info.stdout, re.M)
        require(not info.returncode and match and int(match[1]) == count, f"PDF page count: {pdf}")
    return count


def check_online(articles, notes, texts):
    entries = read(MEDIA / "online-index.md").split("\n## ")[1:]
    require(entries, "empty online index")
    media_records = articles | notes | texts
    primary = set()
    bibliography = 0
    for entry in entries:
        title = entry.splitlines()[0]
        paths = re.findall(r"^Repo: `([^`]+)`$", entry, re.M)
        records = [path for path in paths if path in media_records]
        require(records, f"no media Markdown record: {title}")
        record = records[0]
        require(record not in primary, f"duplicate online record: {record}")
        primary.add(record)
        for path in paths:
            target = ROOT / path
            require(target.is_file() and target.stat().st_size, f"empty or missing: {path}")
        content = read(ROOT / record)
        require(content.startswith("# ") and content.partition("\n")[2].strip(),
                f"missing title or body: {record}")
        if "\n> 书目记录" in content:
            bibliography += 1
            require("未取得正文" in entry, f"unmarked bibliographic record: {record}")
    missing = (articles | notes) - primary
    require(not missing, f"not indexed: {missing}")
    print(f"{len(entries)} online entries with distinct Markdown records, "
          f"including {bibliography} bibliography-only records.")


def main():
    pdfs = files("pdf", "pdf")
    texts = files("transcripts", "md")
    articles = files("articles", "md")
    notes = files("notes", "md")
    require(pdfs and texts and articles, "expected PDFs, transcripts and articles")
    entries = read(MEDIA / "print-index.md").split("\n## ")[1:]
    pairs = []
    for entry in entries:
        paths = re.findall(r"^(?:Repo|Text): `([^`]+)`$", entry, re.M)
        require(len(paths) == 2, f"missing pair: {entry.splitlines()[0]}")
        pairs.append(paths)
    for i, expected in enumerate((pdfs, texts)):
        actual = {pair[i] for pair in pairs}
        require(len(pairs) == len(actual), "duplicate PDF or transcript in print index")
        require(actual == expected, f"index and directory differ: {actual ^ expected}")
    pages = sum(check_pair(*pair) for pair in pairs)

    check_online(articles, notes, texts)
    for doc in SKILL.rglob("*.md"):
        content = read(doc)
        for path in re.findall(r"`(docs/[^`]+)`", content):
            require((ROOT / path).exists(), f"broken {doc.name} reference: {path}")
        for path, number in re.findall(r"/blob/main/(docs/[^)#]+)(?:#page-(\d+))?\)", content):
            target = ROOT / unquote(path)
            require(target.is_file(), f"broken guide link: {path}")
            if number:
                require(f"## Page {number}\n" in read(target), f"missing page {number}: {path}")
    for doc in MEDIA.rglob("*.md"):
        content = read(doc)
        require(not re.search(r"[?&](?:pass_ticket|uin|key)=", content), f"sharing parameter: {doc}")
        for path in re.findall(r"\]\(((?:\.\.?/|articles/|pdf/|notes/|transcripts/)[^)]+)\)", content):
            require((doc.parent / unquote(path.split("#")[0])).exists(), f"broken link: {doc.name} -> {path}")
    print(f"{len(pairs)} PDF/Markdown pairs, {pages} pages, {len(articles)} web records, {len(notes)} notes.")
    if not PDFINFO:
        print("Poppler missing. Checked declared page counts only.", file=sys.stderr)


if __name__ == "__main__":
    main()
