import hashlib
import json
import os
import re
import secrets
import sqlite3
import tempfile
import time
import unicodedata
from contextlib import closing
from functools import lru_cache
from http import HTTPStatus
from pathlib import Path
from threading import Lock
from urllib.parse import parse_qs, urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
PACKAGED = (ROOT / "public").is_dir()
PUBLIC_DIR = ROOT / "public" if PACKAGED else ROOT.parent
DEFAULT_DB = ROOT / "data" / "twins.db" if PACKAGED else Path(tempfile.gettempdir()) / "twin-match-local-test" / "twins.db"
DB_PATH = Path(os.environ.get("TWIN_MATCH_DB", str(DEFAULT_DB)))
TTL_MS = 60 * 86400 * 1000
MAX_BODY = 20000
CARD_LIMIT = 200000
CARD_STORAGE_LIMIT = 96 * 1024 * 1024
ACTIVITY_BUCKET_MS = 15 * 60 * 1000
ACTIVITY_TTL_MS = 7 * 86400 * 1000
STATIC = {
    "/": ("index.html", "text/html"),
    "/index.html": ("index.html", "text/html"),
    "/app.js": ("app.js", "text/javascript"),
    "/flags.png": ("flags.png", "image/png"),
    "/smokey-fluid.js": ("smokey-fluid.js", "text/javascript"),
    "/artists.json": ("artists.json", "application/json"),
}
SECURITY_HEADERS = [
    ("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'"),
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "no-referrer"),
    ("Permissions-Policy", "geolocation=(), microphone=(), camera=()"),
    ("X-Frame-Options", "DENY"),
]
# Bounded, per-process limits.
limits = {}
limits_lock = Lock()
last_sweep = 0
music_cache = {}
music_lock = Lock()
music_request_at = float("-inf")


def rate_limited(ip, route, maximum, seconds):
    global last_sweep
    now = time.monotonic()
    key = (ip, route)
    with limits_lock:
        if now - last_sweep >= 60 or len(limits) >= 10000:
            expired = [key for key, (_, end) in limits.items() if end <= now]
            for old_key in expired:
                del limits[old_key]
            last_sweep = now
        count, end = limits.get(key, (0, 0))
        if end <= now:
            count, end = 0, now + seconds
        if count >= maximum or (key not in limits and len(limits) >= 10000):
            return True
        limits[key] = (count + 1, end)
        return False


def initialize():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB_PATH)) as db, db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS p (
                id TEXT PRIMARY KEY, th TEXT UNIQUE, nick TEXT, country TEXT,
                me TEXT, tw TEXT, twc TEXT, contact TEXT, exp INTEGER
            );
            CREATE TABLE IF NOT EXISTS c (a TEXT, b TEXT, PRIMARY KEY (a, b));
            CREATE TABLE IF NOT EXISTS alert_email (owner TEXT PRIMARY KEY, address TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS screenshot (owner TEXT PRIMARY KEY, jpeg BLOB NOT NULL);
            CREATE TABLE IF NOT EXISTS activity (
                bucket INTEGER, kind TEXT, total INTEGER NOT NULL, PRIMARY KEY (bucket, kind)
            );
            CREATE INDEX IF NOT EXISTS p_exp ON p (exp);
            CREATE INDEX IF NOT EXISTS c_recipient ON c (b);
        """)


def normalize(value):
    if not isinstance(value, str):
        return ""
    decomposed = unicodedata.normalize("NFKD", value)
    unmarked = "".join(ch for ch in decomposed if not unicodedata.category(ch).startswith("M"))
    words = "".join(ch if ch.isalnum() else " " for ch in unmarked.lower())
    return " ".join(words.split())[:80]


def normalize_country(value):
    name = normalize(value)
    aliases = {
        "us": "united states", "usa": "united states", "united states of america": "united states",
        "uk": "united kingdom", "gb": "united kingdom", "great britain": "united kingdom",
    }
    return aliases.get(name, name)


def clean(value, length):
    if not isinstance(value, str):
        return ""
    return re.sub(r"[\x00-\x1f<>]", "", value).strip()[:length]


def details(data, prefix):
    items = []
    for suffix in ("Artists", "Tracks"):
        field = data.get(prefix + suffix, [])
        if not isinstance(field, list):
            raise ValueError("Expected a list of artists or tracks.")
        items.extend(field[:30 - len(items)])
    clues = list(filter(None, map(normalize, items)))
    for suffix in ("City", "Age", "Sign", "Listen", "Year"):
        value = normalize(data.get(prefix + suffix))
        if value:
            clues.append(suffix.lower() + "|" + value)
    return list(dict.fromkeys(clues))


def add_join_month(clues, data, prefix):
    month = normalize(data.get(prefix + "Month"))
    year = normalize(data.get(prefix + "Year"))
    if month and year:
        clues.append(f"month|{year} {month}")


def connection_clues(data):
    clues = []
    hop = sorted(normalize(data.get(field)) for field in ("hopFrom", "hopTo"))
    if all(hop):
        clues.append("card|hop|" + "|".join(hop))
    for field in ("sharedGenre", "sharedArtists", "sharedPlays", "sharedAge"):
        value = normalize(data.get(field))
        if value:
            clues.append(f"card|{field}|{value}")
    return clues


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def score_in_direction(profile, candidate):
    clues = json.loads(profile["tw"])
    taste = set(json.loads(candidate["me"]))
    agreements = sum(clue in taste for clue in clues)
    fraction = agreements / len(clues) if clues else 0
    if profile["twc"] and candidate["country"]:
        same_country = profile["twc"] == candidate["country"]
        return 0.7 * fraction + 0.3 * same_country, agreements + same_country
    return fraction, agreements


def shared_song_agrees(profile, candidate):
    own = (clue for clue in json.loads(profile["me"]) if clue.startswith("shared|"))
    other = set(json.loads(candidate["me"]))
    return any(clue in other for clue in own)


def shared_card_agrees(profile, candidate):
    own = {clue for clue in json.loads(profile["me"]) if clue.startswith("card|")}
    other = set(json.loads(candidate["me"]))
    overlap = own & other
    return len(overlap) >= 2 or any(clue.startswith("card|hop|") for clue in overlap)


def match_evidence(profile, candidate):
    forward, forward_count = score_in_direction(profile, candidate)
    reverse, reverse_count = score_in_direction(candidate, profile)
    score = min(forward, reverse)
    shared_song = shared_song_agrees(profile, candidate)
    shared_card = shared_card_agrees(profile, candidate)
    if score >= 0.5 and (shared_song or shared_card):
        score += 0.2 * (1 - score)
    strong = score >= 0.8 and (min(forward_count, reverse_count) >= 2 or shared_song or shared_card)
    return score, strong, shared_song, shared_card, (forward_count, reverse_count)


def json_body(environ):
    length = int(environ.get("CONTENT_LENGTH") or 0)
    if length < 1 or length > MAX_BODY:
        raise ValueError("Invalid request size.")
    data = json.loads(environ["wsgi.input"].read(length))
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")
    return data


def remove_profile(db, profile_id):
    db.execute("DELETE FROM alert_email WHERE owner = ?", (profile_id,))
    db.execute("DELETE FROM screenshot WHERE owner = ?", (profile_id,))
    db.execute("DELETE FROM c WHERE a = ? OR b = ?", (profile_id, profile_id))
    db.execute("DELETE FROM p WHERE id = ?", (profile_id,))


def record_activity(db, kind, now):
    bucket = now - now % ACTIVITY_BUCKET_MS
    db.execute(
        """INSERT INTO activity VALUES (?, ?, 1)
           ON CONFLICT(bucket, kind) DO UPDATE SET total = total + 1""",
        (bucket, kind),
    )
    db.execute("DELETE FROM activity WHERE bucket < ?", (now - ACTIVITY_TTL_MS,))


def profile_stats(db, now):
    count = db.execute("SELECT count(*) FROM p WHERE exp > ?", (now,)).fetchone()[0]
    events = db.execute(
        "SELECT bucket, kind, total FROM activity WHERE bucket >= ? ORDER BY bucket DESC, kind LIMIT 12",
        (now - ACTIVITY_TTL_MS,),
    )
    cutoff = now - now % ACTIVITY_BUCKET_MS - 86400 * 1000 + ACTIVITY_BUCKET_MS
    daily = {"search": 0, "connection": 0}
    for row in db.execute("SELECT kind, sum(total) AS total FROM activity WHERE bucket >= ? GROUP BY kind", (cutoff,)):
        daily[row["kind"]] = row["total"]
    return 200, {"count": count, "activity": [dict(event) for event in events], "activity24h": daily,
                 "demo": os.environ.get("TWIN_MATCH_DEMO") == "1"}


def read_screenshot(environ):
    length = int(environ.get("CONTENT_LENGTH") or 0)
    if environ.get("CONTENT_TYPE") != "image/jpeg" or not 0 < length <= CARD_LIMIT:
        return None
    data = environ["wsgi.input"].read(length)
    if len(data) != length or not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
        return None
    offset = 2
    while offset + 4 <= length and data[offset] == 255:
        marker = data[offset + 1]
        segment = int.from_bytes(data[offset + 2:offset + 4], "big")
        if segment < 2 or offset + 2 + segment > length:
            break
        if marker in (192, 193, 194) and segment >= 8:
            height = int.from_bytes(data[offset + 5:offset + 7], "big")
            width = int.from_bytes(data[offset + 7:offset + 9], "big")
            return data if 0 < width <= 1280 and 0 < height <= 1280 else None
        if marker == 218:
            break
        offset += segment + 2
    return None


def screenshot_api(db, environ, route, profile, now):
    method, path = route
    own = profile["id"]
    if path == "/api/screenshot":
        if method == "DELETE":
            db.execute("DELETE FROM screenshot WHERE owner = ?", (own,))
            return 200, {"ok": True}
        if method == "PUT":
            data = read_screenshot(environ)
            if data is None:
                return 400, {"error": "Choose a valid screenshot under 200 KB after resizing."}
            used = db.execute("SELECT coalesce(sum(length(jpeg)), 0) FROM screenshot WHERE owner != ?", (own,)).fetchone()[0]
            if used + len(data) > CARD_STORAGE_LIMIT:
                return 503, {"error": "Screenshot storage is full. Your search is still available."}
            db.execute(
                "INSERT INTO screenshot VALUES (?, ?) ON CONFLICT(owner) DO UPDATE SET jpeg = excluded.jpeg",
                (own, data),
            )
            return 200, {"ok": True}
        if method != "GET":
            return 404, {"error": "Not found."}
        owner = own
    elif method == "GET":
        owner = path.removeprefix("/api/screenshot/")
        mutual = db.execute(
            """SELECT 1 FROM c AS sent JOIN c AS received
               ON sent.a = received.b AND sent.b = received.a
               JOIN p ON p.id = sent.b
               WHERE sent.a = ? AND sent.b = ? AND p.exp > ?""",
            (own, owner, now),
        ).fetchone()
        if not mutual:
            return 404, {"error": "Screenshot unavailable."}
    else:
        return 404, {"error": "Not found."}
    card = db.execute("SELECT jpeg FROM screenshot WHERE owner = ?", (owner,)).fetchone()
    return (200, card["jpeg"]) if card else (404, {"error": "Screenshot unavailable."})


def validate_alert_email(value):
    if not isinstance(value, str):
        return ""
    value = value.strip()
    if len(value) > 254 or not re.fullmatch(r"[^@\s<>\x00-\x1f\x7f]{1,64}@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+", value):
        return ""
    return value


def email_alert(db, profile_id, method, data):
    if method == "DELETE":
        db.execute("DELETE FROM alert_email WHERE owner = ?", (profile_id,))
        return 200, {"ok": True}
    address = validate_alert_email(data.get("email"))
    if not address:
        return 400, {"error": "Enter a valid email address."}
    db.execute("INSERT INTO alert_email VALUES (?, ?) ON CONFLICT(owner) DO UPDATE SET address = excluded.address",
               (profile_id, address))
    return 200, {"ok": True}


def create_profile(db, data, now):
    if data.get("adult") is not True:
        return 400, {"error": "You must be 18 or older."}
    age = data.get("myAge", "")
    if age != "" and (not isinstance(age, str) or not re.fullmatch(r"[0-9]{1,3}", age) or not 18 <= int(age) <= 120):
        return 400, {"error": "Enter an age from 18 to 120, or leave it blank."}
    nickname = clean(data.get("nickname"), 30) or "Listener"
    contact = clean(data.get("contact"), 80)
    address = validate_alert_email(data.get("alertEmail"))
    if "alertEmail" in data and not address:
        return 400, {"error": "Enter a valid email address or uncheck the alert option."}
    own = details(data, "my")
    twin = details(data, "twin")
    if len(own) < 2 or not twin:
        return 400, {"error": "Add two clues about yourself and one about your twin."}
    add_join_month(own, data, "my")
    add_join_month(twin, data, "twin")
    own.extend(connection_clues(data))
    song = normalize(data.get("sharedSong"))
    if song:
        own.append("shared|" + song)
    profile_id, token = secrets.token_hex(6), secrets.token_hex(24)
    db.execute(
        "INSERT INTO p VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (profile_id, digest(token), nickname, normalize_country(data.get("country")), json.dumps(own),
         json.dumps(twin), normalize_country(data.get("twinCountry")), contact, now + TTL_MS),
    )
    if address:
        db.execute("INSERT INTO alert_email VALUES (?, ?)", (profile_id, address))
    record_activity(db, "search", now)
    return 200, {"id": profile_id, "token": token}


def matches(db, profile, now):
    profile_id, country, twin_country = profile["id"], profile["country"], profile["twc"]
    candidates = db.execute(
        """SELECT * FROM p WHERE id != ? AND exp > ?
           AND (? = '' OR country = '' OR country = ?) AND (twc = '' OR ? = '' OR twc = ?) LIMIT 5000""",
        (profile_id, now, twin_country, twin_country, country, country),
    )
    outgoing = {row["b"] for row in db.execute("SELECT b FROM c WHERE a = ?", (profile_id,))}
    incoming = {row["a"] for row in db.execute("SELECT a FROM c WHERE b = ?", (profile_id,))}
    cards = {row["owner"] for row in db.execute(
        "SELECT owner FROM screenshot WHERE owner = ? OR owner IN (SELECT b FROM c WHERE a = ?)",
        (profile_id, profile_id),
    )}
    results = []
    for candidate in candidates:
        score, strong, shared_song, shared_card, directions = match_evidence(profile, candidate)
        if score < 0.5:
            continue
        candidate_id = candidate["id"]
        sent, received = candidate_id in outgoing, candidate_id in incoming
        results.append({
            "id": candidate_id, "nickname": candidate["nick"], "country": candidate["country"],
            "score": int(score * 100 + 0.5), "tier": "confirmed" if strong else "likely",
            "sharedSong": shared_song,
            "sharedCard": shared_card,
            "clues": {"yourCard": directions[0], "theirCard": directions[1]},
            "iRequested": sent, "theyRequested": received, "mutual": sent and received,
            "hasScreenshot": sent and received and candidate_id in cards,
            "contact": candidate["contact"] if sent and received and profile["contact"] else None,
        })
    results.sort(key=lambda item: item["score"], reverse=True)
    has_alert = db.execute("SELECT 1 FROM alert_email WHERE owner = ?", (profile_id,)).fetchone() is not None
    return 200, {"me": {"nickname": profile["nick"], "expires": profile["exp"],
                       "hasScreenshot": profile_id in cards, "hasAlertEmail": has_alert}, "matches": results[:10]}


def connect(db, profile, data, now):
    candidate_id = clean(data.get("id"), 20)
    profile_id = profile["id"]
    candidate = db.execute("SELECT * FROM p WHERE id = ? AND exp > ?", (candidate_id, now)).fetchone()
    if candidate is None or candidate_id == profile_id:
        return 404, {"error": "Not found."}
    score, *_ = match_evidence(profile, candidate)
    mismatched_country = (
        profile["twc"] and candidate["country"] and profile["twc"] != candidate["country"]
        or candidate["twc"] and profile["country"] and candidate["twc"] != profile["country"]
    )
    if mismatched_country or score < 0.5:
        return 403, {"error": "Not a match."}
    inserted = db.execute("INSERT OR IGNORE INTO c VALUES (?, ?)", (profile_id, candidate_id)).rowcount
    mutual = db.execute("SELECT 1 FROM c WHERE a = ? AND b = ?", (candidate_id, profile_id)).fetchone() is not None
    if mutual and inserted:
        record_activity(db, "connection", now)
    return 200, {"mutual": mutual, "contact": candidate["contact"] if mutual and profile["contact"] else None}


def artist_suggestions(tracks, query, detail_field):
    normalized_query = normalize(query)
    artists = {}
    for track in tracks:
        name = clean(track.get("artistName"), 80)
        title = clean(track.get(detail_field), 80)
        if not name or normalized_query not in normalize(name):
            continue
        key = track.get("artistId") or normalize(name)
        artist = artists.setdefault(key, {"name": name, "titles": {}})
        titles = artist["titles"]
        if title and len(titles) < 2:
            titles.setdefault(normalize(title), title)

    def priority(artist):
        name = normalize(artist["name"])
        return 0 if name == normalized_query else 1 if name.startswith(normalized_query) else 2

    return [
        {"name": artist["name"], "description": " / ".join(artist["titles"].values())}
        for artist in sorted(artists.values(), key=priority)[:5]
    ]


def track_suggestions(tracks):
    items = []
    seen = set()
    for track in tracks:
        name = clean(track.get("trackName"), 80)
        artist = clean(track.get("artistName"), 100)
        identity = (normalize(name), normalize(artist))
        if not name or identity in seen:
            continue
        items.append({"name": name, "description": artist})
        seen.add(identity)
        if len(items) == 5:
            break
    return items


def music_suggestions(environ):
    global music_request_at
    params = parse_qs(environ.get("QUERY_STRING", ""), max_num_fields=8)
    kind = params.get("kind", [""])[0]
    query = params.get("q", [""])[0].strip()
    if kind not in ("artist", "recording") or not 3 <= len(query) <= 80:
        return 200, {"items": []}
    key = (kind, " ".join(query.casefold().split()))

    with music_lock:
        now = time.monotonic()
        cached = music_cache.get(key)
        if cached and cached[0] > now:
            return 200, {"items": cached[1]}
        cooldown = 3.1 - (now - music_request_at)
        if cooldown > 0:
            return 200, {"items": [], "retryAfterMs": int(cooldown * 1000) + 50}
        music_request_at = now

    artist_search = kind == "artist"
    prefix_search = artist_search and len(query) <= 4
    search_params = {
        "term": query,
        "media": "music",
        "entity": "musicArtist" if prefix_search else "song",
        "limit": 20 if artist_search else 12,
    }
    if artist_search and not prefix_search:
        search_params["attribute"] = "artistTerm"
    search = urlencode(search_params)
    request = Request(f"https://itunes.apple.com/search?{search}", headers={"Accept": "application/json"})
    try:
        with urlopen(request, timeout=2.5) as response:
            results = json.load(response)
    except (OSError, ValueError):
        return 200, {"items": []}

    tracks = results.get("results", [])
    if artist_search:
        detail_field = "primaryGenreName" if prefix_search else "trackName"
        items = artist_suggestions(tracks, query, detail_field)
    else:
        items = track_suggestions(tracks)
    with music_lock:
        if len(music_cache) >= 256:
            music_cache.pop(next(iter(music_cache)))
        music_cache[key] = (time.monotonic() + 1800, items)
    return 200, {"items": items}


@lru_cache(maxsize=1)
def town_catalog():
    return json.loads((PUBLIC_DIR / "towns.json").read_text(encoding="utf-8"))


def towns_for_country(environ):
    params = parse_qs(environ.get("QUERY_STRING", ""), max_num_fields=4)
    code = params.get("country", [""])[0]
    return 200, {"towns": town_catalog().get(code, []) if re.fullmatch(r"[A-Z]{2}", code) else []}


def api(environ, route):
    ip = environ.get("REMOTE_ADDR", "")
    if rate_limited(ip, "api", 120, 60):
        return 429, {"error": "Slow down."}
    if route == ("GET", "/api/places"):
        return towns_for_country(environ)
    if route == ("GET", "/api/music"):
        if rate_limited(ip, "music", 30, 60):
            return 429, {"error": "Please slow down."}
        return music_suggestions(environ)
    signup = route == ("POST", "/api/profile")
    if signup and rate_limited(ip, "signup", 8, 3600):
        return 429, {"error": "Too many sign-ups from here. Try later."}
    data = json_body(environ) if signup or route in (("POST", "/api/connect"), ("PUT", "/api/email-alert")) else None
    now = int(time.time() * 1000)
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as db, db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA secure_delete = ON")
        # Free hosting needs no scheduled job. Expired rows are removed on API traffic.
        expired = db.execute("SELECT id FROM p WHERE exp <= ?", (now,)).fetchall()
        writes = (("POST", "/api/connect"), ("DELETE", "/api/profile"), ("PUT", "/api/screenshot"), ("DELETE", "/api/screenshot"),
                  ("PUT", "/api/email-alert"), ("DELETE", "/api/email-alert"))
        if expired or route in writes:
            db.execute("BEGIN IMMEDIATE")
            for row in expired:
                remove_profile(db, row["id"])
        if route == ("GET", "/api/stats"):
            return profile_stats(db, now)
        if signup:
            return create_profile(db, data, now)
        scheme, _, token = environ.get("HTTP_AUTHORIZATION", "").partition(" ")
        profile = None
        if scheme.lower() == "bearer" and re.fullmatch(r"[0-9a-f]{48}", token):
            profile = db.execute("SELECT * FROM p WHERE th = ? AND exp > ?", (digest(token), now)).fetchone()
        if profile is None:
            return 401, {"error": "Not signed in."}
        if route == ("DELETE", "/api/profile"):
            remove_profile(db, profile["id"])
            return 200, {"ok": True}
        if route == ("GET", "/api/matches"):
            return matches(db, profile, now)
        if route == ("POST", "/api/connect"):
            return connect(db, profile, data, now)
        if route in (("PUT", "/api/email-alert"), ("DELETE", "/api/email-alert")):
            return email_alert(db, profile["id"], route[0], data)
        if route[1] == "/api/screenshot" or route[1].startswith("/api/screenshot/"):
            return screenshot_api(db, environ, route, profile, now)
        return 404, {"error": "Unknown route."}


def application(environ, start_response):
    path = environ["PATH_INFO"]
    method = environ["REQUEST_METHOD"]
    headers = list(SECURITY_HEADERS)
    if path.startswith("/api/"):
        try:
            status, result = api(environ, (method, path))
        except ValueError:
            status, result = 400, {"error": "Bad request."}
        if isinstance(result, bytes):
            body, content_type = result, "image/jpeg"
        else:
            body, content_type = json.dumps(result).encode(), "application/json"
        headers.append(("Cache-Control", "no-store"))
    elif method in ("GET", "HEAD") and path in STATIC:
        filename, content_type = STATIC[path]
        status, body = 200, (PUBLIC_DIR / filename).read_bytes()
    else:
        status, body, content_type = 404, b"Not found", "text/plain"
    if not content_type.startswith("image/"):
        content_type += "; charset=utf-8"
    headers.extend([("Content-Type", content_type), ("Content-Length", str(len(body)))])
    start_response(f"{status} {HTTPStatus(status).phrase}", headers)
    return [b"" if method == "HEAD" else body]


initialize()

if __name__ == "__main__":
    from wsgiref.simple_server import make_server

    port = int(os.environ.get('TWIN_MATCH_PORT', '3000' if PACKAGED else '3001'))
    with make_server('127.0.0.1', port, application) as server:
        print(f"Twin Match running at http://127.0.0.1:{port}")
        server.serve_forever()
