import html
import os
import sqlite3
import tempfile
import time
from contextlib import closing
from pathlib import Path
from wsgiref.simple_server import make_server

# A fresh local-only database for every demo run.
scratch = Path(tempfile.mkdtemp(prefix="twin-match-demo-"))
os.environ["TWIN_MATCH_DB"] = str(scratch / "demo.db")
os.environ["TWIN_MATCH_DEMO"] = "1"

import twin_match as app


def seed():
    now = int(time.time() * 1000)
    viewer = dict(myCity="Lisbon", country="Portugal", mySign="Virgo", myListen="Morning",
                  myTracks=["Sofia"], twinCity="Copenhagen", twinCountry="Denmark",
                  twinSign="Aquarius", twinListen="Late night", twinTracks=["Bags"])
    reverse = dict(myCity="Copenhagen", country="Denmark", mySign="Aquarius", myListen="Late night",
                   myTracks=["Bags"], twinCity="Lisbon", twinCountry="Portugal",
                   twinSign="Virgo", twinListen="Morning", twinTracks=["Sofia"])
    with closing(sqlite3.connect(app.DB_PATH)) as db, db:
        db.row_factory = sqlite3.Row

        def profile(name, values, **extra):
            data = {"adult": True, "contact": "@" + name.split()[0].lower() + "_demo", **values, **extra}
            status, result = app.create_profile(db, {**data, "nickname": name}, now)
            assert status == 200, result
            return result

        def send(owner, target):
            record = db.execute("SELECT * FROM p WHERE id = ?", (owner["id"],)).fetchone()
            status, result = app.connect(db, record, {"id": target["id"]}, now)
            assert status == 200, result

        main = profile("Jamie", viewer, sharedSong="Sofia")
        mutual = profile("Maya", reverse, sharedSong="Sofia")
        incoming = profile("Lou", reverse)
        waiting = profile("Alex", reverse)
        profile("Sam", reverse)
        possible = profile("Noor", reverse, myTracks=["Pink + White"], myListen="Afternoon",
                           twinTracks=["Nights"], twinListen="Morning")
        excluded = profile("Casey", reverse, country="Sweden")
        empty = profile("Riley", dict(myCity="Osaka", country="Japan", mySign="Aries",
                                      twinCity="Helsinki", twinCountry="Finland", twinSign="Cancer"))
        send(main, mutual)
        send(mutual, main)
        send(incoming, main)
        send(main, waiting)
        fixture = Path(tempfile.gettempdir()) / "twin-match-fictional-card.jpg"
        if fixture.is_file():
            db.execute("INSERT INTO screenshot VALUES (?, ?)", (mutual["id"], fixture.read_bytes()))
        record = db.execute("SELECT * FROM p WHERE id = ?", (main["id"],)).fetchone()
        matches = app.matches(db, record, now)[1]["matches"]
        by_id = {item["id"]: item for item in matches}
        assert by_id[mutual["id"]]["mutual"] and by_id[mutual["id"]]["contact"]
        assert by_id[incoming["id"]]["theyRequested"] and not by_id[incoming["id"]]["iRequested"]
        assert by_id[waiting["id"]]["iRequested"] and not by_id[waiting["id"]]["theyRequested"]
        assert by_id[possible["id"]]["tier"] == "likely" and excluded["id"] not in by_id
        return main, incoming, empty


def demo_page(choices):
    titles = (
        ("Jamie", "Strong and possible matches, requests in both directions, and mutual screenshot sharing."),
        ("Lou", "The other side of an incoming request. Switch to Jamie to accept."),
        ("Riley", "An active search with no candidates yet."),
    )
    links = "".join(
        f'<li><a href="/#recover={entry["token"]}">{html.escape(title)}</a><p>{html.escape(note)}</p></li>'
        for (title, note), entry in zip(titles, choices)
    )
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Twin Match matching demo</title>
<style>body{{background:#121020;color:#faf5ff;font:16px/1.5 system-ui,sans-serif;max-width:570px;margin:50px auto;padding:0 20px}}a{{color:#e1fa87;font-weight:700}}li{{margin:20px 0}}p{{color:#c6bcd9}}</style>
<h1>Twin Match scenarios</h1><p>These profiles and screenshots are fictional. This demo uses its own local database.</p><ul>{links}</ul>
<p>When switching profiles in the same browser, accept the confirmation to open the selected demo search.</p></html>""".encode()


if __name__ == "__main__":
    page = demo_page(seed())

    def demo(environ, start_response):
        if environ["PATH_INFO"] == "/demo":
            start_response("200 OK", [("Content-Type", "text/html; charset=utf-8"), ("Cache-Control", "no-store")])
            return [page]
        return app.application(environ, start_response)

    with make_server("127.0.0.1", 3003, demo) as server:
        print("Matching demo at http://127.0.0.1:3003/demo", flush=True)
        server.serve_forever()
