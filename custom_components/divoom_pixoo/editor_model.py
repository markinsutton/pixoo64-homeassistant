"""Validation and optimistic concurrency for the graphical page editor."""
import base64
import hashlib
from io import BytesIO
from PIL import Image
import json
import math

MAX_PAGES = 64
MAX_COMPONENTS = 100
MAX_BYTES = 512 * 1024
SOLAR_FIELDS = ('power', 'storage', 'discharge', 'powerhousetotal', 'vomNetz', 'time')
PAGE_SETTINGS = {'name', 'enabled', 'duration'}


def revision(options):
    """Detect changes from another editor or the integration's options flow."""
    raw = json.dumps(dict(options), sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(raw.encode()).hexdigest()


def _integer(value, low, high):
    return type(value) is int and low <= value <= high


def _pair(value, low, high):
    return isinstance(value, list) and len(value) == 2 and all(
        _integer(n, low, high) for n in value
    )


def _color(value):
    return isinstance(value, list) and len(value) == 3 and all(
        _integer(n, 0, 255) for n in value
    )


def validate_pages(pages, previous):
    """Validate new graphic content; preserve existing advanced YAML as-is."""
    if not isinstance(pages, list) or len(pages) > MAX_PAGES:
        raise ValueError("A maximum of 64 pages is supported by the editor.")
    if len(json.dumps(pages, ensure_ascii=False).encode()) > MAX_BYTES:
        raise ValueError("The page configuration exceeds 512 KiB.")
    previous = previous if isinstance(previous, list) else []
    old_components = [
        component
        for page in previous if isinstance(page, dict)
        for component in (page.get("components") or [])
        if isinstance(component, dict)
    ]
    for page in pages:
        if not isinstance(page, dict):
            raise ValueError("Every page must be an object.")
        name = page.get("name")
        if name is not None and (not isinstance(name, str) or len(name) > 80):
            raise ValueError("Page names must contain at most 80 characters.")
        if page in previous or any(
            {k: v for k, v in page.items() if k != "name"} ==
            {k: v for k, v in old.items() if k != "name"}
            for old in previous if isinstance(old, dict)
        ):
            continue
        kind = str(page.get("page_type", "")).lower()
        advanced = kind not in ("components", "custom", "clock", "pv")
        if advanced:
            # Permit metadata edits only on an existing advanced page.
            def body(obj):
                return {k: v for k, v in obj.items() if k not in PAGE_SETTINGS}
            if not any(body(page) == body(old) for old in previous if isinstance(old, dict)):
                raise ValueError("Advanced page content must remain unchanged.")
        duration = page.get("duration")
        if duration is not None and not (
            _integer(duration, 1, 9999)
            or isinstance(duration, str) and ("{{" in duration or "{%" in duration)
            or any(isinstance(old, dict) and old.get("duration") == duration and
                   str(old.get("page_type", "")).lower() == kind for old in previous)
        ):
            raise ValueError("Duration must be 1–9999 seconds or a template.")
        enabled = page.get("enabled", True)
        if type(enabled) is not bool and not isinstance(enabled, str):
            raise ValueError("Enabled must be a Boolean or template.")
        if advanced:
            continue
        if kind == "pv":
            # Unknown legacy keys can remain, but cannot be newly added or edited.
            def extra(obj):
                return {k: v for k, v in obj.items()
                        if k not in PAGE_SETTINGS and k not in SOLAR_FIELDS and k != "page_type"}
            if extra(page) and not any(
                str(old.get("page_type", "")).lower() == "pv" and extra(old) == extra(page)
                for old in previous if isinstance(old, dict)
            ):
                raise ValueError("Unknown solar page fields must remain unchanged.")
            for key in SOLAR_FIELDS:
                value = page.get(key, "")
                if type(value) in (int, float) and math.isfinite(value):
                    continue
                if not isinstance(value, str) or len(value) > 1024:
                    raise ValueError(f"Invalid solar page field: {key}.")
            if (str(enabled).lower() in ("true", "yes", "1", "on") or
                isinstance(enabled, str) and ("{{" in enabled or "{%" in enabled)) and any(
                not str(page.get(key, "")).strip() or "sensor.your_sensor" in str(page.get(key, "")).lower()
                for key in SOLAR_FIELDS
            ):
                raise ValueError("Configure all solar readings and replace example sensor IDs, or disable the solar page.")
            continue
        if kind == "clock":
            clock_id = page.get("id")
            if not (_integer(clock_id, 0, 999999999) or isinstance(clock_id, str)):
                raise ValueError("Clock ID must be a non-negative number or template.")
            continue
        components = page.get("components")
        if not isinstance(components, list) or len(components) > MAX_COMPONENTS:
            raise ValueError("A graphic page supports up to 100 components.")
        for component in components:
            if not isinstance(component, dict):
                raise ValueError("Every component must be an object.")
            if component in old_components:
                continue
            if not _pair(component.get("position"), 0, 63):
                raise ValueError("Component positions must be within the 64×64 display.")
            if component.get("type") == "image":
                _validate_image(component)
                continue
            if not _color(component.get("color")):
                raise ValueError("Select a valid RGB colour.")
            if component.get("type") == "text":
                if not isinstance(component.get("content"), str) or len(component["content"]) > 1024:
                    raise ValueError("Text must contain at most 1024 characters.")
                if component.get("align", "left") not in ("left", "center", "right", ""):
                    raise ValueError("Text alignment must be left, center or right.")
                if not isinstance(component.get("font", ""), str):
                    raise ValueError("Font name must be text.")
            elif component.get("type") in ("rectangle", "progress", "gauge"):
                size = component.get("size")
                pos = component["position"]
                if not _pair(size, 1, 64) or any(pos[i] + size[i] > 64 for i in range(2)):
                    raise ValueError("The rectangle must fit within the display.")
                if component.get("type") in ("progress", "gauge"):
                    lo, hi = component.get("min", 0), component.get("max", 100)
                    if any(type(n) not in (int, float) or not math.isfinite(n) or abs(n) > 1e12 for n in (lo, hi)) or hi <= lo:
                        raise ValueError("Widget maximum must exceed its minimum.")
                    value = component.get("value")
                    if not (type(value) in (int, float) and math.isfinite(value) or
                            isinstance(value, str) and len(value) <= 1024 and value.strip().startswith("{{")):
                        raise ValueError("Widget value must be numeric or a template.")
                    if not _color(component.get("background")):
                        raise ValueError("Select a valid widget background colour.")
                if type(component.get("filled", True)) is not bool:
                    raise ValueError("Rectangle fill must be a Boolean.")
            else:
                raise ValueError("Only text, rectangles, widgets and embedded PNG components can be added or edited.")


def _validate_image(component):
    """New image content is local, bounded and never a remote URL or file."""
    if set(component) - {"type", "position", "image_data"}:
        raise ValueError("New images must be embedded PNG data only.")
    raw = component.get("image_data")
    if not isinstance(raw, str) or len(raw) > 88000:
        raise ValueError("Image data must be a small embedded PNG.")
    try:
        data = base64.b64decode(raw, validate=True)
        if len(data) > 65536:
            raise ValueError("Image exceeds 64 KiB.")
        with Image.open(BytesIO(data)) as im:
            if im.format != "PNG" or not 1 <= im.width <= 64 or not 1 <= im.height <= 64:
                raise ValueError("Images must be PNG and at most 64×64.")
            im.verify()
    except (ValueError, OSError, TypeError) as err:
        raise ValueError("Invalid embedded PNG image.") from err
