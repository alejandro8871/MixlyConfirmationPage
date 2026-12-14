"""Builds Mixly's public legal pages (privacy, terms, account deletion) for GitHub Pages.

python legal/build.py  -> writes the pages at the repository root and in es/.
Each fragment in legal/src/<lang>/ starts with "<!-- title | description -->"; the rest is the page body.
"""
import html
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "legal" / "src"
SUPPORT = "toshicompany88@gmail.com"

PAGES = {
    # key: (English path, Spanish path)
    "privacy": ("privacy.html", "es/privacidad.html"),
    "terms": ("terms.html", "es/terminos.html"),
    "delete": ("delete-account.html", "es/eliminar-cuenta.html"),
}
NAV = {
    "en": [("privacy", "Privacy"), ("terms", "Terms"), ("delete", "Delete account")],
    "es": [("privacy", "Privacidad"), ("terms", "Términos"), ("delete", "Eliminar cuenta")],
}
SWITCH = {"en": ("es", "Español"), "es": ("en", "English")}
FOOT = {"en": "Made by Toshi Company · Mexico", "es": "Hecho por Toshi Company · México"}


def rel(from_path: str, to_path: str) -> str:
    return "../" * from_path.count("/") + to_path


def page(lang: str, key: str, title: str, description: str, body: str) -> str:
    index = 0 if lang == "en" else 1
    path = PAGES[key][index]
    other_lang, other_label = SWITCH[lang]
    other = PAGES[key][0 if other_lang == "en" else 1]
    nav = "".join(
        f'<a href="{rel(path, PAGES[k][index])}"{" aria-current=\"page\"" if k == key else ""}>{label}</a>'
        for k, label in NAV[lang]
    )
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="referrer" content="no-referrer">
<title>{html.escape(title)} · Mixly</title>
<meta name="description" content="{html.escape(description)}">
<link rel="stylesheet" href="{rel(path, 'assets/legal.css')}">
<link rel="alternate" hreflang="{other_lang}" href="{rel(path, other)}">
</head>
<body>
<header class="site"><div class="wrap">
  <span class="brand">Mixly</span>
  <nav>{nav}<a class="lang" href="{rel(path, other)}" lang="{other_lang}">{other_label}</a></nav>
</div></header>
<main><article class="wrap sheet">
{body.strip()}
</article></main>
<footer class="site"><div class="wrap">
  <span>{FOOT[lang]}</span>
  <a href="mailto:{SUPPORT}">{SUPPORT}</a>
</div></footer>
</body>
</html>
"""


def main() -> None:
    (ROOT / "es").mkdir(exist_ok=True)
    for lang in ("en", "es"):
        for key in PAGES:
            text = (SRC / lang / f"{key}.html").read_text(encoding="utf-8")
            header, body = text.split("\n", 1)
            title, description = [part.strip() for part in header.strip()[4:-3].split("|", 1)]
            body = body.replace("{SUPPORT}", SUPPORT)
            out = ROOT / PAGES[key][0 if lang == "en" else 1]
            out.write_text(page(lang, key, title, description, body), encoding="utf-8", newline="\n")
    print("built", len(PAGES) * 2, "legal pages")


if __name__ == "__main__":
    main()
