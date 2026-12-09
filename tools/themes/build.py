"""Builds the colour themes of the public site: assets/css/theme-<name>.css.

    python3 tools/themes/build.py            (needs: pip install tinycss2)

Every colour written in the public stylesheets (style, hx, pro, shop, glass, iconfx, launch, story, extras) is read
and turned into its colour in each theme, under html[data-theme="<name>"]. Every declaration that paints a colour is
written again (also when it does not change), so the cascade between rules stays as it is in the dark site.
Hand-made touches that a colour rule cannot express (the logo, a few buttons) are in tools/themes/fixes-<name>.css
and are added at the end of that theme. Run it again after changing colours in a stylesheet.
assets/js/theme.js loads the file of the chosen theme; the dark site is the default and needs no file.
"""
import colorsys, os, re, sys
import tinycss2
from tinycss2 import serialize

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CSS = os.path.join(ROOT, "assets", "css")
FILES = ["style.css", "hx.css", "pro.css", "shop.css", "glass.css", "iconfx.css", "launch.css", "story.css", "extras.css"]
NAMED = {"white": (255, 255, 255, 1.0), "black": (0, 0, 0, 1.0)}
SHADOW_PROPS = ("box-shadow", "text-shadow", "filter", "-webkit-filter")
# properties that paint a colour: written again in every rule (even when their value has no colour of its own, like
# "transparent" or var(--fg)), so an override never wins over a rule that beat it in the dark site
COLOR_PROPS = {"color", "background", "background-color", "background-image", "border", "border-color", "border-top", "border-right",
               "border-bottom", "border-left", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
               "outline", "outline-color", "box-shadow", "text-shadow", "fill", "stroke", "caret-color", "-webkit-text-fill-color",
               "text-decoration-color", "accent-color", "column-rule-color"}

# ---------- colour maths ----------
def hls(r, g, b): return colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
def rgb(h, l, s): r, g, b = colorsys.hls_to_rgb(h % 1, max(0, min(1, l)), max(0, min(1, s))); return round(r * 255), round(g * 255), round(b * 255)
def is_brand(h, l, s): return s > 0.32 and 0.18 < l < 0.93 and 165 <= h * 360 <= 300   # cyan · blue · violet of the logo

def nearest(anchors, deg):
    return min(anchors, key=lambda a: abs(a[0] - deg))

class Theme:
    def __init__(self, name, light, anchors=None, tint=None, label=""):
        self.name, self.light, self.anchors, self.tint, self.label = name, light, anchors, tint, label

    def conv(self, c, ctx):
        r, g, b, a = c
        h, l, s = hls(r, g, b)
        deg = h * 360
        if is_brand(h, l, s) and self.anchors:
            _, dh, smul, ldelta = nearest(self.anchors, deg)
            h, s, l = dh / 360, min(1, s * smul), l + ldelta
        elif self.tint and l < 0.35 and s > 0.08 and 190 <= deg <= 280:   # the navy of the backgrounds takes the theme's tint
            h, s = self.tint[0] / 360, s * self.tint[1]
        if self.light:
            if ctx == "shadow":
                if l < 0.3: return (18, 22, 40, round(a * 0.4, 3))       # dark shadows: soft grey on a light page
                return rgb(h, l, s) + (round(a * 0.5, 3),)                # coloured glows: half as strong
            if l < 0.3:      l = min(1.0, 0.955 + l * 0.15)               # dark grounds → light, and a raised panel stays lighter
            elif s > 0.32:   l = min(l, 1.02 - l)                         # an accent: dark enough to read on white
            else:            l = max(0.06, (1 - l) * 0.92 + 0.02)         # light text / white lines → dark ink
            if self.tint and s < 0.32 and l > 0.85: h, s = self.tint[0] / 360, max(s, self.tint[2])   # Classic: warm paper
        return rgb(h, l, s) + (a,)

def fmt(c):
    r, g, b, a = c
    return "#%02X%02X%02X" % (r, g, b) if a >= 0.999 else "rgba(%d, %d, %d, %s)" % (r, g, b, ("%.3f" % a).rstrip("0").rstrip("."))

# ---------- reading colours in a value ----------
def parse_hex(v):
    v = v.lstrip("#")
    if len(v) in (3, 4): v = "".join(ch * 2 for ch in v)
    if len(v) not in (6, 8): return None
    try:
        r, g, b = int(v[0:2], 16), int(v[2:4], 16), int(v[4:6], 16); a = int(v[6:8], 16) / 255 if len(v) == 8 else 1.0
    except ValueError: return None
    return (r, g, b, a)

def nums(fn):
    out = []
    for t in fn.arguments:
        if t.type in ("number", "percentage"): out.append(t)
        elif t.type == "function": return None
    return out

def parse_fn(fn):
    name = fn.lower_name
    if name not in ("rgb", "rgba", "hsl", "hsla"): return None
    n = nums(fn)
    if n is None or len(n) < 3: return None
    if name.startswith("rgb"):
        ch = [(t.value * 2.55 if t.type == "percentage" else t.value) for t in n[:3]]
        a = 1.0
        if len(n) > 3: a = n[3].value / 100 if n[3].type == "percentage" else n[3].value
        return (round(ch[0]), round(ch[1]), round(ch[2]), a)
    h, s, l = n[0].value, n[1].value / 100, n[2].value / 100
    a = (n[3].value / 100 if n[3].type == "percentage" else n[3].value) if len(n) > 3 else 1.0
    return rgb(h / 360, l, s) + (a,)

def walk(tokens, theme, ctx, changed):
    out = []
    for t in tokens:
        if t.type == "hash" and not t.is_identifier or (t.type == "hash" and re.fullmatch(r"[0-9A-Fa-f]{3,8}", t.value)):
            c = parse_hex(t.value)
            if c: out.append(fmt(theme.conv(c, ctx))); changed[0] = True; continue
        if t.type == "ident" and t.lower_value in NAMED:
            out.append(fmt(theme.conv(NAMED[t.lower_value], ctx))); changed[0] = True; continue
        if t.type == "function":
            if t.lower_name in ("url", "var") and t.lower_name == "url": out.append(serialize([t])); continue
            c = parse_fn(t)
            if c: out.append(fmt(theme.conv(c, ctx))); changed[0] = True; continue
            inner = walk(t.arguments, theme, "shadow" if t.lower_name == "drop-shadow" else ctx, changed)
            out.append(t.name + "(" + inner + ")"); continue
        if t.type == "url": out.append(serialize([t])); continue
        if t.type in ("() block", "[] block", "{} block"):
            out.append(serialize([t])); continue
        out.append(serialize([t]))
    return "".join(out)

# ---------- rules ----------
def scope(sel, name):
    pre = 'html[data-theme="%s"]' % name
    out = []
    for part in split_selectors(sel):
        p = part.strip()
        if not p: continue
        if p.startswith(":root"): out.append(pre + p[5:])
        elif re.match(r"html(?![\w-])", p): out.append(pre + p[4:])
        else: out.append(pre + " " + p)
    return ", ".join(out)

def split_selectors(sel):
    parts, depth, cur = [], 0, ""
    for ch in sel:
        if ch in "([": depth += 1
        elif ch in ")]": depth -= 1
        if ch == "," and depth == 0: parts.append(cur); cur = ""
        else: cur += ch
    parts.append(cur)
    return parts

def decls_of(rule, theme):
    out, ds = [], [d for d in tinycss2.parse_declaration_list(rule.content, skip_comments=True, skip_whitespace=True) if d.type == "declaration"]
    shorthand = False
    for d in ds:
        ctx = "shadow" if d.lower_name in SHADOW_PROPS else "plain"
        changed = [False]
        val = walk(d.value, theme, ctx, changed).strip()
        if changed[0] or d.lower_name in COLOR_PROPS:
            out.append("%s: %s%s" % (d.name, val, " !important" if d.important else ""))
            if d.lower_name == "background": shorthand = True
    # a "background" shorthand resets clip, size, position…: the rule's own longhands are written again after it
    # (otherwise gradient text, which needs background-clip: text, turns into a solid box)
    if shorthand:
        for d in ds:
            n = d.lower_name
            if (n.startswith("background-") or n == "-webkit-background-clip") and n != "background-color" and n != "background-image":
                out.append("%s: %s%s" % (d.name, serialize(d.value).strip(), " !important" if d.important else ""))
    return out

def rules(nodes, theme, depth=0):
    out = []
    for n in nodes:
        if n.type == "qualified-rule":
            ds = decls_of(n, theme)
            if ds: out.append(scope(serialize(n.prelude).strip(), theme.name) + " { " + "; ".join(ds) + "; }")
        elif n.type == "at-rule" and n.lower_at_keyword in ("media", "supports") and n.content is not None:
            inner = rules(tinycss2.parse_rule_list(n.content, skip_comments=True, skip_whitespace=True), theme, depth + 1)
            if inner: out.append("@%s %s {\n%s\n}" % (n.at_keyword, serialize(n.prelude).strip(), "\n".join(inner)))
    return out

THEMES = [
    Theme("light", True, label="Light"),
    Theme("classic", True, anchors=[(190, 40, 0.95, -0.1), (225, 220, 0.75, -0.08), (265, 350, 0.7, -0.08)], tint=(38, 0.6, 0.3), label="Classic"),
    Theme("red", False, anchors=[(190, 6, 1.0, 0.02), (225, 357, 0.95, -0.02), (265, 352, 0.85, -0.1)], tint=(350, 0.25), label="Red"),
    Theme("emerald", False, anchors=[(190, 160, 0.9, -0.06), (225, 154, 0.9, -0.2), (265, 176, 0.85, -0.16)], tint=(165, 0.35), label="Emerald"),
]

def main():
    for th in THEMES:
        parts = ["/* HEXORA — the %s theme. Made by tools/themes/build.py from the site's stylesheets: change those, then run the script again. */" % th.label]
        for f in FILES:
            sheet = tinycss2.parse_stylesheet(open(os.path.join(CSS, f), encoding="utf-8").read(), skip_comments=True, skip_whitespace=True)
            body = rules(sheet, th)
            if body: parts.append("/* %s */\n" % f + "\n".join(body))
        fix = os.path.join(os.path.dirname(__file__), "fixes-%s.css" % th.name)
        if os.path.exists(fix): parts.append("/* hand-made touches (tools/themes/fixes-%s.css) */\n" % th.name + open(fix, encoding="utf-8").read())
        out = os.path.join(CSS, "theme-%s.css" % th.name)
        open(out, "w", encoding="utf-8").write("\n".join(parts) + "\n")
        print(out, os.path.getsize(out))

if __name__ == "__main__": main()
