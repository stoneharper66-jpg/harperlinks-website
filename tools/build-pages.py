#!/usr/bin/env python3
"""Build the site's pages from one source: tools/site.html.

Every section in the source carries data-pages="home pricing ...". Each page
gets the whole document with the sections that aren't its own hidden, so the
shared scripts (chat, offer prices, sign-up links) keep working unchanged.

Also refreshes assets/bots.json from the dashboard's Bot shop catalogue
(http://localhost:4799/api/public/bots), keeping the old copy if it can't be
reached, so the site never depends on the dashboard being up.

    python3 tools/build-pages.py
"""
import json, os, re, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "site.html")
BASE = "https://harperlinks.com"

PAGES = [
    # slug, folder, title, description, main section id
    ("home", "", "HarperLinks — Your business, on autopilot.",
     None, "top"),
    ("pricing", "pricing", "Pricing — HarperLinks",
     "Four plans, every feature on all of them. Founding members get 50% off for life.", "pricing"),
    ("how", "how-it-works", "How it works — HarperLinks",
     "From sign-up to an AI team running your front office, step by step.", "how"),
    ("faq", "faq", "FAQ — HarperLinks",
     "Answers to the questions business owners ask us most.", "faq"),
]


def refresh_bots():
    out = os.path.join(ROOT, "assets", "bots.json")
    try:
        with urllib.request.urlopen("http://localhost:4799/api/public/bots", timeout=4) as r:
            data = json.load(r)
        assert len(data.get("bots", [])) > 0
        with open(out, "w") as f:
            json.dump(data, f, separators=(",", ":"))
        print("bots.json: %d bots from the dashboard" % len(data["bots"]))
    except Exception as e:  # dashboard not running: keep what we have
        print("bots.json: kept existing copy (%s)" % e.__class__.__name__)


def stamp_assets(html):
    """Add ?v=<fingerprint> to every /assets/*.js|css link. The host tells
    browsers to keep assets for a year, so a changed file needs a new
    address or returning visitors never see it."""
    import hashlib
    def rep(m):
        p = os.path.join(ROOT, m.group(1).lstrip("/"))
        try:
            h = hashlib.sha1(open(p, "rb").read()).hexdigest()[:10]
        except OSError:
            return m.group(0)
        return m.group(1) + "?v=" + h
    return re.sub(r'(/assets/[A-Za-z0-9_.-]+\.(?:js|css))(?:\?v=[0-9a-f]+)?(?=["\'])', rep, html)


def build():
    src = open(SRC, encoding="utf-8").read()
    for slug, folder, title, desc, main in PAGES:
        html = src
        url = BASE + "/" + (folder + "/" if folder else "")
        css = '<style>body.page-%s [data-pages]:not([data-pages~="%s"]){display:none!important}' % (slug, slug)
        if slug != "home":  # clear the floating nav on the first section
            css += "body.page-%s #%s{padding-top:clamp(120px,13vw,150px)!important}" % (slug, main)
        css += "</style>"
        html = html.replace("<!--@PAGE_CSS-->", css)
        html = html.replace('class="@BODY_CLASS"', 'class="page-%s%s"' % (slug, "" if slug == "home" else " subpage"))
        html = re.sub(r"<title>.*?</title>", "<title>%s</title>" % title, html, count=1)
        html = re.sub(r'(<meta property="og:title" content=")[^"]*', r"\g<1>" + title, html, count=1)
        html = re.sub(r'(<meta name="twitter:title" content=")[^"]*', r"\g<1>" + title, html, count=1)
        html = re.sub(r'(<link rel="canonical" href=")[^"]*', r"\g<1>" + url, html, count=1)
        if desc:
            for pat in (r'(<meta name="description" content=")[^"]*', r'(<meta property="og:description" content=")[^"]*',
                        r'(<meta name="twitter:description" content=")[^"]*'):
                html = re.sub(pat, r"\g<1>" + desc, html, count=1)
        html = html.replace('<a class="skip" href="#top">', '<a class="skip" href="#%s">' % main, 1)
        # mark the current page in the nav
        html = re.sub(r'data-nav="%s"' % slug, 'data-nav="%s" aria-current="page"' % slug, html)
        html = stamp_assets(html)
        path = os.path.join(ROOT, folder, "index.html") if folder else os.path.join(ROOT, "index.html")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        print("wrote", os.path.relpath(path, ROOT))


if __name__ == "__main__":
    refresh_bots()
    build()
