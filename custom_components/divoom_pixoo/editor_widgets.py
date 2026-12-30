"""Shared drawing primitives for editor-created progress bars and gauges."""
import math


def widget_fraction(value, minimum, maximum):
    """Normalize a numeric sensor reading; unavailable readings return None."""
    try:
        value, minimum, maximum = map(float, (value, minimum, maximum))
        if not all(map(math.isfinite, (value, minimum, maximum))) or maximum <= minimum:
            return None
        return max(0.0, min(1.0, (value - minimum) / (maximum - minimum)))
    except (ValueError, TypeError):
        return None


def draw_widget(canvas, component):
    x, y = component["position"]
    w, h = component["size"]
    if not (0 <= x < 64 and 0 <= y < 64 and 1 <= w <= 64-x and 1 <= h <= 64-y):
        raise ValueError("Widget must fit the display")
    fraction = widget_fraction(component.get("value"), component.get("min", 0), component.get("max", 100))
    color = component["color"]
    background = component.get("background", [35, 35, 35])
    if component["type"] == "progress":
        canvas.draw_filled_rectangle((x, y), (x+w-1, y+h-1), background)
        filled = round(w * (fraction or 0))
        if filled:
            canvas.draw_filled_rectangle((x, y), (x+filled-1, y+h-1), color)
        return
    # A semicircular gauge: the lower edge contains the dial's centre.
    rx, ry = (w-1)/2, h-1
    if rx < 1 or ry < 1:
        return
    for py in range(h):
        for px in range(w):
            dx, dy = (px-rx)/rx, (ry-py)/ry
            radius = math.hypot(dx, dy)
            if 0.70 <= radius <= 1.04:
                pos = 1 - math.atan2(dy, dx) / math.pi
                canvas.draw_pixel((x+px, y+py), color if fraction is not None and pos <= fraction else background)
