#!/usr/bin/env python3
"""Fetch live YouTube RSS feeds for Destins Cachés and write destinscaches/data/feed.json."""
from __future__ import annotations
import json
import pathlib
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_FILE = REPO_ROOT / "destinscaches" / "data" / "feed.json"

FEEDS = {
    "series": "https://www.youtube.com/feeds/videos.xml?playlist_id=PLeL4mULZs6eo",
    "cycle": "https://www.youtube.com/feeds/videos.xml?playlist_id=PLGkScr2qFnWo",
    "channel": "https://www.youtube.com/feeds/videos.xml?channel_id=UCmTvxlHy9bHdKs8RKVGSavQ",
}

NS = {
    "a": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "m": "http://search.yahoo.com/mrss/",
}

def clean_summary(raw: str) -> str:
    if not raw:
        return ""
    lines = [ln.strip() for ln in raw.splitlines() if ln.strip()]
    # Skip promo/link lines and pick the first 1-2 narrative French sentences
    kept = []
    for ln in lines:
        low = ln.lower()
        if low.startswith(("http", "—", "►", "▶", "🔔", "abonne", "rejoignez", "00:", "chapitre")):
            continue
        kept.append(ln)
        if len(" ".join(kept)) > 175:
            break
    text = " ".join(kept)
    if len(text) > 220:
        text = text[:217].rsplit(" ", 1)[0] + "…"
    return text

def fetch_feed(url: str) -> list[dict]:
    req = urllib.request.Request(url, headers={"User-Agent": "DestinsCachesSiteBot/1.0"})
    raw = urllib.request.urlopen(req, timeout=15).read()
    root = ET.fromstring(raw)
    items = []
    for entry in root.findall("a:entry", NS):
        vid_el = entry.find("yt:videoId", NS)
        title_el = entry.find("a:title", NS)
        pub_el = entry.find("a:published", NS)
        group = entry.find("m:group", NS)
        desc_el = group.find("m:description", NS) if group is not None else None
        if vid_el is None or title_el is None:
            continue
        vid = (vid_el.text or "").strip()
        title = (title_el.text or "").strip()
        published = (pub_el.text or "")[:10] if pub_el is not None else ""
        summary = clean_summary(desc_el.text if desc_el is not None and desc_el.text else "")
        items.append({
            "id": vid,
            "title": title,
            "published": published,
            "summary": summary,
            "url": f"https://www.youtube.com/watch?v={vid}",
            "thumb_max": f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg",
            "thumb_hq": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
        })
    return items

def main() -> None:
    dossiers = sorted(fetch_feed(FEEDS["series"]), key=lambda x: x["published"], reverse=True)
    cycle = sorted(fetch_feed(FEEDS["cycle"]), key=lambda x: x["published"], reverse=True)
    channel = sorted(fetch_feed(FEEDS["channel"]), key=lambda x: x["published"], reverse=True)
    payload = {
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "channel_id": "UCmTvxlHy9bHdKs8RKVGSavQ",
        "handle": "@DestinsCachesDocs",
        "rss": FEEDS,
        "dossiers": dossiers,
        "cycle": cycle,
        "channel": channel,
    }
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_FILE}: dossiers={len(payload['dossiers'])}, cycle={len(payload['cycle'])}, channel={len(payload['channel'])}")

if __name__ == "__main__":
    main()
