from homeassistant.helpers.template import Template
from homeassistant.exceptions import TemplateError
import logging
from functools import lru_cache
import math
from pathlib import Path

_LOGGER = logging.getLogger(__name__)

@lru_cache(maxsize=1)
def _warn_unconfigured():
    _LOGGER.warning("Solar page contains missing readings or example sensor IDs. Configure it in the graphical editor or disable the page.")


@lru_cache(maxsize=32)
def _warn_template_error(message):
    _LOGGER.warning("Solar template could not render: %s", message)


def solar(pixoo, hass, page_data, FONT_PICO_8, FONT_GICKO):
    pixoo.clear()
    fields = ('power', 'storage', 'discharge', 'powerhousetotal', 'vomNetz', 'time')
    if any(page_data.get(key) is None or not str(page_data.get(key, '')).strip()
           or 'sensor.your_sensor' in str(page_data.get(key, '')).lower()
           for key in fields):
        _warn_unconfigured()
        return
    page_data = {key: str(value) for key, value in page_data.items()}

    try:
        rendered_power = float(Template(page_data['power'], hass).async_render())
        rendered_storage = float(Template(page_data['storage'], hass).async_render())
        rendered_discharge = float(Template(page_data['discharge'], hass).async_render())
        rendered_powerhousetotal = float(Template(page_data['powerhousetotal'], hass).async_render())
        rendered_vomNetz = float(Template(page_data['vomNetz'], hass).async_render())
        rendered_time = str(Template(page_data['time'], hass).async_render())
        if not all(math.isfinite(value) for value in (rendered_power, rendered_storage,
                   rendered_discharge, rendered_powerhousetotal, rendered_vomNetz)):
            raise ValueError("Non-finite solar reading")
    except TemplateError as e:
        _warn_template_error(str(e))
        return
    except (ValueError, TypeError, KeyError) as e:
        _LOGGER.debug("Solar reading unavailable: %s", e)
        return  # Stop execution if there is a template error

    image_folder = str(Path(__file__).resolve().parent.parent / "img") + "/"

    battery_images = [
        (image_folder + "akku80-100.png", 80),
        (image_folder + "akku60-80.png", 60),
        (image_folder + "akku40-60.png", 40),
        (image_folder + "akku20-40.png", 20),
        (image_folder + "akku00-20.png", 0)
        ]

    green = (4, 204, 2) #discharge
    red = (255, 0, 68) #discharge
    grey = (131, 131, 131) #power vomNetz
    white = (255, 255, 255) #time
    yellow = (255, 175, 0) #power
    blue = (0, 123, 255) #powerhousetotal

    #Time
    pixoo.draw_text(rendered_time, (44, 1), white, FONT_PICO_8)

    #Power
    pixoo.draw_image(image_folder + "sunpower.png", (2, 1))

    if rendered_power >= 1:
        pixoo.draw_text(f'{rendered_power}', (17, 8), yellow, FONT_GICKO)
    else:
        pixoo.draw_text(f'{rendered_power}', (17, 8), grey, FONT_GICKO)

    if rendered_discharge <= 0:
        pixoo.draw_text(f'{rendered_discharge}', (17, 18), red, FONT_GICKO)
    else:
        pixoo.draw_text(f'{rendered_discharge}', (17, 18), green, FONT_GICKO)

    for image_path, threshold in battery_images:
        if rendered_storage >= threshold:
            pixoo.draw_image(image_path, (2, 17))
            break

    pixoo.draw_text(f"{rendered_storage}%", (17, 25), white, FONT_PICO_8)

    pixoo.draw_image(image_folder + "haus.png", (2, 33))
    pixoo.draw_text(f"{rendered_powerhousetotal}", (17, 40), blue, FONT_GICKO)

    pixoo.draw_image(image_folder + "industry.png", (2, 49))
    pixoo.draw_text(f'{rendered_vomNetz}', (17, 56), grey, FONT_GICKO)
