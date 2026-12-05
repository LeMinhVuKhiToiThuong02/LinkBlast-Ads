"""Builds the Google Ads playable: copies the game's art at the size the ad needs, checks the files against Google's
rules for App campaigns (support.google.com/google-ads/answer/9981650) and zips them.

    py -3 playable-1/build.py      (needs Pillow, NumPy and lameenc)
"""
import base64
import re
import sys
import wave
import zipfile
from pathlib import Path

import lameenc
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"
# The game project sits next to this folder (E:/Code/Unity/FlowTreeClone): its sprites and palette are the source art.
SPRITES = HERE.parents[1] / "FlowTreeClone" / "Assets" / "Game" / "Sprites"
AUDIO = SPRITES.parent / "Audio"
ZIP = HERE / "dist" / "link-blast-google-ads-1.zip"

# The ad's picture: the game's sprite, and the longest side it needs.
ART = {"block": ("Block", 192), "shine": ("BlockShine", 192), "hand": ("TutorialHand", 320), "logo": ("TitleLogo", 720)}
ART.update({f"symbol{i}": (f"Symbol_{i:02}", 96) for i in range(10)})
ART.update({f"flag{i}": (f"FlagShine_{i}", 192) for i in range(4)})
ART.update({"flagnode": ("Flag_0", 192), "flagfill": ("FlagFill", 192), "flagbase": ("FlagBase", 192),
            "flagbaseshine": ("FlagBaseShine", 192), "flagneck": ("FlagNeck", 256)})

for skin in ("planet", "neon"):
    name = skin.capitalize()
    ART.update({f"{skin}fill": (f"{name}Fill", 192), f"{skin}base": (f"{name}Base", 192),
                f"{skin}baseshine": (f"{name}BaseShine", 192), f"{skin}piece": (f"{name}Piece", 64)})
ART["planetneck"] = ("PlanetNeck", 256)

# Finished nodes, one for each color a level uses: how many, and their size (the Neon board has tiny cells).
NODES = {"planet": (7, 192), "neon": (14, 112)}

# 0.4 see-through white in the game looks like 0.56 in a browser.
LINEAR_LOOK = 0.63
SEE_THROUGH = {"shine", "flagbaseshine", "planetbaseshine", "neonbase", "neonbaseshine"}

# The music: mono MP3 at this bitrate, and the level where a sample counts as sound (a share of full scale).
MUSIC_KBPS = 64
LOUD_ENOUGH = 0.02

MAX_BYTES = 5 * 1024 * 1024
MAX_FILES = 512
FILE_TYPES = {".css", ".gif", ".html", ".jpeg", ".js", ".png", ".svg"}
EXTERNAL_ALLOWED = (
    "https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js",
    "https://fonts.googleapis.com/",
)


def export_art():
    for name, (sprite, side) in ART.items():
        image = Image.open(SPRITES / f"{sprite}.png").convert("RGBA")
        image.thumbnail((side, side), Image.LANCZOS)
        if name in SEE_THROUGH:
            image = stronger(image)
        image.save(SRC / f"{name}.png", optimize=True)
    export_nodes()


def export_music():
    """Each level's skin music from the game, as MP3 inside music.js: Google's ZIP takes no audio files.
    lead: where the sound starts in the game's file, so the player can find the MP3's encoder delay and loop seamlessly."""
    skins = dict.fromkeys(re.findall(r"skin: '(\w+)'", (SRC / "levels.js").read_text(encoding="utf-8")))
    entries = []
    for skin in skins:
        # A skin without its own music has the game's usual one, as in AudioPlayer.
        own = AUDIO / f"music_{skin}.wav"
        with wave.open(str(own if own.is_file() else AUDIO / "music_loop.wav")) as source:
            rate, channels, frames = source.getframerate(), source.getnchannels(), source.readframes(source.getnframes())
        samples = np.frombuffer(frames, dtype="<i2").reshape(-1, channels)
        encoder = lameenc.Encoder()
        encoder.set_bit_rate(MUSIC_KBPS)
        encoder.set_in_sample_rate(rate)
        encoder.set_channels(1)
        encoder.set_quality(2)
        mp3 = encoder.encode(samples.mean(axis=1).astype("<i2").tobytes()) + encoder.flush()
        lead = int(np.argmax(np.abs(samples).max(axis=1) > LOUD_ENOUGH * 32767))
        entries.append(f"  {skin}: {{ seconds: {len(samples) / rate}, lead: {lead / rate}, "
                       f"mp3: '{base64.b64encode(mp3).decode()}' }},")
    header = "// Made by build.py from the game's Audio/music_<skin>.wav.\nconst MUSIC = {\n"
    (SRC / "music.js").write_text(header + "\n".join(entries) + "\n};\n", encoding="utf-8")


def stronger(image):
    """The game blends in linear color space, where see-through light looks stronger than in a browser."""
    image.putalpha(image.getchannel("A").point([round(255 * (a / 255) ** LINEAR_LOOK) for a in range(256)]))
    return image


def export_nodes():
    palette = [[float(v) for v in rgb] for rgb in re.findall(
        r"- \{r: (\S+), g: (\S+), b: (\S+), a: 1\}", (SPRITES.parent / "Palette.asset").read_text(encoding="utf-8"))]
    for skin, (count, side) in NODES.items():
        for i in range(count):
            body = pixels(f"{skin.capitalize()}_{i}")
            body[..., :3] *= linear(np.array(palette[i]))
            image = over(pixels(f"{skin.capitalize()}Shine_{i}"), body)
            image.thumbnail((side, side), Image.LANCZOS)
            stronger(image).save(SRC / f"{skin}{i}.png", optimize=True)


def linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def pixels(sprite):
    """A sprite as 0 to 1, its colors in linear space."""
    values = np.asarray(Image.open(SPRITES / f"{sprite}.png").convert("RGBA")).astype(float) / 255
    values[..., :3] = linear(values[..., :3])
    return values


def over(top, bottom):
    """Lays one picture over another as the game does: in linear space."""
    a, b = top[..., 3:], bottom[..., 3:] * (1 - top[..., 3:])
    alpha = a + b
    color = (top[..., :3] * a + bottom[..., :3] * b) / np.maximum(alpha, 1e-6)
    srgb = np.where(color <= 0.0031308, color * 12.92, 1.055 * np.maximum(color, 1e-9) ** (1 / 2.4) - 0.055)
    return Image.fromarray((np.concatenate([srgb, alpha], 2).clip(0, 1) * 255).round().astype("uint8"), "RGBA")


def problems(files):
    found = []
    html = (SRC / "index.html").read_text(encoding="utf-8")
    head = html.split("</head>")[0]
    if f'<script type="text/javascript" src="{EXTERNAL_ALLOWED[0]}"></script>' not in head:
        found.append("the ExitApi script tag is not in the head")
    if not re.search(r'<meta name="ad\.orientation" content="(portrait|landscape|portrait,landscape)">', head):
        found.append("the ad.orientation tag is missing or wrong")
    # Google takes only explicit end tags: <path></path>, never <path/>.
    if re.search(r"<[a-zA-Z][^<>]*/>", html):
        found.append("index.html has a self-closing tag")
    if "ExitApi.exit()" not in (SRC / "game.js").read_text(encoding="utf-8"):
        found.append("nothing calls ExitApi.exit()")
    # A browser quietly drops rules around a misplaced brace: the button could lose its look and its taps.
    depth = 0
    for brace in re.findall(r"[{}]", (SRC / "style.css").read_text(encoding="utf-8")):
        depth += 1 if brace == "{" else -1
        if depth < 0:
            break
    if depth != 0:
        found.append("style.css has a misplaced brace")
    if re.search(r"<i?frame\b", html):
        found.append("frames are not allowed")
    if len(files) > MAX_FILES:
        found.append(f"{len(files)} files, over {MAX_FILES}")
    for file in files:
        if file.suffix not in FILE_TYPES or not re.fullmatch(r"[A-Za-z0-9._-]+", file.name):
            found.append(f"file type or name not allowed: {file.name}")
        if file.suffix in {".html", ".css", ".js"}:
            for url in re.findall(r"https?://[^\s\"')]+", file.read_text(encoding="utf-8")):
                if not url.startswith(EXTERNAL_ALLOWED):
                    found.append(f"{file.name} uses {url}")
    for name in re.findall(r'(?:src|href)="([^":#][^":]*)"', html):
        if not (SRC / name).is_file():
            found.append(f"index.html uses {name}, which does not exist")
    return found


def main():
    export_art()
    export_music()
    files = sorted(SRC.iterdir())
    found = problems(files)
    if found:
        sys.exit("Not built:\n- " + "\n- ".join(found))
    ZIP.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for file in files:
            archive.write(file, file.name)
    size = ZIP.stat().st_size
    if size > MAX_BYTES:
        ZIP.unlink()
        sys.exit(f"Not built: {size} bytes, over {MAX_BYTES}")
    print(f"{ZIP.relative_to(HERE.parent)}: {len(files)} files, {size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
