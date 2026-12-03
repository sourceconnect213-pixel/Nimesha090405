#!/usr/bin/env python3
"""HEXORA — builds the colour modes (assets/css/themes/<id>.css)

The site's stylesheets have many colours written straight into their rules, not only in variables. So rather than
copy every rule by hand for each mode, this reads each stylesheet, recolours every colour in it for a mode, and
writes only the rules whose colours changed, as overrides:

  • the selector is wrapped in :where(html[data-theme="<id>"]), which adds no specificity, so each override
    beats exactly the rule it copies (the file is loaded after the others) and nothing more
  • :root / html rules (where the variables are) get :where([data-theme="<id>"]) on html itself
  • @media / @supports blocks are kept; @keyframes and @font-face are left as they are
  • url(...) values are never touched

Hand-made fixes for each mode live in assets/css/theme.css (loaded on every page), not here.

Run it again after changing a site stylesheet:   python3 tools/themes/build.py
"""
import colorsys
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CSS = os.path.join(ROOT, "assets", "css")
OUT = os.path.join(CSS, "themes")
# the site's stylesheets, in the order the pages load them (admin.css / admin-glass.css: the admin keeps its look)
SOURCES = ["style.css", "hx.css", "pro.css", "shop.css", "glass.css", "story.css", "iconfx.css", "launch.css", "extras.css"]

# ---------------------------------------------------------------- colours
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))

def parse_color(s):
    """'#abc' / '#aabbcc' / '#aabbccdd' / 'rgb(...)' / 'rgba(...)' -> (r, g, b, a) in 0..1, or None"""
    s = s.strip()
    if s[0] == "#":
        h = s[1:]
        if len(h) in (3, 4):
            h = "".join(c * 2 for c in h)
        if len(h) not in (6, 8):
            return None
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return r, g, b, a
    m = re.match(r"rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$", s)
    if not m:
        return None
    def ch(v):
        return float(v[:-1]) / 100 if v.endswith("%") else float(v) / 255
    def al(v):
        if v is None:
            return 1.0
        return float(v[:-1]) / 100 if v.endswith("%") else float(v)
    return ch(m.group(1)), ch(m.group(2)), ch(m.group(3)), al(m.group(4))

def fmt(r, g, b, a):
    R, G, B = (int(round(clamp(x) * 255)) for x in (r, g, b))
    if a >= 0.999:
        return "#%02X%02X%02X" % (R, G, B)
    return "rgba(%d, %d, %d, %s)" % (R, G, B, ("%.3f" % a).rstrip("0").rstrip("."))

def to_hsl(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    return h * 360, s, l

def from_hsl(h, s, l):
    return colorsys.hls_to_rgb((h % 360) / 360, clamp(l), clamp(s))

def luminance(r, g, b):
    f = lambda x: x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def lerp_hue(h, stops):
    """stops: [(source hue, target hue, sat ×, light +)] sorted by source hue; linear between them"""
    if h <= stops[0][0]:
        return stops[0][1:]
    if h >= stops[-1][0]:
        return stops[-1][1:]
    for (a, ta, sa, la), (b, tb, sb, lb) in zip(stops, stops[1:]):
        if a <= h <= b:
            t = (h - a) / (b - a)
            # hue: the short way round
            d = ((tb - ta + 540) % 360) - 180
            return ta + d * t, sa + (sb - sa) * t, la + (lb - la) * t
    return stops[-1][1:]

BLUE_BAND = (160, 300)   # the site's cyan → blue → violet family

def accent_mode(stops, keep_dark=False, tint=1.0):
    """a dark mode that keeps the site's look and moves its blue family to new hues"""
    def f(r, g, b, a, shadow):
        h, s, l = to_hsl(r, g, b)
        if s < 0.06 or not (BLUE_BAND[0] <= h <= BLUE_BAND[1]):
            return r, g, b, a
        if keep_dark and (l < 0.2 or s < 0.3):   # classic: the navy ground and greys stay navy
            return r, g, b, a
        nh, sm, dl = lerp_hue(h, stops)
        ns = s * sm
        if l < 0.18 or l > 0.8:                  # grounds and pale greys: only a hint of the new hue
            ns = min(ns, s) * tint
        nl = l + (dl if 0.18 <= l <= 0.8 else 0)
        if s >= 0.3 and 0.18 <= l <= 0.8:
            # teal and gold look much brighter than blue at the same HSL lightness: keep the original's
            # brightness instead, so white text on a button (and every other contrast) stays as in Dark
            want = luminance(r, g, b) * (1 + dl * 2)
            lo, hi = 0.0, 1.0
            for _ in range(24):
                mid = (lo + hi) / 2
                if luminance(*from_hsl(nh, ns, mid)) < want:
                    lo = mid
                else:
                    hi = mid
            nl = (lo + hi) / 2
        return (*from_hsl(nh, ns, nl), a)
    return f

def light_mode(r, g, b, a, shadow):
    """light pages: dark surfaces become light, light text becomes dark; strong colours stay, a little deeper"""
    h, s, l = to_hsl(r, g, b)
    if shadow:   # shadows stay shadows, only softer; coloured glows stay as they are
        if l < 0.3:
            return (*from_hsl(228, 0.5, 0.12), a * 0.35)
        return r, g, b, a
    if s > 0.45 and 0.28 < l < 0.72:            # an accent: keep it, deep enough to read on white
        cap = 0.36 if 165 <= h <= 205 else 0.44  # cyan is light by nature: it needs to go deeper
        return (*from_hsl(h, s, min(l, cap)), a)
    nl = 1 - l
    if s < 0.08:                                 # greys / white / black: tinted with the brand navy
        h, s = 228, 0.3
    else:
        s = min(s, 0.32)                         # tinted greys stay greys
    nl = 0.09 + nl * (0.985 - 0.09)              # never pure black or pure white
    if nl > 0.85:
        s = min(s, 0.5)
    return (*from_hsl(h, s, nl), a)

MODES = {
    # source hue → (target hue, saturation ×, lightness +)
    "classic": accent_mode([(185, 44, 0.85, 0.02), (222, 38, 0.80, -0.03), (265, 30, 0.75, -0.05)], keep_dark=True),
    "red":     accent_mode([(185, 352, 1.0, 0.06), (222, 348, 0.95, 0.0), (265, 330, 0.95, 0.0)], tint=0.7),
    "ocean":   accent_mode([(185, 172, 0.95, 0.0), (222, 186, 0.9, -0.04), (265, 202, 0.9, 0.0)], tint=0.8),
    "purple":  accent_mode([(185, 318, 0.9, 0.06), (222, 272, 0.95, 0.02), (265, 290, 1.0, 0.0)], tint=0.9),
    "light":   light_mode,
}

COLOR_RE = re.compile(r"#[0-9A-Fa-f]{8}\b|#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3,4}\b|rgba?\([^()]*\)")
NAMED = {"white": "#FFFFFF", "black": "#000000"}
NAMED_RE = re.compile(r"(?<![\w-])(white|black)(?![\w-])")
SHADOWY = ("box-shadow", "text-shadow", "filter", "-webkit-filter", "drop-shadow")

def recolor(value, fn, shadow):
    # leave url(...) alone (data: SVGs have their own colours)
    parts = re.split(r"(url\([^)]*\))", value)
    out = []
    for p in parts:
        if p.startswith("url("):
            out.append(p)
            continue
        p = NAMED_RE.sub(lambda m: NAMED[m.group(1)], p)
        def rep(m):
            c = parse_color(m.group(0))
            if not c:
                return m.group(0)
            # a drop-shadow() inside filter is a shadow too
            return fmt(*fn(*c, shadow))
        out.append(COLOR_RE.sub(rep, p))
    return "".join(out)

# ---------------------------------------------------------------- a small CSS reader
def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)

def blocks(css):
    """yield (prelude, body) for each top-level block; body is the text inside its braces"""
    i, n = 0, len(css)
    while i < n:
        j = css.find("{", i)
        if j < 0:
            return
        prelude = css[i:j].strip()
        depth, k, q = 1, j + 1, None
        while k < n and depth:
            c = css[k]
            if q:
                if c == "\\":
                    k += 1
                elif c == q:
                    q = None
            elif c in "\"'":
                q = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            k += 1
        # a prelude can carry a stray ';' statement before it (e.g. @import / @charset)
        if ";" in prelude and not prelude.startswith("@"):
            prelude = prelude.rsplit(";", 1)[1].strip()
        elif prelude.startswith("@") and ";" in prelude:
            prelude = prelude.rsplit(";", 1)[1].strip()
        yield prelude, css[j + 1:k - 1]
        i = k

def split_top(s, sep):
    """split at sep outside (), [] and quotes"""
    out, depth, q, cur = [], 0, None, []
    i = 0
    while i < len(s):
        c = s[i]
        if q:
            cur.append(c)
            if c == "\\" and i + 1 < len(s):
                cur.append(s[i + 1]); i += 1
            elif c == q:
                q = None
        elif c in "\"'":
            q = c; cur.append(c)
        elif c in "([":
            depth += 1; cur.append(c)
        elif c in ")]":
            depth -= 1; cur.append(c)
        elif c == sep and depth == 0:
            out.append("".join(cur)); cur = []
        else:
            cur.append(c)
        i += 1
    out.append("".join(cur))
    return out

def scope(selector, mode):
    s = selector.strip()
    attr = '[data-theme="%s"]' % mode
    m = re.match(r"^(:root|html)(?![\w-])", s)
    if m:
        head = m.group(0)
        rest = s[len(head):]
        # put the attribute before a pseudo-element of html itself (html::before)
        return head + ":where(" + attr + ")" + rest
    return ":where(html" + attr + ") " + s

def rules(css, mode, fn, indent=""):
    out = []
    for prelude, body in blocks(css):
        if prelude.startswith("@"):
            low = prelude.lower()
            if low.startswith(("@media", "@supports", "@layer", "@container")):
                inner = rules(body, mode, fn, indent + "  ")
                if inner:
                    out.append(indent + prelude + " {\n" + inner + indent + "}\n")
            continue   # @keyframes, @font-face, @page ...
        decls = []
        for d in split_top(body, ";"):
            if ":" not in d:
                continue
            prop, val = d.split(":", 1)
            prop = prop.strip()
            if not prop:
                continue
            pl = prop.lower()
            # a shadow: by its property, or a variable whose value reads like one ("0 18px 50px ... rgba()")
            shadow = pl in SHADOWY or "shadow" in pl or (pl.startswith("--") and bool(re.search(r"(^|\s|,)(inset\s+)?-?\d+(px)?\s+-?\d+px", val)))
            new = recolor(val, fn, shadow)
            if new != val:
                decls.append(prop + ":" + new.rstrip())
        if not decls:
            continue
        sels = ", ".join(scope(x, mode) for x in split_top(prelude, ",") if x.strip())
        out.append(indent + sels + " { " + "; ".join(x.strip() for x in decls) + "; }\n")
    return "".join(out)

def main():
    os.makedirs(OUT, exist_ok=True)
    for mode, fn in MODES.items():
        parts = ["/* HEXORA — the \"%s\" colour mode. Made by tools/themes/build.py from the site's stylesheets: do not edit by hand. */\n" % mode]
        for name in SOURCES:
            css = strip_comments(open(os.path.join(CSS, name), encoding="utf-8").read())
            body = rules(css, mode, fn)
            if body:
                parts.append("\n/* ---- " + name + " ---- */\n" + body)
        path = os.path.join(OUT, mode + ".css")
        open(path, "w", encoding="utf-8").write("".join(parts))
        print("%-8s %6.1f KB" % (mode, os.path.getsize(path) / 1024))

if __name__ == "__main__":
    sys.exit(main())
