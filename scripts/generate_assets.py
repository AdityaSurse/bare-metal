"""Bare Metal asset generator — pixel-art SVGs."""
import os, math, random
OUT = "/home/claude/bare-metal-assets"
os.makedirs(OUT, exist_ok=True)

C = dict(bg="#050a14", navy="#0b1628", panel="#0e1a2e", line="#1e3a5f", cyan="#5ee7ff",
         pink="#ff5c8a", amber="#ffb347", green="#3ddc84", copper="#d98a4a", violet="#9b7bff",
         white="#e8f4ff", dim="#6b8aa8", red="#ff4d4d")

# ---------- 5x7 bitmap font ----------
F = {
'A':["01110","10001","10001","11111","10001","10001","10001"],
'B':["11110","10001","10001","11110","10001","10001","11110"],
'C':["01111","10000","10000","10000","10000","10000","01111"],
'D':["11110","10001","10001","10001","10001","10001","11110"],
'E':["11111","10000","10000","11110","10000","10000","11111"],
'F':["11111","10000","10000","11110","10000","10000","10000"],
'G':["01111","10000","10000","10111","10001","10001","01111"],
'H':["10001","10001","10001","11111","10001","10001","10001"],
'I':["11111","00100","00100","00100","00100","00100","11111"],
'J':["00111","00010","00010","00010","00010","10010","01100"],
'K':["10001","10010","10100","11000","10100","10010","10001"],
'L':["10000","10000","10000","10000","10000","10000","11111"],
'M':["10001","11011","10101","10101","10001","10001","10001"],
'N':["10001","11001","10101","10011","10001","10001","10001"],
'O':["01110","10001","10001","10001","10001","10001","01110"],
'P':["11110","10001","10001","11110","10000","10000","10000"],
'Q':["01110","10001","10001","10001","10101","10010","01101"],
'R':["11110","10001","10001","11110","10100","10010","10001"],
'S':["01111","10000","10000","01110","00001","00001","11110"],
'T':["11111","00100","00100","00100","00100","00100","00100"],
'U':["10001","10001","10001","10001","10001","10001","01110"],
'V':["10001","10001","10001","10001","10001","01010","00100"],
'W':["10001","10001","10001","10101","10101","10101","01010"],
'X':["10001","10001","01010","00100","01010","10001","10001"],
'Y':["10001","10001","01010","00100","00100","00100","00100"],
'Z':["11111","00001","00010","00100","01000","10000","11111"],
'0':["01110","10001","10011","10101","11001","10001","01110"],
'1':["00100","01100","00100","00100","00100","00100","01110"],
'2':["01110","10001","00001","00010","00100","01000","11111"],
'3':["11110","00001","00001","01110","00001","00001","11110"],
'4':["00010","00110","01010","10010","11111","00010","00010"],
'5':["11111","10000","11110","00001","00001","10001","01110"],
'6':["00110","01000","10000","11110","10001","10001","01110"],
'7':["11111","00001","00010","00100","01000","01000","01000"],
'8':["01110","10001","10001","01110","10001","10001","01110"],
'9':["01110","10001","10001","01111","00001","00010","01100"],
' ':["00000"]*7,
'-':["00000","00000","00000","11111","00000","00000","00000"],
'.':["00000","00000","00000","00000","00000","01100","01100"],
':':["00000","01100","01100","00000","01100","01100","00000"],
'#':["01010","01010","11111","01010","11111","01010","01010"],
'/':["00001","00010","00010","00100","01000","01000","10000"],
"'":["00100","00100","01000","00000","00000","00000","00000"],
'!':["00100","00100","00100","00100","00100","00000","00100"],
'?':["01110","10001","00001","00010","00100","00000","00100"],
'&':["01100","10010","10100","01000","10101","10010","01101"],
'+':["00000","00100","00100","11111","00100","00100","00000"],
'V2':["11111","11111","01110","01110","00100","00100","00000"],  # ▼
'*':["00000","10101","01110","11111","01110","10101","00000"],
'(':["00010","00100","01000","01000","01000","00100","00010"],
')':["01000","00100","00010","00010","00010","00100","01000"],
}

def ptext(s, x, y, px, fill, spacing=1, opacity=1.0):
    """Render pixel text; returns (svg, width). '▼' supported."""
    out = []; cx = x
    for ch in s.upper():
        g = F['V2'] if ch == '▼' else F.get(ch, F['?'])
        path = []
        for r, row in enumerate(g):
            for c, b in enumerate(row):
                if b == '1':
                    path.append(f"M{cx+c*px} {y+r*px}h{px}v{px}h-{px}z")
        if path:
            out.append(f'<path d="{"".join(path)}" fill="{fill}" opacity="{opacity}"/>')
        cx += (5 + spacing) * px
    return "".join(out), cx - x - spacing * px

def pwidth(s, px, spacing=1):
    return len(s) * (5 + spacing) * px - spacing * px

def svg(w, h, body, extra_defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
            f'shape-rendering="crispEdges">'
            f'<defs>{extra_defs}</defs>{body}</svg>')

def save(name, content):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(content)

def sprite(rows, x, y, px, pal):
    out = []
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch in pal:
                out.append(f'<rect x="{x+c*px}" y="{y+r*px}" width="{px}" height="{px}" fill="{pal[ch]}"/>')
    return "".join(out)

def mono(s, x, y, size, fill, anchor="start", opacity=1, weight="400", ls=1):
    s = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return (f'<text x="{x}" y="{y}" font-family="\'JetBrains Mono\',\'IBM Plex Mono\',ui-monospace,monospace" '
            f'font-size="{size}" fill="{fill}" text-anchor="{anchor}" opacity="{opacity}" '
            f'font-weight="{weight}" letter-spacing="{ls}">{s}</text>')

def scanlines(w, h, op=0.06):
    return f'<rect width="{w}" height="{h}" fill="url(#scan)" opacity="{op}"/>'

SCAN_DEF = ('<pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">'
            '<rect width="4" height="2" fill="#000"/></pattern>')

# =========================================================
# 1. LOGO
# =========================================================
def logo(w=900, h=260, transparent=False):
    px = 14
    word = "BARE METAL"
    tw = pwidth(word, px)
    x0 = (w - tw) // 2; y0 = 50
    b = [] if transparent else [f'<rect width="{w}" height="{h}" fill="{C["bg"]}"/>']
    # chromatic aberration: pink offset left, cyan offset right, white core
    b.append(ptext(word, x0 - 4, y0, px, C["pink"], opacity=0.9)[0])
    b.append(ptext(word, x0 + 4, y0 + 2, px, C["cyan"], opacity=0.9)[0])
    b.append(ptext(word, x0, y0, px, C["white"])[0])
    # glitch slice
    b.append(f'<rect x="{x0-10}" y="{y0+3*px}" width="{tw+20}" height="3" fill="{C["bg"]}" opacity="0.85"/>')
    sub = "THE DAILY TEARDOWN"
    sp = 4
    b.append(ptext(sub, (w - pwidth(sub, sp, 2)) // 2, y0 + 7 * px + 30, sp, C["cyan"], spacing=2)[0])
    b.append(mono("7 prompts · 25 seconds each · rarer answers sink deeper", w / 2, h - 22, 15,
                  C["dim"], "middle", ls=1.5))
    if not transparent:
        b.append(scanlines(w, h))
    return svg(w, h, "".join(b), SCAN_DEF)

save("logo.svg", logo())
save("logo-transparent.svg", logo(transparent=True))

# compact icon / favicon: chip with e-
def chip_icon(size=128):
    s = size; u = s / 32
    b = [f'<rect width="{s}" height="{s}" fill="{C["bg"]}"/>']
    # pins
    for i in range(5):
        p = 7 + i * 4
        for (x, y, w_, h_) in [(p, 3, 2, 4), (p, 25, 2, 4), (3, p, 4, 2), (25, p, 4, 2)]:
            b.append(f'<rect x="{x*u}" y="{y*u}" width="{w_*u}" height="{h_*u}" fill="{C["copper"]}"/>')
    b.append(f'<rect x="{7*u}" y="{7*u}" width="{18*u}" height="{18*u}" fill="{C["panel"]}" stroke="{C["cyan"]}" stroke-width="{u}"/>')
    t, tw = ptext("E", 0, 0, u * 1.6, C["cyan"])
    b.append(f'<g transform="translate({(s - tw)/2 - u}, {11.5*u})">{t}</g>')
    b.append(f'<rect x="{19*u}" y="{11*u}" width="{3*u}" height="{u}" fill="{C["pink"]}"/>')
    return svg(s, s, "".join(b))
save("icon-chip.svg", chip_icon())

# =========================================================
# 2. MASCOT — "Volt" the electron (replaces the krill)
# =========================================================

def _volt_rows(frame):
    g = [["." for _ in range(18)] for _ in range(18)]
    cx, cy, r = 8.5, 8.5, 5.6
    for y in range(18):
        for x in range(18):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                g[y][x] = "c"
    # shading on lower-right
    for y in range(18):
        for x in range(18):
            if g[y][x] == "c" and (x - cx) + (y - cy) > 4.2:
                g[y][x] = "d"
    for (x, y) in [(5, 5), (6, 5), (5, 6), (6, 4)]:
        g[y][x] = "w"
    if frame == 0:
        for (x, y) in [(6, 8), (6, 9), (11, 8), (11, 9)]:
            g[y][x] = "k"
    else:
        for (x, y) in [(6, 9), (11, 9)]:
            g[y][x] = "k"
    g[11][8] = "m"; g[11][9] = "m"
    # orbit ring: tilted ellipse, drawn in front only where outside body or lower half
    import math as _m
    tilt = 0.35 if frame == 0 else -0.35
    for t in range(0, 360, 4):
        a = _m.radians(t)
        ex, ey = 8.4 * _m.cos(a), 2.6 * _m.sin(a)
        x = int(round(cx + ex * _m.cos(tilt) - ey * _m.sin(tilt)))
        y = int(round(cy + ex * _m.sin(tilt) + ey * _m.cos(tilt)))
        if 0 <= x < 18 and 0 <= y < 18:
            front = _m.sin(a) > 0
            if g[y][x] == "." or front:
                if g[y][x] not in ("k", "m"):
                    g[y][x] = "p"
    return ["".join(r) for r in g]
VOLT_A = _volt_rows(0)
VOLT_B = _volt_rows(1)
VOLT_PAL = {'c': C["cyan"], 'd': '#2fb8d6', 'w': C["white"], 'k': C["bg"], 'm': C["pink"], 'p': C["amber"]}

def volt(frame, px=10, glow=True):
    rows = VOLT_A if frame == 0 else VOLT_B
    s = 18 * px
    defs = (f'<radialGradient id="g"><stop offset="0" stop-color="{C["cyan"]}" stop-opacity=".45"/>'
            f'<stop offset="1" stop-color="{C["cyan"]}" stop-opacity="0"/></radialGradient>')
    b = []
    if glow:
        b.append(f'<circle cx="{s*0.47}" cy="{s*0.47}" r="{s*0.5}" fill="url(#g)"/>')
    b.append(sprite(rows, 0, 0, px, VOLT_PAL))
    # minus sign badge (electron charge)
    b.append(f'<rect x="{14*px}" y="{px}" width="{3*px}" height="{px}" fill="{C["pink"]}"/>')
    return svg(s, s, "".join(b), defs)

save("mascot-volt-frame1.svg", volt(0))
save("mascot-volt-frame2.svg", volt(1))

# animated version (CSS step animation inside SVG)
def volt_anim(px=10):
    s = 18 * px
    a = sprite(VOLT_A, 0, 0, px, VOLT_PAL); bb = sprite(VOLT_B, 0, 0, px, VOLT_PAL)
    style = ('<style>.a{animation:f 0.8s steps(1) infinite}.b{animation:f 0.8s steps(1) infinite reverse}'
             '@keyframes f{0%{opacity:1}50%{opacity:0}}'
             '.bob{animation:bob 1.6s ease-in-out infinite}@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(6px)}}</style>')
    defs = (f'<radialGradient id="g"><stop offset="0" stop-color="{C["cyan"]}" stop-opacity=".45"/>'
            f'<stop offset="1" stop-color="{C["cyan"]}" stop-opacity="0"/></radialGradient>')
    body = (style + f'<g class="bob"><circle cx="{s*0.47}" cy="{s*0.47}" r="{s*0.5}" fill="url(#g)"/>'
            f'<g class="a">{a}</g><g class="b">{bb}</g>'
            f'<rect x="{14*px}" y="{px}" width="{3*px}" height="{px}" fill="{C["pink"]}"/></g>')
    return svg(s, s + 10, body, defs)
save("mascot-volt-animated.svg", volt_anim())

# =========================================================
# 3. ZONES (9) — the abstraction stack
# =========================================================
ZONES = [
 # (id, name, subtitle, depth label, bg top, bg bottom, accent)
 ("01", "USER SPACE",        "apps · UI · the stuff everyone sees", "10 µm",  "#9fd3ff", "#4a7fb8", C["white"]),
 ("02", "FRAMEWORK & OS",    "libraries · runtimes · packages",     "1 µm",   "#4a7fb8", "#24456e", C["amber"]),
 ("03", "KERNEL & FIRMWARE", "drivers · bootloaders · syscalls",    "250 nm", "#24456e", "#152a47", C["green"]),
 ("04", "ASSEMBLY & ISA",    "opcodes · registers · hex",           "90 nm",  "#152a47", "#0f1f37", C["amber"]),
 ("05", "MICROARCHITECTURE", "pipelines · caches · branch predictors","22 nm",  "#0f1f37", "#0b1729", C["violet"]),
 ("06", "RTL & LOGIC",       "gates · flip-flops · clocks",         "7 nm",   "#0b1729", "#08111f", C["cyan"]),
 ("07", "THE TRANSISTOR",    "source · gate · drain · oxide",       "3 nm",   "#08111f", "#060d18", C["copper"]),
 ("08", "SILICON & DOPING",  "lattice · n-type · p-type",           "0.5 nm", "#060d18", "#050a14", C["pink"]),
 ("09", "BARE METAL",        "electrons · tunnelling · the floor",  "0.1 nm", "#050a14", "#020408", C["cyan"]),
]

TW, TH = 480, 270
rnd = random.Random(7)

def z_user(a):
    b = []
    # desktop window
    b.append(f'<rect x="110" y="60" width="260" height="150" fill="#e8f4ff" stroke="#24456e" stroke-width="4"/>')
    b.append(f'<rect x="110" y="60" width="260" height="22" fill="#24456e"/>')
    for i, col in enumerate([C["pink"], C["amber"], C["green"]]):
        b.append(f'<rect x="{120+i*16}" y="68" width="8" height="8" fill="{col}"/>')
    # app tiles
    for i in range(3):
        for j in range(2):
            col = [C["cyan"], C["pink"], C["amber"], C["violet"], C["green"], "#4a7fb8"][i*2+j]
            b.append(f'<rect x="{135+i*76}" y="{98+j*52}" width="56" height="40" fill="{col}"/>')
    # cursor
    cur = ["k.....","kk....","kwk...","kwwk..","kwwwk.","kwwwwk","kwwkkk","kk.kw.","k...kw"]
    b.append(sprite(cur, 300, 160, 4, {'k': "#0b1628", 'w': "#ffffff"}))
    # pixel clouds
    for (cx, cy) in [(40, 40), (400, 30), (420, 200)]:
        b.append(f'<rect x="{cx}" y="{cy}" width="48" height="8" fill="#ffffff" opacity=".7"/>'
                 f'<rect x="{cx+8}" y="{cy-8}" width="28" height="8" fill="#ffffff" opacity=".7"/>')
    return "".join(b)

def z_framework(a):
    b = []
    # stacked dependency boxes (npm hell)
    rows = [(1, 0), (2, 1), (3, 2), (4, 3)]
    labels = ["app", "react", "lodash", "left-pad"]
    for r, (n, _) in enumerate(rows):
        for i in range(n):
            x = 240 - n * 45 + i * 90; y = 50 + r * 46
            b.append(f'<rect x="{x}" y="{y}" width="80" height="36" fill="#0e1a2e" stroke="{a}" stroke-width="3"/>')
            b.append(f'<rect x="{x}" y="{y}" width="80" height="8" fill="{a}" opacity=".5"/>')
            b.append(mono(labels[r] if i == 0 else "pkg", x + 40, y + 27, 11, C["white"], "middle"))
    return "".join(b)

def z_kernel(a):
    b = [f'<rect x="70" y="40" width="340" height="190" fill="#03070d" stroke="{a}" stroke-width="3"/>']
    lines = ["[ 0.000000] booting kernel...", "[ 0.004211] mem: 16384 MB OK",
             "[ 0.019876] irq: 64 lines mapped", "[ 0.120003] loading driver i2c0",
             "[ 0.250144] mount /dev/root", "[ 0.300517] init: pid 1 started", "root@metal:~# _"]
    for i, l in enumerate(lines):
        b.append(mono(l, 84, 66 + i * 23, 13, a if i < 6 else C["white"]))
    return "".join(b)

def z_asm(a):
    b = []
    ins = ["MOV  R0, #0x01", "LDR  R1, [R2]", "ADD  R0, R0, R1", "CMP  R0, #0xFF", "BNE  loop", "STR  R0, [R3]", "BX   LR"]
    for i, l in enumerate(ins):
        addr = f"0x{0x8000 + i*4:04X}"
        b.append(mono(addr, 60, 50 + i * 28, 14, C["dim"]))
        b.append(mono(" ".join(f"{rnd.randint(0,255):02X}" for _ in range(4)), 140, 50 + i * 28, 14, "#3a5a80"))
        b.append(mono(l, 270, 50 + i * 28, 14, a))
    return "".join(b)

def z_uarch(a):
    b = []
    stages = ["IF", "ID", "EX", "MEM", "WB"]
    for r in range(5):
        for s, st in enumerate(stages):
            x = 60 + (r + s) * 50; y = 40 + r * 34
            if x > 420: continue
            b.append(f'<rect x="{x}" y="{y}" width="46" height="28" fill="{a}" opacity="{0.35 + 0.13*s}"/>')
            b.append(mono(st, x + 23, y + 19, 11, C["white"], "middle"))
    # cache grid
    for i in range(8):
        for j in range(3):
            col = a if rnd.random() > .5 else "#1e3a5f"
            b.append(f'<rect x="{300 + i*18}" y="{200 + j*14}" width="14" height="10" fill="{col}"/>')
    b.append(mono("L1$", 300, 196, 11, C["dim"]))
    return "".join(b)

def z_logic(a):
    b = []
    w = f'stroke="{a}" stroke-width="4" fill="none"'
    # AND gate
    b.append(f'<path d="M110 70h40a30 30 0 0 1 0 60h-40z" {w}/>')
    b.append(f'<path d="M60 85h50M60 115h50M180 100h50" {w}/>')
    # NOT gate
    b.append(f'<path d="M230 80l40 20-40 20z" {w}/><circle cx="276" cy="100" r="6" {w}/>')
    b.append(f'<path d="M282 100h40v60h40" {w}/>')
    # flip flop box
    b.append(f'<rect x="362" y="140" width="70" height="80" {w}/>')
    b.append(mono("D  Q", 397, 170, 13, C["white"], "middle"))
    b.append(mono("CLK", 397, 205, 11, C["dim"], "middle"))
    # clock waveform
    d = "M40 230"
    for i in range(7):
        d += "v-24h22v24h22"
    b.append(f'<path d="{d}" stroke="{C["pink"]}" stroke-width="3" fill="none"/>')
    return "".join(b)

def z_transistor(a):
    b = []
    # substrate
    b.append(f'<rect x="60" y="150" width="360" height="90" fill="#3a2a5a"/>')
    b.append(mono("p-substrate", 240, 228, 12, C["white"], "middle", .8))
    # source/drain wells
    for x, lab in [(80, "n+ SOURCE"), (300, "n+ DRAIN")]:
        b.append(f'<rect x="{x}" y="150" width="100" height="40" fill="{C["pink"]}" opacity=".8"/>')
        b.append(mono(lab, x + 50, 175, 11, C["bg"], "middle", weight="700"))
    # oxide + gate
    b.append(f'<rect x="170" y="138" width="140" height="12" fill="#c9d6e8"/>')
    b.append(f'<rect x="180" y="82" width="120" height="56" fill="{a}"/>')
    b.append(mono("GATE", 240, 116, 13, C["bg"], "middle", weight="700"))
    # contacts
    for x in (120, 240, 340):
        b.append(f'<rect x="{x-6}" y="40" width="12" height="{42 if x==240 else 110}" fill="#8aa0b8"/>')
    # channel glow
    b.append(f'<rect x="180" y="150" width="120" height="6" fill="{C["cyan"]}"/>')
    return "".join(b)

def z_silicon(a):
    b = []
    sp = 44
    for i in range(10):
        for j in range(5):
            x = 50 + i * sp + (sp // 2 if j % 2 else 0); y = 40 + j * 46
            if x > 450: continue
            if i < 9:
                b.append(f'<rect x="{x}" y="{y+5}" width="{sp}" height="3" fill="#24456e"/>')
            if j < 4:
                b.append(f'<rect x="{x+5}" y="{y}" width="3" height="46" fill="#24456e"/>')
    for i in range(10):
        for j in range(5):
            x = 50 + i * sp + (sp // 2 if j % 2 else 0); y = 40 + j * 46
            if x > 450: continue
            kind = "Si"; col = "#5b7a9c"
            if (i, j) in [(3, 1), (7, 3)]: kind, col = "P", a
            if (i, j) in [(5, 2), (1, 4)]: kind, col = "B", C["amber"]
            b.append(f'<rect x="{x-6}" y="{y-6}" width="26" height="26" fill="{col}"/>')
            b.append(mono(kind, x + 7, y + 12, 10, C["bg"], "middle", weight="700"))
    return "".join(b)

def z_quantum(a):
    b = []
    # potential barrier
    b.append(f'<rect x="220" y="60" width="40" height="170" fill="#1e3a5f"/>')
    b.append(mono("BARRIER", 240, 52, 10, C["dim"], "middle"))
    # wavefunction: big on left, decays through barrier, small on right (pixel-sampled)
    for x in range(40, 450, 6):
        if x < 220: amp = 60
        elif x < 260: amp = 60 * math.exp(-(x - 220) / 14)
        else: amp = 60 * math.exp(-40 / 14)
        y = 145 + amp * math.sin(x / 14)
        b.append(f'<rect x="{x}" y="{int(y)}" width="6" height="6" fill="{a}"/>')
    # probability cloud dots
    for _ in range(90):
        x = rnd.gauss(120, 50); y = rnd.gauss(145, 35)
        b.append(f'<rect x="{int(x)}" y="{int(y)}" width="3" height="3" fill="{C["violet"]}" opacity=".6"/>')
    for _ in range(8):
        x = rnd.gauss(360, 25); y = rnd.gauss(145, 20)
        b.append(f'<rect x="{int(x)}" y="{int(y)}" width="3" height="3" fill="{C["violet"]}" opacity=".6"/>')
    b.append(mono("ψ", 400, 90, 26, a))
    return "".join(b)

ZDRAW = [z_user, z_framework, z_kernel, z_asm, z_uarch, z_logic, z_transistor, z_silicon, z_quantum]

def zone_tile(idx, standalone=True, oy=0):
    zid, name, sub, depth, top, bot, acc = ZONES[idx]
    gid = f"zg{idx}"
    defs = (f'<linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
            f'<stop offset="1" stop-color="{bot}"/></linearGradient>')
    dark_text = idx == 0
    b = [f'<rect width="{TW}" height="{TH}" fill="url(#{gid})"/>', ZDRAW[idx](acc)]
    lab_col = C["navy"] if dark_text else acc
    # header label
    t, _ = ptext(f"{zid} {name}", 16, 14, 2, lab_col)
    b.append(t)
    b.append(mono(depth, TW - 14, 26, 12, C["navy"] if dark_text else C["dim"], "end"))
    b.append(mono(sub, 16, TH - 10, 11, C["navy"] if dark_text else C["dim"], opacity=.9))
    body = "".join(b)
    if standalone:
        return svg(TW, TH, body, defs)
    return f'<g transform="translate(0,{oy})"><defs>{defs}</defs>{body}</g>'

for i in range(9):
    save(f"zone-{ZONES[i][0]}-{ZONES[i][1].lower().replace(' & ', '-').replace(' ', '-')}.svg", zone_tile(i))

# =========================================================
# 4. FULL DESCENT BACKDROP with depth markers (trivia)
# =========================================================
MARKERS = [
 (0,   "── the surface. everyone lives here"),
 (0.5, "a human hair is ~70,000 nm wide ──"),
 (1,   "── 1971: the Intel 4004 was built at 10 µm"),
 (1.5, "most devs never go below this line ──"),
 (2,   "── THE KERNEL ZONE"),
 (2.5, "the bootloader runs before anything you wrote ──"),
 (3,   "── visible light can't resolve features this small"),
 (3.5, "every program you've run ends up as these ──"),
 (4,   "── THE MICROARCH ZONE"),
 (4.5, "branch predictors guess right most of the time ──"),
 (5,   "── billions of these switch every second"),
 (5.5, "EUV lithography light: 13.5 nm ──"),
 (6,   "── THE TRANSISTOR ZONE"),
 (6.5, "the gate oxide is only a few atoms thick ──"),
 (7,   "── silicon's lattice constant: 0.543 nm"),
 (7.5, "one stray dopant atom changes everything ──"),
 (8,   "── THE QUANTUM ZONE. electrons ignore walls here"),
 (8.5, "bare metal — a perfect teardown ends here ──"),
]

def backdrop():
    SH = 360; W = TW; H = SH * 9
    b = []
    for i in range(9):
        zid, name, sub, depth, top, bot, acc = ZONES[i]
        gid = f"bd{i}"
        b.append(f'<defs><linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/>'
                 f'<stop offset="1" stop-color="{bot}"/></linearGradient></defs>')
        oy = i * SH
        b.append(f'<rect y="{oy}" width="{W}" height="{SH}" fill="url(#{gid})"/>')
        b.append(f'<g transform="translate(0,{oy+50}) scale(1,0.92)">{ZDRAW[i](acc)}</g>')
        lab = C["navy"] if i == 0 else acc
        b.append(ptext(f"{zid} {name}", 16, oy + 14, 2, lab)[0])
        b.append(mono(depth, W - 14, oy + 26, 12, C["navy"] if i == 0 else C["dim"], "end"))
    for pos, text in MARKERS:
        sec = int(pos); half = pos - sec
        y = sec * SH + (48 if half == 0 else 345)
        right = text.endswith("──")
        col = C["navy"] if sec == 0 else C["white"]
        b.append(mono(text, W - 10 if right else 10, y, 11, col, "end" if right else "start", .85))
    for i in range(0, H, 30):
        b.append(f'<rect x="{W-4}" y="{i}" width="4" height="2" fill="{C["dim"]}" opacity=".6"/>')
    return svg(W, H, "".join(b) + scanlines(W, H, .05), SCAN_DEF)
save("descent-backdrop.svg", backdrop())

# =========================================================
# 5. RARITY TIERS
# =========================================================
TIERS = [
 # label, points, color, icon rows, blurb
 ("HELLO WORLD", 10, C["dim"],
  ["..k..k..", "........", ".kkkkkk.", ".k....k.", ".kkkkkk.", "........"], "everyone typed it first"),
 ("COPY-PASTED", 15, "#8aa0b8",
  ["kkkk....", "k..kkkk.", "k..k..k.", "kkkk..k.", "...k..k.", "...kkkk."], "felt clever. stack overflow had it."),
 ("TEXTBOOK", 30, C["green"],
  [".kkkkk..", ".k...kk.", ".k.k.kk.", ".k...kk.", ".kkkkkk.", "..kkkkk."], "straight out of the syllabus"),
 ("DATASHEET", 60, C["amber"],
  ["kkkkkk..", "k....kk.", "k.kk..k.", "k.....k.", "k.kkk.k.", "kkkkkkk."], "page 47, footnote 3"),
 ("ERRATA", 85, C["pink"],
  ["...k....", "..kkk...", "..k.k...", ".kk.kk..", ".k...k..", "kkkkkkk."], "the bug the vendor admitted to"),
 ("BARE METAL", 100, C["cyan"],
  ["k.k.k.k.", "kkkkkkkk", "k......k", "k.kkkk.k", "k......k", "kkkkkkkk"], "one in a billion transistors"),
]

def tier_badge(i, w=360, h=64):
    lab, pts, col, icon, blurb = TIERS[i]
    b = [f'<rect x="2" y="2" width="{w-4}" height="{h-4}" fill="{C["panel"]}" stroke="{col}" stroke-width="3"/>',
         f'<rect x="2" y="2" width="8" height="{h-4}" fill="{col}"/>',
         sprite(icon, 22, 14, 5, {'k': col})]
    t, tw = ptext(lab, 74, 14, 3, col)
    b.append(t)
    pt, pw = ptext(f"+{pts}", 0, 0, 3, C["white"])
    b.append(f'<g transform="translate({w - 18 - pw},14)">{pt}</g>')
    b.append(mono(blurb, 74, 52, 11, C["dim"]))
    return svg(w, h, "".join(b))

for i, t in enumerate(TIERS):
    save(f"tier-{i+1}-{t[0].lower().replace(' ', '-')}.svg", tier_badge(i))

# small inline tag (like "RARE · 60" in-game)
def tier_tag(i):
    lab, pts, col, *_ = TIERS[i]
    s = f"{lab} · {pts}"
    w = len(s) * 8 + 24
    return svg(w, 24, f'<rect width="{w}" height="24" fill="none"/>' +
               f'<rect x="0" y="11" width="10" height="2" fill="{col}"/>' + mono(s, 16, 16, 12, col, ls=1.5))
for i, t in enumerate(TIERS):
    save(f"tag-{i+1}-{t[0].lower().replace(' ', '-')}.svg", tier_tag(i))

# =========================================================
# 6. HUD + GAME SCREEN MOCKUP
# =========================================================
def panel(x, y, w, h, title, value, col):
    out = [f'<path d="M{x+8} {y}h{w-16}l8 8v{h-16}l-8 8h-{w-16}l-8-8v-{h-16}z" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="2"/>',
           mono(title, x + w / 2, y + 18, 10, C["dim"], "middle", ls=3)]
    t, tw = ptext(value, 0, 0, 3, col)
    out.append(f'<g transform="translate({x + (w - tw)/2},{y+28})">{t}</g>')
    return "".join(out)

def hud(W=800, H=100):
    b = [panel(20, 14, 150, 66, "DEPTH", "412NM", C["cyan"]), panel(W - 170, 14, 150, 66, "SCORE", "288", C["pink"])]
    for i in range(7):
        col = C["pink"] if i < 3 else "none"
        b.append(f'<rect x="{W/2 - 70 + i*20}" y="24" width="14" height="14" fill="{col}" stroke="{C["dim"]}" stroke-width="2"/>')
    b.append(mono("PROMPT 4 OF 7", W / 2, 58, 10, C["dim"], "middle", ls=3))
    return svg(W, H, "".join(b))
save("hud-top.svg", hud())

def input_bar(W=800, H=90):
    b = []
    # timer ring
    cx, cy, r = 90, 45, 26
    b.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="4"/>')
    circ = 2 * math.pi * r
    b.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{C["cyan"]}" stroke-width="4" '
             f'stroke-dasharray="{circ*0.64:.1f} {circ:.1f}" transform="rotate(-90 {cx} {cy})" shape-rendering="auto"/>')
    b.append(mono("16", cx, cy + 6, 16, C["white"], "middle", weight="700"))
    b.append(f'<rect x="130" y="20" width="490" height="50" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="2"/>')
    b.append(f'<rect x="146" y="32" width="2" height="26" fill="{C["cyan"]}"/>')
    b.append(mono("type one answer…", 156, 51, 16, C["dim"]))
    b.append(f'<rect x="132" y="66" width="{490*0.64:.0f}" height="3" fill="{C["cyan"]}"/>')
    b.append(f'<rect x="630" y="20" width="120" height="50" fill="{C["pink"]}"/>')
    t, tw = ptext("SINK", 0, 0, 3, C["bg"])
    b.append(f'<g transform="translate({690 - tw/2},35)">{t}</g>')
    return svg(W, H, "".join(b))
save("input-bar.svg", input_bar())

def start_button(W=600, H=80):
    b = [f'<rect x="3" y="3" width="{W-6}" height="{H-6}" fill="{C["panel"]}" stroke="{C["cyan"]}" stroke-width="3"/>',
         f'<rect x="9" y="9" width="{W-18}" height="{H-18}" fill="none" stroke="{C["cyan"]}" stroke-width="1" opacity=".4"/>']
    s = "▼ BEGIN TEARDOWN ▼"
    t, tw = ptext(s, 0, 0, 3, C["white"], spacing=2)
    b.append(f'<g transform="translate({(W-tw)/2},{(H-21)/2})">{t}</g>')
    return svg(W, H, "".join(b))
save("button-begin-teardown.svg", start_button())

def prompt_card(W=520, H=150):
    b = [f'<rect x="2" y="2" width="{W-4}" height="{H-4}" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="3" opacity=".96"/>',
         mono("PROMPT 4 OF 7", 26, 36, 11, C["pink"], ls=3)]
    t, _ = ptext("NAME A TYPE OF BRIDGE", 26, 56, 4, C["white"])
    b.append(t)
    b.append(mono("▼ rarer answers sink deeper ▼", 26, 122, 12, C["dim"]))
    return svg(W, H, "".join(b))

def _pt(s, x, y, px, col=None):
    return ptext(s, x, y, px, col or C["white"])[0]
# patch: ptext needs fill; redefine prompt card cleanly
def prompt_card(W=520, H=150):
    b = [f'<rect x="2" y="2" width="{W-4}" height="{H-4}" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="3" opacity=".96"/>',
         mono("PROMPT 4 OF 7", 26, 36, 11, C["pink"], ls=3),
         _pt("NAME A TYPE OF BRIDGE", 26, 58, 3.5),
         mono("▼ rarer answers sink deeper ▼", 26, 122, 12, C["dim"])]
    return svg(W, H, "".join(b))
save("prompt-card.svg", prompt_card())

def answer_reveal(W=520, H=70):
    b = [f'<rect x="0" y="34" width="{W}" height="2" fill="{C["amber"]}" opacity=".5" stroke-dasharray="6 6"/>']
    for x in range(0, W, 12):
        b.append(f'<rect x="{x}" y="34" width="6" height="2" fill="{C["amber"]}"/>')
    b.append(f'<rect x="90" y="12" width="210" height="46" fill="{C["panel"]}" stroke="{C["line"]}" stroke-width="2"/>')
    b.append(mono("“BASCULE” ▼", 195, 42, 18, C["amber"], "middle", weight="700"))
    b.append(mono("DATASHEET · 60", W - 10, 30, 12, C["amber"], "end", ls=1.5))
    return svg(W, H, "".join(b))
save("answer-reveal.svg", answer_reveal())

# =========================================================
# 7. TITLE SCREEN (surface hero) — replaces sky + boat
# =========================================================
def title_screen(W=1200, H=760):
    defs = SCAN_DEF + (f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ff"/>'
                       f'<stop offset=".55" stop-color="#7fb3e6"/><stop offset=".56" stop-color="{C["navy"]}"/>'
                       f'<stop offset="1" stop-color="{C["bg"]}"/></linearGradient>')
    b = [f'<rect width="{W}" height="{H}" fill="url(#sky)"/>']
    # pixel sun = glowing CPU die
    b.append(f'<rect x="{W-240}" y="10" width="120" height="120" fill="#ffe08a" opacity=".9"/>')
    b.append(f'<rect x="{W-228}" y="22" width="96" height="96" fill="#ffd25e"/>')
    for i in range(6):
        b.append(f'<rect x="{W-236+i*20}" y="-2" width="8" height="12" fill="#ffd25e"/>'
                 f'<rect x="{W-236+i*20}" y="130" width="8" height="12" fill="#ffd25e"/>')
    # clouds
    for (cx, cy, s) in [(60, 90, 1.4), (420, 60, 1), (40, 300, 0.8), (1040, 300, 0.9)]:
        b.append(f'<g transform="translate({cx},{cy}) scale({s})" fill="#fff" opacity=".85">'
                 f'<rect x="0" y="16" width="120" height="16"/><rect x="16" y="0" width="64" height="16"/>'
                 f'<rect x="80" y="8" width="24" height="8"/></g>')
    # logo
    px = 16; word = "BARE METAL"; tw = pwidth(word, px); x0 = (W - tw) // 2; y0 = 150
    b.append(ptext(word, x0 - 5, y0, px, C["pink"], opacity=.85)[0])
    b.append(ptext(word, x0 + 5, y0 + 2, px, C["cyan"], opacity=.85)[0])
    b.append(ptext(word, x0, y0, px, "#ffffff")[0])
    sub = "THE DAILY TEARDOWN"
    b.append(ptext(sub, (W - pwidth(sub, 4, 2)) // 2, y0 + 140, 4, "#24456e", spacing=2)[0])
    b.append(mono("7 prompts · 25 seconds each · rarer answers sink deeper", W / 2, y0 + 200, 17, "#24456e", "middle", ls=1.5))
    # surface = PCB edge with components (replaces boat on water)
    sy = int(H * 0.555)
    b.append(f'<rect x="0" y="{sy}" width="{W}" height="10" fill="{C["green"]}" opacity=".85"/>')
    b.append(f'<rect x="0" y="{sy+10}" width="{W}" height="4" fill="{C["copper"]}"/>')
    # laptop on the "surface"
    lx = 300
    b.append(f'<rect x="{lx}" y="{sy-64}" width="96" height="60" fill="{C["navy"]}"/>'
             f'<rect x="{lx+6}" y="{sy-58}" width="84" height="48" fill="{C["cyan"]}"/>'
             f'<rect x="{lx-14}" y="{sy-4}" width="124" height="6" fill="#24456e"/>')
    b.append(f'<rect x="{lx+14}" y="{sy-48}" width="40" height="4" fill="{C["navy"]}"/>'
             f'<rect x="{lx+14}" y="{sy-38}" width="56" height="4" fill="{C["navy"]}"/>'
             f'<rect x="{lx+14}" y="{sy-28}" width="28" height="4" fill="{C["navy"]}"/>')
    # Volt peeking below surface
    b.append(f'<g transform="translate({lx+150},{sy+10})">{sprite(VOLT_A, 0, 0, 3, VOLT_PAL)}</g>')
    # trace lines going down
    for i, x in enumerate(range(40, W, 90)):
        d = f"M{x} {sy+14}v{30 + (i%3)*20}h{30 if i%2 else -30}v{H}"
        b.append(f'<path d="{d}" stroke="{C["line"]}" stroke-width="3" fill="none" opacity=".7"/>')
    # buttons
    bx = (W - 560) // 2; by = sy + 70
    b.append(f'<rect x="{bx}" y="{by}" width="560" height="64" fill="{C["panel"]}" stroke="{C["cyan"]}" stroke-width="3"/>')
    s = "▼ BEGIN TEARDOWN ▼"; t, tw2 = ptext(s, 0, 0, 3, "#fff", spacing=2)
    b.append(f'<g transform="translate({bx + (560-tw2)/2},{by+21})">{t}</g>')
    b.append(mono("TEARDOWN #001", bx, by + 92, 11, C["dim"], ls=2))
    for k, lab in enumerate(["UNLIMITED ∞", "THEMED PACKS", "ARCHIVE ⟲"]):
        x = bx + 560 - (k + 1) * 130
        b.append(f'<rect x="{x}" y="{by+78}" width="120" height="26" fill="none" stroke="{C["line"]}" stroke-width="2"/>')
        b.append(mono(lab, x + 60, by + 96, 10, C["dim"], "middle", ls=1.5))
    b.append(scanlines(W, H, .05))
    return svg(W, H, "".join(b), defs)
save("title-screen.svg", title_screen())

# =========================================================
# 8. SHARE CARD
# =========================================================
def share_card(W=1200, H=630):
    b = [f'<rect width="{W}" height="{H}" fill="{C["bg"]}"/>']
    # depth gradient bar on left
    for i in range(9):
        top = ZONES[i][4]
        b.append(f'<rect x="0" y="{i*H/9:.1f}" width="28" height="{H/9+1:.1f}" fill="{top}"/>')
    b.append(ptext("BARE METAL", 80, 60, 8, C["pink"], opacity=.8)[0])
    b.append(ptext("BARE METAL", 84, 62, 8, C["cyan"], opacity=.8)[0])
    b.append(ptext("BARE METAL", 82, 60, 8, "#fff")[0])
    b.append(mono("TEARDOWN #001 · 05 DEC 2026", 82, 150, 20, C["dim"], ls=3))
    # 7 result squares
    cols = [C["cyan"], C["amber"], C["pink"], C["green"], C["dim"], C["pink"], C["amber"]]
    labs = ["100", "60", "85", "30", "10", "85", "60"]
    for i, (c, l) in enumerate(zip(cols, labs)):
        x = 82 + i * 110
        b.append(f'<rect x="{x}" y="200" width="90" height="90" fill="{c}"/>')
        b.append(mono(l, x + 45, 258, 28, C["bg"], "middle", weight="700"))
    b.append(mono("DEPTH REACHED", 82, 360, 16, C["dim"], ls=3))
    b.append(ptext("0.4 NM", 82, 380, 12, C["cyan"])[0])
    b.append(mono("SILICON & DOPING ZONE", 82, 500, 22, C["pink"], ls=3))
    b.append(mono("rarer answers sink deeper → baremetal.game", 82, 560, 18, C["dim"]))
    b.append(f'<g transform="translate({W-300},{H-330})">{sprite(VOLT_A, 0, 0, 16, VOLT_PAL)}</g>')
    b.append(scanlines(W, H, .05))
    return svg(W, H, "".join(b), SCAN_DEF)
save("share-card.svg", share_card())

# =========================================================
# 9. PALETTE swatch
# =========================================================
def palette():
    names = list(C.items()); W = 140 * 7; H = 2 * 130
    b = [f'<rect width="{W}" height="{H}" fill="{C["bg"]}"/>']
    for i, (k, v) in enumerate(names):
        x = (i % 7) * 140; y = (i // 7) * 130
        b.append(f'<rect x="{x+10}" y="{y+10}" width="120" height="80" fill="{v}" stroke="{C["line"]}" stroke-width="2"/>')
        b.append(mono(k, x + 10, y + 108, 12, C["white"]))
        b.append(mono(v, x + 10, y + 124, 11, C["dim"]))
    return svg(W, H, "".join(b))
save("palette.svg", palette())

print(sorted(os.listdir(OUT)))
