#!/usr/bin/env python3
"""Download and parse official daily college timetable PDFs into JSON.

The Worker consumes the generated JSON; PDF parsing stays in GitHub Actions
so the Cloudflare Worker does not spend CPU time parsing documents.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import subprocess
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from zoneinfo import ZoneInfo

GROUP_CODES = {
    "100","101","102","103","106","107","110","112","120","121","140","160","161",
    "200","201","202","203","204","206","207","210","212","220","221","230","260","270",
    "300","301","302","303","304","306","307","310","320","321","340","350","360","361","370",
    "400","401","402","403","404","405","440","460","461","462",
}
TIME_RE = re.compile(r"(\d{1,2})\s*занятие\s+(\d{1,2})[.:](\d{2})\s*[—–-]\s*(\d{1,2})[.:](\d{2})", re.I)
ROOM_RE = re.compile(r"^(?:\d{2,4}(?:/\d{1,2})?|спортзал|зал)$", re.I)
SPACE_RE = re.compile(r"\s+")


def local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def node_words(line: ET.Element) -> list[dict]:
    result = []
    for node in line.iter():
        if local_name(node.tag) != "word":
            continue
        text = (node.text or "").strip()
        if not text:
            continue
        try:
            x1 = float(node.attrib["xMin"])
            x2 = float(node.attrib["xMax"])
            y1 = float(node.attrib["yMin"])
            y2 = float(node.attrib["yMax"])
        except (KeyError, ValueError):
            continue
        result.append({"text": text, "x": (x1 + x2) / 2, "y": (y1 + y2) / 2})
    return result


def parse_bells(pdf_path: Path) -> dict:
    proc = subprocess.run(
        ["pdftotext", "-bbox-layout", str(pdf_path), "-"],
        check=True, capture_output=True, text=True,
    )
    all_text = " ".join((node.text or "") for node in ET.fromstring(proc.stdout).iter() if local_name(node.tag) == "word")
    bells = {}
    for match in TIME_RE.finditer(all_text):
        lesson_no = int(match.group(1))
        bells[str(lesson_no)] = {
            "startTime": f"{int(match.group(2)):02d}:{match.group(3)}",
            "endTime": f"{int(match.group(4)):02d}:{match.group(5)}",
        }
    if not bells:
        print(f"Bell PDF has no text layer: {pdf_path.name}; daily PDF times will be used.", file=sys.stderr)
    return bells


def parse_pdf(pdf_path: Path, date_key: str, source_url: str, fallback_bells: dict | None = None) -> dict:
    proc = subprocess.run(
        ["pdftotext", "-bbox-layout", str(pdf_path), "-"],
        check=True, capture_output=True, text=True,
    )
    root = ET.fromstring(proc.stdout)
    all_text = " ".join((node.text or "") for node in root.iter() if local_name(node.tag) == "word")

    bells = {}
    for match in TIME_RE.finditer(all_text):
        lesson_no = int(match.group(1))
        start = f"{int(match.group(2)):02d}:{match.group(3)}"
        end = f"{int(match.group(4)):02d}:{match.group(5)}"
        bells[str(lesson_no)] = {"startTime": start, "endTime": end}

    bells = {**(fallback_bells or {}), **bells}

    groups: dict[str, list[dict]] = {}
    for page in [node for node in root.iter() if local_name(node.tag) == "page"]:
        page_words = []
        for node in page.iter():
            if local_name(node.tag) != "word":
                continue
            text = (node.text or "").strip()
            if not text:
                continue
            try:
                x1, x2 = float(node.attrib["xMin"]), float(node.attrib["xMax"])
                y1, y2 = float(node.attrib["yMin"]), float(node.attrib["yMax"])
            except (KeyError, ValueError):
                continue
            page_words.append({"text": text, "x": (x1 + x2) / 2, "x1": x1, "x2": x2, "y": (y1 + y2) / 2})

        # Poppler may emit each PDF word as its own XHTML line. Rebuild visual
        # rows by their y-coordinate so columns remain aligned.
        clusters = []
        for word in sorted(page_words, key=lambda item: (item["y"], item["x"])):
            if not clusters or abs(word["y"] - clusters[-1]["y"]) > 1.2:
                clusters.append({"y": word["y"], "words": [word]})
            else:
                cluster = clusters[-1]
                cluster["words"].append(word)
                cluster["y"] = sum(item["y"] for item in cluster["words"]) / len(cluster["words"])

        header_rows = []
        for cluster_index, cluster in enumerate(clusters):
            codes = [word for word in cluster["words"] if word["text"] in GROUP_CODES]
            if len(codes) >= 4:
                header_rows.append((cluster_index, cluster["y"], codes))

        for header_index, (cluster_index, header_y, codes) in enumerate(header_rows):
            codes = sorted(codes, key=lambda word: word["x"])
            columns = []
            seen = set()
            for word in codes:
                if word["text"] not in seen:
                    columns.append(word)
                    seen.add(word["text"])
            if len(columns) < 3:
                continue
            for group_word in columns:
                groups.setdefault(group_word["text"], [])
            centers = [word["x"] for word in columns]
            boundaries = [float("-inf")]
            # PDF cell text can extend beyond the geometric midpoint (for example a room code at the end of the previous cell).
            # Bias each split slightly toward the next heading to keep trailing room codes with their own group.
            boundaries.extend(centers[i] + (centers[i + 1] - centers[i]) * 0.58 for i in range(len(centers) - 1))
            boundaries.append(float("inf"))
            section_end_y = header_rows[header_index + 1][1] if header_index + 1 < len(header_rows) else float("inf")

            for cluster in clusters[cluster_index + 1:]:
                if cluster["y"] >= section_end_y:
                    break
                words = sorted(cluster["words"], key=lambda word: word["x"])
                lesson_word = next(
                    (word for word in words
                     if re.fullmatch(r"[1-9]", word["text"]) and word["x"] < centers[0] - 25),
                    None,
                )
                if not lesson_word:
                    continue
                lesson_no = int(lesson_word["text"])
                for column_index, group_word in enumerate(columns):
                    left, right = boundaries[column_index], boundaries[column_index + 1]
                    cell_words = [
                        word for word in words
                        if left <= word["x"] < right
                        and word is not lesson_word
                        # Room labels are short and can visually spill into a neighbour column.
                        # Keep them only when their full bounding box belongs to this column.
                        and (not ROOM_RE.fullmatch(word["text"]) or (word["x1"] >= left and word["x2"] <= right))
                    ]
                    cell_text = SPACE_RE.sub(" ", " ".join(word["text"] for word in cell_words)).strip(" -–—|")
                    if not cell_text:
                        continue
                    tokens = cell_text.split()
                    room = None
                    if tokens and ROOM_RE.fullmatch(tokens[-1]):
                        room = tokens.pop()
                    subject = " ".join(tokens).strip(" -–—|")
                    if not subject:
                        subject = cell_text
                        room = None
                    item = {
                        "number": lesson_no,
                        "subject": subject[:240],
                        "room": room,
                        "startTime": bells.get(str(lesson_no), {}).get("startTime"),
                        "endTime": bells.get(str(lesson_no), {}).get("endTime"),
                    }
                    group_code = group_word["text"]
                    existing = groups.setdefault(group_code, [])
                    if not any(x["number"] == lesson_no for x in existing):
                        existing.append(item)

    for lessons in groups.values():
        lessons.sort(key=lambda item: item["number"])
    if not groups or not any(groups.values()):
        raise ValueError(f"No lesson rows could be extracted from {pdf_path.name}")

    return {
        "date": date_key,
        "source": source_url,
        "bells": bells,
        "groups": groups,
    }


def download_daily_pdf(date: dt.date, base_url: str, destination: Path) -> str | None:
    relative = f"{date.day:02d}_{date.month:02d}_{date.year % 100:02d}.pdf"
    url = f"{base_url.rstrip('/')}/{date.year}/{date.month:02d}/{relative}"
    request = urllib.request.Request(url, headers={"User-Agent": "IstiS-DiaryBot-timetable/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            payload = response.read()
        if not payload.startswith(b"%PDF"):
            return None
        destination.write_bytes(payload)
        return url
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
        return None


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", action="append", default=[], help="DATE=PDF_PATH; repeatable")
    parser.add_argument("--fetch-days", type=int, default=0, help="Try official daily PDFs from today through N days ahead")
    parser.add_argument("--output", required=True)
    parser.add_argument("--bell-pdf", help="Official bell schedule PDF used when a daily file omits lesson times")
    parser.add_argument("--base-url", default="https://www.kistis.susu.ru/images/news")
    args = parser.parse_args()

    fallback_bells = parse_bells(Path(args.bell_pdf)) if args.bell_pdf else {}
    pdf_entries: list[tuple[str, Path, str]] = []
    for entry in args.input:
        date_key, file_name = entry.split("=", 1)
        pdf_path = Path(file_name)
        source = f"{args.base_url.rstrip('/')}/{date_key[:4]}/{date_key[5:7]}/{dt.date.fromisoformat(date_key).strftime('%d_%m_%y')}.pdf"
        pdf_entries.append((date_key, pdf_path, source))

    if args.fetch_days:
        today = dt.datetime.now(ZoneInfo("Asia/Yekaterinburg")).date()
        known_dates = {date_key for date_key, _, _ in pdf_entries}
        for offset in range(max(1, args.fetch_days + 1)):
            day = today + dt.timedelta(days=offset)
            key = day.isoformat()
            if key in known_dates:
                continue
            temp = Path("/tmp") / f"istis-timetable-{key}.pdf"
            source = download_daily_pdf(day, args.base_url, temp)
            if source:
                pdf_entries.append((key, temp, source))
                known_dates.add(key)

    if not pdf_entries:
        raise SystemExit("No official daily timetable PDFs were found.")

    # Daily PDFs sometimes include the bell table and sometimes omit it.
    # Find a text-bearing daily document once, then apply those official times
    # to every date in this batch.
    if not fallback_bells:
        for _, pdf_path, _ in pdf_entries:
            try:
                fallback_bells = parse_bells(pdf_path)
            except Exception as error:
                print(f"Could not read bell times from {pdf_path.name}: {error}", file=sys.stderr)
            if fallback_bells:
                break

    days = {}
    for date_key, pdf_path, source in pdf_entries:
        try:
            days[date_key] = parse_pdf(pdf_path, date_key, source, fallback_bells)
        except Exception as error:
            print(f"Could not parse {source}: {error}", file=sys.stderr)

    if not days:
        raise SystemExit("No official daily timetable PDFs were found.")

    result = {
        "schemaVersion": 1,
        "timezone": "Asia/Yekaterinburg",
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "days": dict(sorted(days.items())),
    }
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "output": str(output),
        "dates": list(result["days"]),
        "groupsPerDate": {key: len(value["groups"]) for key, value in result["days"].items()},
        "groupCodes": {key: sorted(value["groups"]) for key, value in result["days"].items()},
        "lessonsFor220": {key: len(value["groups"].get("220", [])) for key, value in result["days"].items()},
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
