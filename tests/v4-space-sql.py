"""Run the actual Worker SQL over in-memory SQLite; never touches D1."""
import pathlib
import re
import sqlite3

root = pathlib.Path(__file__).resolve().parents[1]
worker = (root / "cloudflare/alhidaa-space-api/worker.js").read_text()
db = sqlite3.connect(":memory:")
db.executescript((root / "cloudflare/alhidaa-space-api/schema.sql").read_text())
db.executescript((root / "cloudflare/alhidaa-space-api/002_daily_photo_metadata.sql").read_text())
db.row_factory = sqlite3.Row
now = "2026-12-21T12:00:00.000Z"

def sql(prefix):
    return next(q for q in re.findall(r'\.prepare\("([^"]+)"\)', worker) if q.startswith(prefix))

# More than 30 groups: the total must be computed over all, not the first 30.
for i in range(31):
    db.execute("INSERT INTO story_events VALUES (?,?,'view',?,NULL)", (str(i),str(i),"2026-12-21T10:00:00Z"))
for i, stamp in enumerate(["2026-12-14T11:59:59Z","2026-12-21T12:00:01Z","invalid"]):
    db.execute("INSERT INTO story_events VALUES (?,?,'view',?,NULL)", ("x"+str(i),"extra",stamp))
db.execute("INSERT INTO story_events VALUES ('boundary','boundary','view','2026-12-14T12:00:00Z',NULL)")
assert dict(db.execute(sql("SELECT COUNT(*) AS total, COUNT(DISTINCT"),(now,now)).fetchone()) == {"total":32,"stories":32}

def photo(id, start, end, status):
    db.execute("INSERT INTO editorial_daily_photo (id,image_url,image_credit,why_ar,approved_by,approved_at,expires_at,status) VALUES (?,'https://example.org/p','Credit','Why','Editor',?,?,?)",(id,start,end,status))
photo("valid","2026-12-21T11:00:00Z","2026-12-22T11:00:00Z","approved")
photo("too-long","2026-12-21T11:59:00Z","2026-12-23T11:59:00Z","approved")
photo("future","2026-12-21T13:00:00Z","2026-12-22T13:00:00Z","approved")
photo("expired","2026-12-20T12:00:00Z",now,"approved")
photo("draft","2026-12-21T11:59:00Z","2026-12-22T11:59:00Z","draft")
assert db.execute(sql("SELECT id, story_id, external_item_id"),(now,now)).fetchone()["id"] == "valid"
db.execute("INSERT INTO sources (id,name,canonical_url,feed_url,category,region) VALUES ('source','Example','https://example.org','https://example.org/feed','media','Africa')")
for i, status in enumerate(["candidate","approved","rejected","archived"]):
    db.execute("INSERT INTO external_items (id,source_id,canonical_url,title,published_at,dedupe_hash,status) VALUES (?,'source',?,'Title','2026-12-21T10:00:00Z',?,?)",(str(i),"https://example.org/"+str(i),str(i),status))
db.execute("INSERT INTO external_items (id,source_id,canonical_url,title,published_at,dedupe_hash,status) VALUES ('future','source','https://example.org/future','Future','2026-12-22T00:00:00Z','future','approved')")
assert [r["id"] for r in db.execute(sql("SELECT e.id"),(now,))] == ["1"]
print("PASS: UTC boundaries, untruncated aggregate, 24-hour photo, candidate exclusion.")
