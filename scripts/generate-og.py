#!/usr/bin/env python3
"""Generate 1200x630 social preview images from genuine site assets."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
OUT = PUBLIC / "og"
OUT.mkdir(parents=True, exist_ok=True)

INK = (18, 23, 28)
BONE = (240, 230, 216)
STONE = (201, 162, 122)
WATER = (126, 175, 192)

def first_font(*candidates: str) -> str:
    for path in candidates:
        if Path(path).exists():
            return path
    raise FileNotFoundError("No usable font found for social preview images")


FONT_DISPLAY = first_font(
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
)
FONT_BODY = first_font(
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
)


def cover(path: Path, size: tuple[int, int]) -> Image.Image:
    image = Image.open(path).convert("RGB")
    target_w, target_h = size
    scale = max(target_w / image.width, target_h / image.height)
    resized = image.resize(
        (round(image.width * scale), round(image.height * scale)),
        Image.Resampling.LANCZOS,
    )
    left = (resized.width - target_w) // 2
    top = (resized.height - target_h) // 2
    return resized.crop((left, top, left + target_w, top + target_h))


def wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, width: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = word if not current else f"{current} {word}"
        if draw.textlength(trial, font=font) <= width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def make_card(filename: str, kicker: str, title: str, photo: Path | None = None) -> None:
    canvas = Image.new("RGB", (1200, 630), INK)
    draw = ImageDraw.Draw(canvas, "RGBA")

    if photo and photo.exists():
        panel = cover(photo, (520, 630))
        canvas.paste(panel, (680, 0))
        overlay = Image.new("RGBA", (1200, 630), (0, 0, 0, 0))
        overlay_draw = ImageDraw.Draw(overlay)
        overlay_draw.rectangle((640, 0, 760, 630), fill=(18, 23, 28, 180))
        canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")
        draw = ImageDraw.Draw(canvas)

    draw.rectangle((0, 0, 18, 630), fill=STONE)
    kicker_font = ImageFont.truetype(FONT_BODY, 28)
    title_font = ImageFont.truetype(FONT_DISPLAY, 54)
    body_font = ImageFont.truetype(FONT_BODY, 26)

    draw.text((64, 72), kicker.upper(), font=kicker_font, fill=WATER)
    y = 140
    for line in wrap(draw, title, title_font, 560 if photo else 1040):
        draw.text((64, y), line, font=title_font, fill=BONE)
        y += 68
    draw.text((64, 540), "Gustavo Garufi  ·  Remote collaboration", font=body_font, fill=STONE)
    canvas.save(OUT / filename, "JPEG", quality=88, optimize=True)


def main() -> None:
    portrait = PUBLIC / "portrait" / "gustavo.jpg"
    scratch = PUBLIC / "scratch" / "hand-tracking.jpg"
    logo = PUBLIC / "scratch" / "logo.jpg"
    xr_radar = PUBLIC / "xr-radar" / "overview.jpg"
    make_card("home.jpg", "Garufi Designs", "Full-stack software development studio", portrait)
    make_card("about.jpg", "About", "Gustavo Garufi, founder and software developer", portrait)
    make_card("contact.jpg", "Contact", "Discuss a project or a remote engineering role", portrait)
    make_card("services.jpg", "Services", "Full-stack, automation, WordPress and XR", xr_radar)
    make_card("vr-xr.jpg", "VR and XR", "Freelance Unity and Meta Quest development", scratch)
    make_card("full-stack.jpg", "Full-stack", "Laravel, PHP, JavaScript and REST APIs", portrait)
    make_card("automation.jpg", "Automation", "Python workflows, data collection and APIs", portrait)
    make_card("wordpress.jpg", "WordPress", "Custom themes, plugins, migrations and maintenance", portrait)
    make_card("scratch.jpg", "Scratch", "VR billiards for Meta Quest, built in Unity", scratch)
    make_card("xr-radar.jpg", "XR Radar", "Self-hosted discovery and analytics platform", xr_radar)
    print(f"Wrote social images to {OUT}")


if __name__ == "__main__":
    main()
