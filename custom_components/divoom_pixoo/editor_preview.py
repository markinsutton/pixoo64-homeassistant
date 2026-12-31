"""Render editor-supported components into an offline 64x64 pixel buffer."""
import base64
from io import BytesIO
from PIL import Image

from homeassistant.helpers.template import Template, TemplateError

from .editor_widgets import draw_widget
from .pages.solar import draw_solar, resolve_solar, UnconfiguredSolar
from .pixoo64 import Pixoo, FontManager
from .pixoo64._colors import render_color


class PreviewCanvas(Pixoo):
    """Use the same drawing primitives without constructing a network device."""

    def __init__(self):
        self.size = 64
        self.pixel_count = 4096
        self.debug = False
        self.fill()

    def push(self):
        raise RuntimeError("Preview cannot send data to a display")

    def rgb_bytes(self):
        return bytes(self._Pixoo__buffer)


def resolve_preview(hass, page):
    """Resolve supported templates on the HA event loop; never fetch URLs or files."""
    variables = {}
    warnings = []
    for key, value in (page.get("variables") or {}).items():
        try:
            variables[key] = Template(str(value), hass).async_render(variables=variables)
        except (TemplateError, TypeError, ValueError):
            warnings.append("A page variable could not be rendered.")
    resolved = []
    for c in page.get("components") or []:
        try:
            kind = c.get("type")
            if kind not in ("text", "rectangle", "image", "progress", "gauge"):
                warnings.append("Advanced elements are omitted from the preview.")
                continue
            if kind == "image" and not c.get("image_data"):
                warnings.append("External images are omitted from the preview.")
                continue
            item = dict(c)
            item["position"] = [int(Template(str(n), hass).async_render(variables=variables)) for n in c["position"]]
            if kind == "text":
                item["content"] = str(Template(str(c["content"]), hass).async_render(variables=variables))
                item["color"] = render_color(c.get("color"), hass, variables=variables)
            elif kind == "rectangle":
                item["size"] = [int(Template(str(n), hass).async_render(variables=variables)) for n in c["size"]]
                item["color"] = render_color(c.get("color"), hass, variables=variables)
                item["filled"] = bool(Template(str(c.get("filled", True)), hass).async_render(variables=variables))
            elif kind in ("progress", "gauge"):
                item["value"] = Template(str(c.get("value", 0)), hass).async_render(variables=variables)
            resolved.append(item)
        except (TemplateError, TypeError, ValueError, KeyError, AttributeError):
            warnings.append("An element could not be rendered.")
    return resolved, list(dict.fromkeys(warnings))


def render_preview(components, font_manager=None):
    """Use the actual Pixoo font renderer and offline drawing operations."""
    canvas = PreviewCanvas()
    fonts = font_manager or FontManager.get_instance()
    warnings = []
    for c in components:
        try:
            x, y = c["position"]
            if c["type"] == "text":
                canvas.draw_text(c["content"][:1024], (x, y), c["color"],
                                 fonts.get_font(c.get("font", "")), c.get("align", "").lower())
            elif c["type"] == "rectangle":
                w, h = c["size"]
                # Clip rectangles before drawing to bound work even for old YAML.
                x1, y1 = max(0, x), max(0, y)
                x2, y2 = min(63, x+w-1), min(63, y+h-1)
                if x1 > x2 or y1 > y2:
                    continue
                if c.get("filled", True):
                    canvas.draw_filled_rectangle((x1, y1), (x2, y2), c["color"])
                else:
                    for a, b in [((x1,y1),(x2,y1)),((x2,y1),(x2,y2)),
                                 ((x2,y2),(x1,y2)),((x1,y2),(x1,y1))]:
                        canvas.draw_line(a, b, c["color"])
            elif c["type"] in ("progress", "gauge"):
                draw_widget(canvas, c)
            elif c["type"] == "image":
                data = base64.b64decode(c["image_data"], validate=True)
                if len(data) > 65536:
                    raise ValueError("Image too large")
                with Image.open(BytesIO(data)) as im:
                    if im.format != "PNG" or im.width > 64 or im.height > 64:
                        raise ValueError("Preview requires a small PNG")
                    canvas.draw_image(im, (x, y))
        except (ValueError, TypeError, KeyError, OSError, AttributeError):
            warnings.append("An element could not be drawn.")
    return base64.b64encode(canvas.rgb_bytes()).decode("ascii"), list(dict.fromkeys(warnings))

def resolve_solar_preview(hass, page):
    """Report incomplete/invalid solar data without logging or inventing values."""
    try:
        return resolve_solar(hass, page), []
    except UnconfiguredSolar:
        return None, ["Configure all solar readings to preview this page."]
    except (TemplateError, ValueError, TypeError, KeyError):
        return None, ["A solar reading is unavailable or invalid."]


def render_solar_preview(readings, font_manager=None):
    """Draw the actual solar layout without touching a physical display."""
    canvas = PreviewCanvas()
    warnings = []
    fonts = font_manager or FontManager.get_instance()
    if readings is not None:
        try:
            draw_solar(canvas, readings, fonts.get_font("PICO_8"), fonts.get_font("GICKO"))
        except (ValueError, TypeError, KeyError, OSError, AttributeError):
            warnings.append("Solar layout could not be drawn.")
    return base64.b64encode(canvas.rgb_bytes()).decode("ascii"), warnings
