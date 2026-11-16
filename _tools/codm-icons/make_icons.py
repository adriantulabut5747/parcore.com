"""CODM nav pictures (Nov 14 2026, Adrian: "you draw them"). Run: python _tools/codm-icons/make_icons.py

Hand-drawn SVG (no game files: the wiki renders didn't fit the site), lit top-left, a dark rim + drop shadow
like the CoC / Clash Royale nav art, palette = gunmetal, olive, brass and the site red (#c23b3b).
Rendered by headless Chrome at 512px, saved at 128px webp into site/icons/codm-nav/. The SVGs are kept in
_tools/codm-icons/svg/ (edit THIS file, not them).

  lobby        Care Package: olive airdrop crate, steel frame, red smoke flare curling up    (Lobby tab)
  loadouts     AK crossed with a combat knife                                                 (Loadouts tab)
  attachments  Holographic sight, red ring reticle on the glass                               (Attachments tab)
  tools        Wrench crossed with a red-handled screwdriver                                   (Tools tab)
  mp           UAV drone from above                         br         Parachute dropping a soldier
  ar smg sniper lmg shotgun marksman pistol                 one gun per class (Attachments rows)
  bot-checker  Robot head, red visor slit                   color-codes  Spray can + coloured spray
  gun-stats    Pistol / rifle / sniper rounds as a bar chart season      C4 with a red LED timer
  sensitivity  Phone with crosshair + gyro arcs
"""

import os
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', 'site')
OUT = os.path.join(SITE, 'icons', 'codm-nav')
SVG_DIR = os.path.join(HERE, 'svg')
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
SIZE, RENDER = 128, 512
K = '#0b0c0f'  # outline ink

# Shared paint. Each icon is its own SVG document, so ids never collide.
DEFS = '''
<filter id="f" x="-15%" y="-15%" width="130%" height="135%" color-interpolation-filters="sRGB">
  <feMorphology in="SourceAlpha" operator="dilate" radius="1.7" result="d"/>
  <feFlood flood-color="#060708"/><feComposite in2="d" operator="in" result="rim"/>
  <feGaussianBlur in="d" stdDeviation="2.4" result="b"/><feOffset in="b" dy="3.2" result="bo"/>
  <feFlood flood-color="#000" flood-opacity=".6"/><feComposite in2="bo" operator="in" result="sh"/>
  <feMerge><feMergeNode in="sh"/><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>
<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
<linearGradient id="met" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b929d"/><stop offset=".45" stop-color="#4c525b"/><stop offset="1" stop-color="#262a30"/></linearGradient>
<linearGradient id="metL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa1ac"/><stop offset=".5" stop-color="#5d636d"/><stop offset="1" stop-color="#2f333a"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c3c9d2"/><stop offset=".55" stop-color="#7e8590"/><stop offset=".8" stop-color="#b9bfc8"/><stop offset="1" stop-color="#5d636d"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e09a5a"/><stop offset=".5" stop-color="#a7642f"/><stop offset="1" stop-color="#5f3415"/></linearGradient>
<linearGradient id="tan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2cfa3"/><stop offset=".5" stop-color="#b49d70"/><stop offset="1" stop-color="#76633f"/></linearGradient>
<linearGradient id="olive" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a4ab62"/><stop offset=".5" stop-color="#6e7439"/><stop offset="1" stop-color="#3e4320"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08a80"/><stop offset=".45" stop-color="#c83e3e"/><stop offset="1" stop-color="#6e1a1d"/></linearGradient>
<linearGradient id="rub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c616a"/><stop offset="1" stop-color="#1e2024"/></linearGradient>
<linearGradient id="hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="cylRed" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e1517"/><stop offset=".3" stop-color="#f08a80"/><stop offset=".55" stop-color="#c83e3e"/><stop offset="1" stop-color="#4a1012"/></linearGradient>
<linearGradient id="cylSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b515a"/><stop offset=".32" stop-color="#f4f6f9"/><stop offset=".6" stop-color="#9aa1ab"/><stop offset="1" stop-color="#3a3f47"/></linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a5212"/><stop offset=".3" stop-color="#fbe08f"/><stop offset=".55" stop-color="#d09a34"/><stop offset="1" stop-color="#6e4810"/></linearGradient>
<linearGradient id="copper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b2f12"/><stop offset=".3" stop-color="#f3b48a"/><stop offset=".55" stop-color="#c4682f"/><stop offset="1" stop-color="#5e2a10"/></linearGradient>
'''

# Stroke for the inner part lines (the outer rim comes from filter #f).
G = f'<g filter="url(#f)" stroke="{K}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">'


def svg(body, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="{RENDER}" height="{RENDER}">'
            f'<defs>{DEFS}{defs}</defs>{body}</svg>')


ICONS = {}

# ---------------------------------------------------------------- Lobby: Care Package
ICONS['lobby'] = svg(G + '''
  <!-- red smoke from the flare: one plume (no inner lines), curling up and left -->
  <g stroke="none" fill="url(#puff)">
    <circle cx="80" cy="42" r="6"/><circle cx="77" cy="33" r="8"/><circle cx="70" cy="24" r="10"/>
    <circle cx="58" cy="17" r="13"/><circle cx="44" cy="15" r="12.5"/><circle cx="34" cy="22" r="9"/>
    <circle cx="27" cy="30" r="6.5"/><circle cx="52" cy="27" r="9"/>
  </g>
  <path d="M30,22 Q34,10 46,9 Q54,6 62,10 Q72,12 77,22" fill="none" stroke="#ffc9be" stroke-width="2.6" opacity=".7"/>
  <path d="M41,27 Q48,22 56,25 M60,31 Q66,28 72,32" fill="none" stroke="#7d1d20" stroke-width="1.6" opacity=".6"/>
  <polygon points="64,46 108,65 64,84 20,65" fill="url(#ctop)" stroke="#2c3036" stroke-width="5"/>
  <polygon points="20,65 64,84 64,120 20,101" fill="url(#cleft)" stroke="#2c3036" stroke-width="5"/>
  <polygon points="64,84 108,65 108,101 64,120" fill="url(#cright)" stroke="#2c3036" stroke-width="5"/>
  <!-- steel frame shine on the near edges -->
  <path d="M20,65 L64,84 L108,65 M64,84 L64,120" fill="none" stroke="#8d949e" stroke-width="1.6"/>
  <!-- planks -->
  <path d="M20,77 L64,96 M20,89 L64,108" fill="none" stroke="#3d421f" stroke-width="1.2" opacity=".8"/>
  <path d="M64,96 L108,77 M64,108 L108,89" fill="none" stroke="#2b2f15" stroke-width="1.2" opacity=".8"/>
  <!-- strap over the top + down the faces -->
  <polygon points="40,55 46,52.5 90,71.5 84,74" fill="#262a1a" stroke="none"/>
  <polygon points="84,74 90,71.5 90,109 84,111.6" fill="#1d2013" stroke="none"/>
  <!-- stencil star on the left face -->
  <g transform="matrix(44,19,0,36,20,65)" stroke="none">
    <path d="M.5,.22 L.57,.43 L.79,.43 L.61,.56 L.68,.78 L.5,.65 L.32,.78 L.39,.56 L.21,.43 L.43,.43 Z" fill="#e9e6d4" opacity=".8"/>
  </g>
  <!-- corner bolts -->
  <g fill="#c9ced6" stroke="none"><circle cx="64" cy="84" r="2.1"/><circle cx="20" cy="65" r="2.1"/><circle cx="108" cy="65" r="2.1"/><circle cx="64" cy="46" r="2.1"/><circle cx="20" cy="101" r="2.1"/><circle cx="108" cy="101" r="2.1"/><circle cx="64" cy="120" r="2.1"/></g>
  <!-- flare canister on top -->
  <rect x="76" y="47" width="8" height="15" rx="1.5" fill="url(#cylRed)"/>
  <ellipse cx="80" cy="47" rx="4" ry="1.6" fill="#ffd2c8"/>
</g>
<circle cx="80" cy="44" r="4.5" fill="#ffb199" filter="url(#glow)" opacity=".9"/>
''', '''
<linearGradient id="puff" gradientUnits="userSpaceOnUse" x1="30" y1="6" x2="70" y2="46"><stop offset="0" stop-color="#ff9a8c"/><stop offset=".5" stop-color="#d4433f"/><stop offset="1" stop-color="#7d1d20"/></linearGradient>
<linearGradient id="ctop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4bb6c"/><stop offset="1" stop-color="#848b47"/></linearGradient>
<linearGradient id="cleft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#737a3d"/><stop offset="1" stop-color="#4f5528"/></linearGradient>
<linearGradient id="cright" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b5126"/><stop offset="1" stop-color="#30341a"/></linearGradient>
''')

# ---------------------------------------------------------------- Loadouts: AK + knife
KNIFE = '''
  <path d="M0,10 Q0,6 4,6 L26,6 L26,22 L4,22 Q0,22 0,18 Z" fill="url(#rub)"/>
  <path d="M6,6 V22 M11,6 V22 M16,6 V22 M21,6 V22" stroke="#000" stroke-width="1" opacity=".55"/>
  <rect x="26" y="1" width="5" height="26" rx="1.5" fill="url(#metL)"/>
  <path d="M31,7 L80,7 L96,14 L82,21 L31,21 Z" fill="url(#steel)"/>
  <path d="M31,17 L84,17 L82,21 L31,21 Z" fill="#e9edf2" stroke="none" opacity=".65"/>
  <path d="M36,9.5 L76,9.5" stroke="#5d636d" stroke-width="1.4"/>
'''
AK = '''
  <path d="M0,14 L34,10 L40,12 L40,22 L31,22 L5,31 L0,31 Z" fill="url(#wood)"/>
  <rect x="0" y="13" width="4" height="18" fill="#1a1c20"/>
  <path d="M38,12 L44,8.5 L84,8.5 L87,11 L87,21.5 L38,21.5 Z" fill="url(#met)"/>
  <path d="M48,21 L57,21 L53,35 L44.5,34 Z" fill="url(#wood)"/>
  <path d="M57,21 L68,21 Q71,31 78,41 L68.5,45 Q63,33 57,21 Z" fill="url(#met)"/>
  <path d="M86,13 L110,13 L110,21 L88,21 Q86,21 86,19 Z" fill="url(#wood)"/>
  <rect x="86" y="8.5" width="24" height="4.5" fill="url(#metL)"/>
  <rect x="108" y="13" width="26" height="3.6" fill="url(#met)"/>
  <path d="M120,13 L121,6 L124,6 L125,13 Z" fill="url(#met)"/>
  <rect x="131" y="11.5" width="8" height="6.6" rx="1" fill="url(#metL)"/>
  <rect x="80" y="6" width="5" height="3" fill="url(#met)"/>
  <path d="M42,11 L84,11" stroke="#fff" stroke-width="1" opacity=".35"/>
  <path d="M6,15.5 L33,12.5" stroke="#ffd6a8" stroke-width="1" opacity=".45"/>
'''
ICONS['loadouts'] = svg(G + f'''
  <g transform="translate(66,62) rotate(-140) scale(1,-1) translate(-48,-14)">{KNIFE}</g>
  <g transform="translate(63,66) rotate(-40) scale(.93) translate(-70,-24)">{AK}</g>
</g>''')

# ---------------------------------------------------------------- Attachments: holo sight
ICONS['attachments'] = svg(G + '''
  <!-- rail mount under the tube -->
  <path d="M50,84 L96,60 L104,72 L58,98 Z" fill="url(#met)"/>
  <path d="M54,100 L106,72 L110,80 L58,108 Z" fill="url(#rub)"/>
  <path d="M60,103 L106,78" stroke="#000" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>
  <circle cx="100" cy="78" r="6" fill="url(#metL)"/><circle cx="100" cy="78" r="2.2" fill="#22252a"/>
  <!-- tube: axis runs back to the upper right -->
  <path d="M42,30 L88,8 A22,27 0 0,1 88,62 L42,86 Z" fill="url(#tube)"/>
  <path d="M46,36 L88,15" stroke="#fff" stroke-width="2" opacity=".45"/>
  <path d="M58,26 L58,82 M74,18 L74,74" stroke="#14161a" stroke-width="1.4" opacity=".7"/>
  <!-- turret knobs -->
  <path d="M60,8 L72,8 L72,22 L60,22 Z" fill="url(#cylSteel)"/><ellipse cx="66" cy="8" rx="6" ry="2.4" fill="#d7dce3"/>
  <path d="M96,30 L108,30 L108,42 L96,42 Z" fill="url(#cylSteel)" transform="rotate(-62 102 36)"/>
  <!-- front ring + lens -->
  <ellipse cx="42" cy="58" rx="24" ry="28" fill="url(#ring)"/>
  <ellipse cx="42" cy="58" rx="18" ry="22" fill="url(#lens)"/>
  <path d="M30,46 Q36,38 46,38" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55"/>
  <path d="M28,68 Q34,78 46,78" fill="none" stroke="#7fd4e6" stroke-width="1.4" opacity=".4"/>
</g>
<circle cx="44" cy="58" r="6" fill="#ff3b30" filter="url(#glow)"/>
<circle cx="44" cy="58" r="3.2" fill="#ff6a5c"/>
<circle cx="43.2" cy="57.2" r="1.3" fill="#ffe1dc"/>
''', '''
<linearGradient id="tube" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#a7aeb8"/><stop offset=".45" stop-color="#555b65"/><stop offset="1" stop-color="#262a30"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59a90"/><stop offset=".5" stop-color="#c23b3b"/><stop offset="1" stop-color="#5e1517"/></linearGradient>
<radialGradient id="lens" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#5aa6b8"/><stop offset=".6" stop-color="#143039"/><stop offset="1" stop-color="#060d10"/></radialGradient>
''')

# ---------------------------------------------------------------- Tools: wrench + screwdriver
WRENCH = '''
  <path d="M12,-7 L88,-7 L88,7 L12,7 Z" fill="url(#steel)"/>
  <path d="M0,0 m-15,0 a15,15 0 1,0 30,0 a15,15 0 1,0 -30,0" fill="url(#steel)" mask="url(#jaw)"/>
  <circle cx="100" cy="0" r="13" fill="url(#steel)"/>
  <polygon points="100,-6.5 105.6,-3.25 105.6,3.25 100,6.5 94.4,3.25 94.4,-3.25" fill="#2a2e35"/>
  <path d="M20,-2.5 L82,-2.5" stroke="#5d636d" stroke-width="1.6"/>
'''
DRIVER = '''
  <path d="M0,8 Q0,0 8,0 L38,0 Q44,0 44,6 L44,22 Q44,28 38,28 L8,28 Q0,28 0,20 Z" fill="url(#red)"/>
  <path d="M8,4 V24 M16,4 V24 M24,4 V24 M32,4 V24" stroke="#4a1012" stroke-width="2" opacity=".6"/>
  <path d="M4,6 Q22,2 40,6" fill="none" stroke="#fff" stroke-width="1.6" opacity=".45"/>
  <rect x="44" y="6" width="8" height="16" rx="1.5" fill="url(#rub)"/>
  <rect x="52" y="10.5" width="44" height="7" fill="url(#steel)"/>
  <path d="M96,10.5 L106,12 L106,16 L96,17.5 Z" fill="url(#steel)"/>
'''
ICONS['tools'] = svg(G + f'''
  <g transform="translate(64,64) rotate(45) translate(-52,-14)">{DRIVER}</g>
  <g transform="translate(64,64) rotate(-45) scale(.98) translate(-50,0)">{WRENCH}</g>
</g>''', '''
<mask id="jaw" maskUnits="userSpaceOnUse" x="-20" y="-20" width="40" height="40">
  <rect x="-20" y="-20" width="40" height="40" fill="#fff"/>
  <path d="M-20,-5.5 L-3,-5.5 Q1,-5.5 1,-1.5 L1,1.5 Q1,5.5 -3,5.5 L-20,5.5 Z" fill="#000"/>
</mask>''')

# ---------------------------------------------------------------- Multiplayer: UAV
ICONS['mp'] = svg('''
<g filter="url(#f)">
  <circle cx="64" cy="64" r="58" fill="url(#radar)" stroke="#2a2e35" stroke-width="3"/>
  <path d="M64,64 L64,6 A58,58 0 0,1 114,35 Z" fill="url(#sweep)"/>
  <g fill="none" stroke="#c83e3e" stroke-width="1.2" opacity=".55"><circle cx="64" cy="64" r="40"/><circle cx="64" cy="64" r="22"/><path d="M64,8 V120 M8,64 H120"/></g>
</g>
<g fill="#ff4a3d" filter="url(#glow)"><circle cx="30" cy="40" r="3"/><circle cx="96" cy="94" r="2.6"/></g>
<g fill="#ffb3a8"><circle cx="30" cy="40" r="1.6"/><circle cx="96" cy="94" r="1.4"/></g>
''' + G + '''
  <g transform="translate(64,64) rotate(52) scale(.95)">
    <!-- wings -->
    <path d="M-56,-1 Q-60,-3 -57,-6 L-8,-15 L8,-15 L57,-6 Q60,-3 56,-1 L8,4 L-8,4 Z" fill="url(#wing)"/>
    <path d="M-50,-1 L-8,2 M50,-1 L8,2" stroke="#4b515a" stroke-width="1"/>
    <path d="M-52,-6 L-8,-13 M52,-6 L8,-13" stroke="#fff" stroke-width="1.2" opacity=".45"/>
    <!-- V tail -->
    <path d="M-3,30 L-24,42 L-22,47 L0,40 Z" fill="url(#metL)"/>
    <path d="M3,30 L24,42 L22,47 L0,40 Z" fill="url(#metL)"/>
    <!-- fuselage -->
    <path d="M0,-50 Q10,-48 10,-30 L7,38 Q0,45 -7,38 L-10,-30 Q-10,-48 0,-50 Z" fill="url(#body)"/>
    <path d="M-2.5,-40 Q0,-44 2.5,-40 L2,20 L-2,20 Z" fill="#fff" stroke="none" opacity=".35"/>
    <!-- sensor ball -->
    <circle cx="0" cy="-38" r="5" fill="#16191d"/>
    <circle cx="-1.6" cy="-39.6" r="1.6" fill="#ff6b5e" stroke="none"/>
    <!-- prop disc -->
    <ellipse cx="0" cy="45" rx="11" ry="2.6" fill="#c9ced6" opacity=".55"/>
  </g>
</g>
<g transform="translate(64,64) rotate(52) scale(.95)"><g filter="url(#glow)" fill="#ff4a3d"><circle cx="-56" cy="-3" r="3.2"/><circle cx="56" cy="-3" r="3.2"/></g>
<g fill="#ffb3a8"><circle cx="-56" cy="-3" r="1.6"/><circle cx="56" cy="-3" r="1.6"/></g></g>
''', '''
<radialGradient id="radar" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a1416"/><stop offset="1" stop-color="#120a0b"/></radialGradient>
<linearGradient id="sweep" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#ff5a4a" stop-opacity=".05"/><stop offset="1" stop-color="#ff5a4a" stop-opacity=".7"/></linearGradient>
<linearGradient id="wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd4db"/><stop offset="1" stop-color="#6f7681"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d636d"/><stop offset=".4" stop-color="#e3e7ec"/><stop offset="1" stop-color="#5d636d"/></linearGradient>
''')

# ---------------------------------------------------------------- Battle Royale: parachute
ICONS['br'] = svg(G + '''
  <!-- cords -->
  <g stroke="#2b2f36" stroke-width="1.2" fill="none">
    <path d="M14,52 L64,96 M34,58 L64,96 M54,61 L64,96 M74,61 L64,96 M94,58 L64,96 M114,52 L64,96"/>
  </g>
  <!-- canopy -->
  <g clip-path="url(#canopy)">
    <rect x="0" y="0" width="128" height="80" fill="url(#red)"/>
    <polygon points="64,-60 14,70 34,70" fill="#ece6da"/>
    <polygon points="64,-60 54,70 74,70" fill="#ece6da"/>
    <polygon points="64,-60 94,70 114,70" fill="#ece6da"/>
    <rect x="0" y="0" width="128" height="80" fill="url(#dome)" stroke="none"/>
  </g>
  <path d="M12,54 C10,10 118,10 116,54 Q105,47 94,59 Q84,51 74,62 Q64,54 54,62 Q44,51 34,59 Q23,47 12,54 Z" fill="none"/>
  <!-- soldier -->
  <circle cx="64" cy="100" r="5.2" fill="url(#olive)"/>
  <path d="M56,106 Q64,103 72,106 L70,117 L58,117 Z" fill="url(#olive)"/>
  <path d="M58,116 L55,124 L60,124 L63,117 M70,116 L73,124 L68,124 L65,117 Z" fill="#2c3036"/>
  <path d="M57,107 L50,99 M71,107 L78,99" stroke="#3e4320" stroke-width="3.4"/>
  <rect x="59" y="96.5" width="10" height="3" rx="1" fill="#1b1d22"/>
</g>''', '''
<clipPath id="canopy"><path d="M12,54 C10,10 118,10 116,54 Q105,47 94,59 Q84,51 74,62 Q64,54 54,62 Q44,51 34,59 Q23,47 12,54 Z"/></clipPath>
<radialGradient id="dome" cx=".3" cy=".1" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
''')

# ---------------------------------------------------------------- Guns (side view, tilted up like Valorant's Classic)


def gun(body, w, h, tilt=-22, scale=None):
    import math
    c, n = abs(math.cos(math.radians(tilt))), abs(math.sin(math.radians(tilt)))
    s = scale or min(118 / (w * c + h * n), 116 / (w * n + h * c), 1.6)
    return svg(G + f'<g transform="translate(64,64) rotate({tilt}) scale({s:.3f}) translate({-w / 2},{-h / 2})">{body}</g></g>')


ICONS['ar'] = gun('''
  <path d="M1,14 L22,12 L24,12 L24,26 L6,31 L1,31 Z" fill="url(#tan)"/>
  <rect x="22" y="13" width="14" height="5.5" fill="url(#met)"/>
  <path d="M34,9 L70,9 L70,18 L34,18 Z" fill="url(#met)"/>
  <path d="M36,18 L67,18 L67,23 L36,23 Z" fill="url(#met)"/>
  <path d="M34,5 L70,5 L70,9 L34,9 Z" fill="url(#metL)"/>
  <path d="M36,5 V9 M40,5 V9 M44,5 V9 M48,5 V9 M52,5 V9 M56,5 V9 M60,5 V9 M64,5 V9 M68,5 V9" stroke="#15171b" stroke-width=".9"/>
  <path d="M43,22 L51,22 L47.5,37 L39,36 Z" fill="url(#tan)"/>
  <path d="M54,22 L63,22 Q64.5,32 68,41 L60,43.5 Q57,32 54,22 Z" fill="url(#met)"/>
  <path d="M70,8 L100,8 L100,20 L70,20 Z" fill="url(#tan)"/>
  <path d="M74,11 H96 M74,14 H96 M74,17 H96" stroke="#6e5a3a" stroke-width="1"/>
  <path d="M94,8 L97,0 L100,0 L100,8 Z" fill="url(#met)"/>
  <rect x="100" y="11.5" width="18" height="3.4" fill="url(#met)"/>
  <rect x="114" y="10.3" width="9" height="5.8" rx="1" fill="url(#metL)"/>
  <rect x="38" y="1" width="6" height="4" fill="url(#met)"/>
  <path d="M36,10.5 H69 M72,9.5 H99" stroke="#fff" stroke-width="1" opacity=".35"/>
''', 124, 44)

ICONS['smg'] = gun('''
  <path d="M6,10 H32 M6,22 H32" stroke="url(#metL)" stroke-width="3.4"/>
  <path d="M6,10 H32 M6,22 H32" stroke="#14161a" stroke-width=".8" fill="none"/>
  <rect x="1" y="7" width="6" height="19" rx="2" fill="url(#rub)"/>
  <path d="M30,9 Q30,5 34,5 L78,5 Q82,5 82,9 L82,20 L30,20 Z" fill="url(#met)"/>
  <rect x="33" y="0" width="7" height="5" rx="1.5" fill="url(#metL)"/>
  <path d="M74,5 L75,-1 L80,-1 L81,5 Z" fill="url(#metL)"/>
  <path d="M36,20 L52,20 L50,25 L36,25 Z" fill="url(#met)"/>
  <path d="M39,24 L47,24 L44.5,38 L36.5,37 Z" fill="url(#rub)"/>
  <path d="M53,20 L61,20 Q65,30 72,38 L65,42 Q58,31 53,20 Z" fill="url(#met)"/>
  <path d="M62,13 L86,13 Q88,13 88,15 L88,23 Q88,25 86,25 L64,25 Z" fill="url(#rub)"/>
  <rect x="82" y="8.5" width="16" height="4.5" fill="url(#met)"/>
  <rect x="96" y="7.5" width="6" height="6.5" rx="1" fill="url(#metL)"/>
  <path d="M33,7.5 H80" stroke="#fff" stroke-width="1" opacity=".35"/>
  <path d="M66,17 H84 M66,20.5 H84" stroke="#000" stroke-width="1" opacity=".5"/>
''', 102, 42)

ICONS['sniper'] = gun('''
  <path d="M1,14 L28,15 L42,16 L46,27 L37,27 L33,22.5 L23,22.5 L6,33 L1,33 Z" fill="url(#olive)"/>
  <circle cx="30" cy="19" r="2.3" fill="#1b1d22"/>
  <rect x="40" y="13" width="28" height="9" fill="url(#met)"/>
  <path d="M55,21 L59,29" stroke="#2a2e35" stroke-width="2.4"/>
  <circle cx="59.5" cy="29.5" r="3" fill="url(#metL)"/>
  <path d="M66,14 L104,16 L104,22 L68,24 Z" fill="url(#olive)"/>
  <rect x="104" y="16.5" width="26" height="3.4" fill="url(#met)"/>
  <rect x="127" y="15" width="9" height="6.4" rx="1" fill="url(#metL)"/>
  <rect x="47" y="8" width="4" height="5" fill="url(#met)"/><rect x="75" y="8" width="4" height="6" fill="url(#met)"/>
  <rect x="42" y="1" width="46" height="7" rx="2" fill="url(#met)"/>
  <path d="M36,-2 L44,0 L44,9 L36,11 Z" fill="url(#metL)"/>
  <path d="M86,0 L98,-4 L98,13 L86,9 Z" fill="url(#metL)"/>
  <ellipse cx="98" cy="4.5" rx="2" ry="8.5" fill="#1d5a6a"/>
  <rect x="61" y="-3.5" width="7" height="4.5" rx="1" fill="url(#metL)"/>
  <path d="M45,2.8 H86" stroke="#fff" stroke-width="1" opacity=".4"/>
  <path d="M6,16 L27,16.5" stroke="#e1e6a8" stroke-width="1" opacity=".45"/>
''', 136, 37)

ICONS['lmg'] = gun('''
  <path d="M1,13 L28,14 L28,26 L6,32 L1,32 Z" fill="url(#rub)"/>
  <path d="M27,6 L76,6 L76,21 L27,21 Z" fill="url(#met)"/>
  <path d="M38,2 L72,2 L72,6 L38,6 Z" fill="url(#metL)"/>
  <path d="M50,2 Q58,-8 66,2" fill="none" stroke="url(#met)" stroke-width="3.4"/>
  <path d="M38,21 L46,21 L43,35 L35,34 Z" fill="url(#rub)"/>
  <path d="M51,21 L74,21 L74,42 L51,42 Z" fill="url(#olive)"/>
  <path d="M51,27 H74" stroke="#2f3318" stroke-width="1.2"/>
  <path d="M53,23 H72" stroke="#fff" stroke-width="1" opacity=".35"/>
  <g stroke-width=".9"><rect x="45" y="22" width="3" height="7" fill="url(#brass)"/><rect x="45" y="29.5" width="3" height="7" fill="url(#brass)"/></g>
  <path d="M76,8 L106,8 L106,17 L76,17 Z" fill="url(#met)"/>
  <g fill="#0d0f12" stroke="none"><circle cx="81" cy="12.5" r="1.5"/><circle cx="87" cy="12.5" r="1.5"/><circle cx="93" cy="12.5" r="1.5"/><circle cx="99" cy="12.5" r="1.5"/></g>
  <rect x="106" y="10.8" width="18" height="3.4" fill="url(#met)"/>
  <rect x="121" y="9.5" width="8" height="6" rx="1" fill="url(#metL)"/>
  <path d="M101,17 L95,40 M103,17 L111,40" stroke="url(#metL)" stroke-width="2.6"/>
  <path d="M30,8 H75" stroke="#fff" stroke-width="1" opacity=".35"/>
''', 129, 42)

ICONS['shotgun'] = gun('''
  <path d="M1,14 L34,11 L40,13 L40,22 L31,22 L6,32 L1,32 Z" fill="url(#wood)"/>
  <rect x="0" y="13" width="4" height="19" fill="#1a1c20"/>
  <path d="M38,8 L72,8 L72,21 L38,21 Z" fill="url(#met)"/>
  <path d="M44,21 Q46,30 56,27 L56,21" fill="none" stroke="url(#met)" stroke-width="2.4"/>
  <rect x="72" y="7.5" width="54" height="5.4" fill="url(#met)"/>
  <rect x="72" y="13" width="42" height="5" fill="url(#metL)"/>
  <path d="M80,11.5 Q80,10 82,10 L104,10 Q106,10 106,11.5 L106,21 Q106,22.5 104,22.5 L82,22.5 Q80,22.5 80,21 Z" fill="url(#wood)"/>
  <path d="M84,12 V21 M88,12 V21 M92,12 V21 M96,12 V21 M100,12 V21" stroke="#5f3415" stroke-width="1.1"/>
  <circle cx="124" cy="6.6" r="1.4" fill="#e6c36a"/>
  <path d="M40,10 H71 M74,9 H125" stroke="#fff" stroke-width="1" opacity=".35"/>
  <path d="M6,15.5 L33,12.5" stroke="#ffd6a8" stroke-width="1" opacity=".45"/>
  <!-- two shells -->
  <g transform="translate(88,32) rotate(14)"><rect x="0" y="0" width="22" height="9" rx="1.5" fill="url(#shell)"/><rect x="-6" y="-.5" width="7" height="10" rx="1" fill="url(#brassV)"/></g>
  <g transform="translate(70,36) rotate(-6)"><rect x="0" y="0" width="22" height="9" rx="1.5" fill="url(#shell)"/><rect x="-6" y="-.5" width="7" height="10" rx="1" fill="url(#brassV)"/></g>
''', 128, 46).replace('</defs>', '''
<linearGradient id="shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f08a80"/><stop offset=".5" stop-color="#c83e3e"/><stop offset="1" stop-color="#6e1a1d"/></linearGradient>
<linearGradient id="brassV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe08f"/><stop offset=".5" stop-color="#d09a34"/><stop offset="1" stop-color="#6e4810"/></linearGradient>
</defs>''')

ICONS['marksman'] = gun('''
  <path d="M1,13 L30,15 L44,17 L108,17 L108,23 L54,23 L48,28 L41,28 L35,22.5 L8,32 L1,32 Z" fill="url(#wood)"/>
  <rect x="0" y="12.5" width="4" height="19.5" fill="#1a1c20"/>
  <rect x="40" y="11" width="26" height="7" fill="url(#met)"/>
  <path d="M60,17 L64,24" stroke="#2a2e35" stroke-width="2.2"/><circle cx="64.5" cy="24.5" r="2.6" fill="url(#metL)"/>
  <rect x="52" y="23" width="9" height="8" fill="url(#met)"/>
  <rect x="108" y="14.5" width="22" height="3.2" fill="url(#met)"/>
  <rect x="47" y="7" width="3.4" height="4" fill="url(#met)"/><rect x="72" y="7" width="3.4" height="10" fill="url(#met)"/>
  <rect x="44" y="1.5" width="38" height="5.5" rx="2" fill="url(#met)"/>
  <path d="M39,0 L45,1 L45,8 L39,9 Z" fill="url(#metL)"/>
  <path d="M81,1 L90,-1.5 L90,9.5 L81,7 Z" fill="url(#metL)"/>
  <ellipse cx="90" cy="4" rx="1.5" ry="5.5" fill="#1d5a6a"/>
  <path d="M46,3 H80" stroke="#fff" stroke-width="1" opacity=".4"/>
  <path d="M6,14.5 L29,16 M46,18.5 H106" stroke="#ffd6a8" stroke-width="1" opacity=".45"/>
''', 130, 33)

ICONS['pistol'] = gun('''
  <path d="M8,26 L30,26 L25,54 Q24,58 19,58 L7,58 Q2,58 3,53 Z" fill="url(#rub)"/>
  <path d="M8,32 L26,32 M7,38 L25,38 M6,44 L24,44 M5,50 L23,50" stroke="#000" stroke-width="1" opacity=".5"/>
  <path d="M30,26 L46,26 Q48,26 46,31 L42,36 L30,36" fill="none" stroke="url(#met)" stroke-width="3"/>
  <path d="M8,20 L66,20 L66,27 L8,27 Z" fill="url(#steel)"/>
  <path d="M6,6 L80,6 Q83,6 83,9 L83,20 L6,20 Q3,20 3,17 L3,9 Q3,6 6,6 Z" fill="url(#steel)"/>
  <path d="M8,9 V17 M11,9 V17 M14,9 V17 M17,9 V17" stroke="#4b515a" stroke-width="1.1"/>
  <path d="M24,9 H80" stroke="#fff" stroke-width="1.4" opacity=".75"/>
  <rect x="76" y="3" width="4" height="3" fill="url(#met)"/><rect x="6" y="3" width="6" height="3" fill="url(#met)"/>
  <path d="M1,8 L5,7 L5,14 L1,13 Z" fill="url(#met)"/>
  <circle cx="34" cy="23.5" r="1.4" fill="#2a2e35"/>
''', 84, 58, tilt=-14)

# ---------------------------------------------------------------- Bot Checker: robot head
ICONS['bot-checker'] = svg(G + '''
  <path d="M90,22 L98,8" stroke="url(#metL)" stroke-width="3"/>
  <rect x="48" y="102" width="32" height="18" rx="3" fill="url(#met)"/>
  <path d="M52,108 H76 M52,113 H76" stroke="#000" stroke-width="1.2" opacity=".6"/>
  <rect x="12" y="50" width="16" height="32" rx="5" fill="url(#met)"/>
  <rect x="100" y="50" width="16" height="32" rx="5" fill="url(#met)"/>
  <path d="M24,62 Q24,20 64,18 Q104,20 104,62 L100,88 Q96,106 64,108 Q32,106 28,88 Z" fill="url(#head)"/>
  <path d="M34,40 Q44,26 64,25 Q78,25 88,32" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55"/>
  <path d="M64,18 V44" stroke="#5d636d" stroke-width="1.2"/>
  <rect x="28" y="50" width="72" height="24" rx="10" fill="#101215"/>
  <path d="M36,84 H92" stroke="none"/>
  <g fill="#14161a" stroke="none"><rect x="46" y="84" width="36" height="3.4" rx="1.7"/><rect x="46" y="90" width="36" height="3.4" rx="1.7"/><rect x="48" y="96" width="32" height="3.4" rx="1.7"/></g>
</g>
<circle cx="98" cy="8" r="4.2" fill="#ff4a3d" filter="url(#glow)"/>
<circle cx="98" cy="8" r="2.6" fill="#ff8a7c"/>
<rect x="36" y="58" width="56" height="8" rx="4" fill="#ff3b30" filter="url(#glow)"/>
<rect x="38" y="59.5" width="52" height="5" rx="2.5" fill="#ff7b6e"/>
<rect x="48" y="60.8" width="22" height="1.8" rx=".9" fill="#ffe1dc"/>
''', '''
<linearGradient id="head" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#d7dce3"/><stop offset=".45" stop-color="#8a919c"/><stop offset="1" stop-color="#3a3f47"/></linearGradient>
''')

# ---------------------------------------------------------------- Color Codes: spray can
ICONS['color-codes'] = svg(G + '''
  <g transform="rotate(-14 52 84)">
    <rect x="30" y="52" width="44" height="66" rx="5" fill="url(#cylRed)"/>
    <rect x="30" y="72" width="44" height="22" fill="url(#cylSteel)"/>
    <path d="M30,72 H74 M30,94 H74" stroke="#000" stroke-width="1.2" opacity=".5"/>
    <path d="M32,52 Q52,38 72,52 Z" fill="url(#cylSteel)"/>
    <rect x="45" y="38" width="14" height="9" rx="2" fill="url(#rub)"/>
    <rect x="56" y="40" width="5" height="3.6" rx="1" fill="#1b1d22"/>
  </g>
  <circle cx="92" cy="26" r="10" fill="url(#pY)"/>
  <circle cx="106" cy="44" r="8.5" fill="url(#pC)"/>
  <circle cx="80" cy="14" r="6.5" fill="url(#pM)"/>
  <circle cx="110" cy="22" r="6" fill="url(#pG)"/>
  <circle cx="92" cy="54" r="5" fill="url(#pM)"/>
  <circle cx="74" cy="34" r="4.5" fill="url(#pG)"/>
</g>
<g fill="#fff" opacity=".85"><circle cx="117" cy="34" r="1.6"/><circle cx="100" cy="8" r="1.4"/><circle cx="118" cy="56" r="1.3"/><circle cx="66" cy="20" r="1.2"/></g>
''', ''.join(
    f'<radialGradient id="{i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="{a}"/><stop offset=".5" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient>'
    for i, a, b, c in (('pY', '#fff4b0', '#f5c23a', '#9a6a08'), ('pC', '#c8fbff', '#2fc4e0', '#0d5b72'),
                       ('pM', '#ffc7f2', '#e04ab8', '#7a1660'), ('pG', '#d8ffb8', '#5cc93d', '#1f6a12'))))

# ---------------------------------------------------------------- Gun Stats: rounds as a bar chart
def cartridge(x, w, case_h, tip_h, base=114):
    top = base - case_h
    neck = w * 0.62
    nx = x + (w - neck) / 2
    return f'''
  <rect x="{x}" y="{top}" width="{w}" height="{case_h}" rx="1.5" fill="url(#brass)"/>
  <rect x="{x - 1}" y="{base - 5}" width="{w + 2}" height="5" rx="1" fill="url(#brass)"/>
  <path d="M{x},{base - 8} H{x + w}" stroke="#6e4810" stroke-width="1.4"/>
  <path d="M{nx},{top} Q{nx},{top - tip_h * 0.75} {x + w / 2},{top - tip_h} Q{nx + neck},{top - tip_h * 0.75} {nx + neck},{top} Z" fill="url(#copper)"/>
  <path d="M{x},{top} H{x + w}" stroke="{K}" stroke-width="1.2"/>
'''


ICONS['gun-stats'] = svg(G + cartridge(16, 24, 28, 18) + cartridge(52, 24, 46, 26) + cartridge(88, 24, 66, 34) + '''
  <rect x="8" y="114" width="112" height="7" rx="2" fill="url(#met)"/>
  <path d="M11,116 H117" stroke="#fff" stroke-width="1" opacity=".3"/>
</g>''')

# ---------------------------------------------------------------- Season: C4 + timer
ICONS['season'] = svg(G + '''
  <polygon points="12,50 100,50 114,38 26,38" fill="url(#c4top)"/>
  <polygon points="100,50 114,38 114,94 100,106" fill="#6f5c3a"/>
  <rect x="12" y="50" width="88" height="28" fill="url(#tan)"/>
  <rect x="12" y="78" width="88" height="28" fill="url(#tan)"/>
  <!-- tape -->
  <path d="M24,50 H34 V106 H24 Z M78,50 H88 V106 H78 Z" fill="#23262b"/>
  <path d="M24,50 L38,38 H48 L34,50 Z M78,50 L92,38 H102 L88,50 Z" fill="#30343a"/>
  <path d="M100,62 L114,50 V58 L100,70 Z M100,88 L114,76 V84 L100,96 Z" fill="#1c1f23"/>
  <!-- wires -->
  <path d="M46,60 C40,40 30,34 22,40" fill="none" stroke="#c83e3e" stroke-width="3"/>
  <path d="M70,60 C76,34 92,30 96,40" fill="none" stroke="#2b5fd0" stroke-width="3"/>
  <!-- timer -->
  <rect x="38" y="58" width="52" height="34" rx="4" fill="url(#met)"/>
  <rect x="43" y="63" width="42" height="18" rx="2" fill="#2a0708"/>
  <g fill="#c9ced6" stroke="none"><circle cx="48" cy="86.5" r="2"/><circle cx="56" cy="86.5" r="2"/><circle cx="80" cy="86.5" r="2" fill="#ff5a4a"/></g>
</g>
<text x="64" y="78" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-weight="700" font-size="15" fill="#ff3b30" filter="url(#glow)">0:59</text>
<text x="64" y="78" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-weight="700" font-size="15" fill="#ff8a7c">0:59</text>
''', '''
<linearGradient id="c4top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe0bb"/><stop offset="1" stop-color="#c4ad80"/></linearGradient>
''')

# ---------------------------------------------------------------- Sensitivity: phone + gyro arcs
ICONS['sensitivity'] = svg(G + '''
  <path d="M20,30 A50,50 0 0,1 60,12" fill="none" stroke="#c83e3e" stroke-width="5"/>
  <path d="M54,4 L66,12 L54,20 Z" fill="url(#red)"/>
  <path d="M108,98 A50,50 0 0,1 68,116" fill="none" stroke="#c83e3e" stroke-width="5"/>
  <path d="M74,108 L62,116 L74,124 Z" fill="url(#red)"/>
  <g transform="rotate(-14 64 64)">
    <rect x="10" y="36" width="108" height="56" rx="10" fill="url(#metL)"/>
    <rect x="18" y="41" width="92" height="46" rx="4" fill="url(#scr)"/>
    <path d="M21,45 L60,45 L46,84 L21,84 Z" fill="#fff" stroke="none" opacity=".07"/>
    <path d="M30,78 H98" stroke="#5d636d" stroke-width="2.6"/>
    <circle cx="74" cy="78" r="4" fill="url(#red)"/>
    <circle cx="13.5" cy="64" r="1.6" fill="#1b1d22" stroke="none"/>
  </g>
</g>
<g transform="rotate(-14 64 64)" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none">
  <path d="M64,50 V56 M64,64 V70 M51,60 H57 M71,60 H77"/>
</g>
<g transform="rotate(-14 64 64)"><circle cx="64" cy="60" r="1.7" fill="#ff5a4a"/></g>
''', '''
<linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2e3a48"/><stop offset="1" stop-color="#0f141a"/></linearGradient>
''')


def render(names):
    os.makedirs(SVG_DIR, exist_ok=True)
    for n in names:
        with open(os.path.join(SVG_DIR, n + '.svg'), 'w', encoding='utf-8') as f:
            f.write(ICONS[n])
    cols = 6
    rows = (len(names) + cols - 1) // cols
    cells = ''.join(f'<img src="{n}.svg" width="{RENDER}" height="{RENDER}">' for n in names)
    html = (f'<!doctype html><html><head><style>html,body{{margin:0;background:transparent}}'
            f'body{{display:grid;grid-template-columns:repeat({cols},{RENDER}px);grid-auto-rows:{RENDER}px}}'
            f'img{{display:block}}</style></head><body>{cells}</body></html>')
    page = os.path.join(SVG_DIR, '_sheet.html')
    with open(page, 'w', encoding='utf-8') as f:
        f.write(html)
    shot = os.path.join(tempfile.mkdtemp(), 'sheet.png')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
                    '--default-background-color=00000000', f'--window-size={cols * RENDER},{rows * RENDER}',
                    f'--screenshot={shot}', 'file:///' + page.replace('\\', '/')], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(page)
    sheet = Image.open(shot).convert('RGBA')
    os.makedirs(OUT, exist_ok=True)
    for i, n in enumerate(names):
        x, y = (i % cols) * RENDER, (i // cols) * RENDER
        im = sheet.crop((x, y, x + RENDER, y + RENDER)).resize((SIZE, SIZE), Image.LANCZOS)
        im.save(os.path.join(OUT, n + '.webp'), 'WEBP', quality=92, method=6)
    print('wrote', len(names), 'icons to', os.path.normpath(OUT))


if __name__ == '__main__':
    render(sys.argv[1:] or list(ICONS))
