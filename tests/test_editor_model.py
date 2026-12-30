"""Tests for safe page editing and concurrent configuration changes."""
import pytest
from custom_components.divoom_pixoo.editor_model import revision, validate_pages

TEXT = {"type": "text", "content": "{{ states('sensor.example') }}",
        "position": [0, 4], "color": [255, 255, 255], "font": "PICO_8"}
RECT = {"type": "rectangle", "position": [0, 0], "size": [64, 64],
        "color": [0, 1, 2], "filled": True}


def test_valid_pages():
    validate_pages([{"page_type": "clock", "id": 182},
                    {"page_type": "components", "components": [TEXT, RECT]}], [])


@pytest.mark.parametrize("component", [
    {**TEXT, "position": [-1, 0]},
    {**TEXT, "position": [64, 0]},
    {**TEXT, "color": [256, 0, 0]},
    {**RECT, "position": [1, 0]},
    {**RECT, "size": [0, 1]},
    {"type": "image", "image_url": "https://example.com/image.png"},
])
def test_invalid_new_component(component):
    with pytest.raises(ValueError):
        validate_pages([{"page_type": "components", "components": [component]}], [])


def test_preserve_advanced_existing_data():
    advanced = {"page_type": "PV", "power": "{{ states('sensor.example') }}"}
    image = {"type": "image", "image_path": "/config/example.png", "position": [0, 0]}
    custom = {"page_type": "components", "components": [image]}
    validate_pages([custom, advanced, {**custom, "components": [image, TEXT]}], [advanced, custom])


def test_no_pages_allowed():
    validate_pages([], [{"page_type": "clock", "id": 182}])


def test_revision_changes_and_order_independent():
    assert revision({"a": 1, "b": 2}) == revision({"b": 2, "a": 1})
    assert revision({"a": 1}) != revision({"a": 2})


def test_invalid_page_limit_and_duration():
    with pytest.raises(ValueError):
        validate_pages([{"page_type": "clock", "id": 1}] * 65, [])
    with pytest.raises(ValueError):
        validate_pages([{"page_type": "clock", "id": 1, "duration": 0}], [])


def test_advanced_metadata_controls_preserve_content():
    old = {"page_type": "weather", "duration": 2.5, "enabled": "{{ true }}",
           "weather_entity": "weather.home"}
    validate_pages([{**old, "enabled": False}], [old])
    validate_pages([{**old, "duration": 20}], [old])
    with pytest.raises(ValueError, match="Advanced page content"):
        validate_pages([{**old, "weather_entity": "weather.other"}], [old])


SOLAR = {"page_type": "PV", "power": 0, "storage": 50, "discharge": -1,
         "powerhousetotal": "{{ states('sensor.house_power') }}", "vomNetz": 0,
         "time": "{{ now().strftime('%H:%M') }}"}


def test_solar_page_configuration_and_validation():
    validate_pages([SOLAR], [])
    placeholder = {**SOLAR, "power": "{{ states('sensor.YOUR_SENSOR') }}"}
    validate_pages([placeholder], [placeholder])
    validate_pages([{**placeholder, "enabled": False}], [placeholder])
    with pytest.raises(ValueError, match="Configure all solar readings"):
        validate_pages([placeholder], [])
    with pytest.raises(ValueError, match="Configure all solar readings"):
        validate_pages([{**placeholder, "enabled": True}], [{**placeholder, "enabled": False}])
    with pytest.raises(ValueError, match="Configure all solar readings"):
        validate_pages([{**SOLAR, "storage": ""}], [])
    with pytest.raises(ValueError, match="Unknown solar page fields"):
        validate_pages([{**SOLAR, "extra": 42}], [])
    validate_pages([{**SOLAR, "enabled": False, "extra": 42}], [{**SOLAR, "extra": 42}])


def test_solar_placeholder_does_not_render_or_mutate(caplog):
    from unittest.mock import Mock, patch
    from custom_components.divoom_pixoo.pages.solar import solar, _warn_unconfigured
    page = {**SOLAR, "power": "{{ states('sensor.YOUR_SENSOR') }}"}
    original = page.copy()
    device = Mock()
    _warn_unconfigured.cache_clear()
    try:
        with patch("custom_components.divoom_pixoo.pages.solar.Template") as template:
            solar(device, None, page, None, None)
            solar(device, None, page, None, None)
            template.assert_not_called()
        assert page == original
        assert caplog.text.count("Solar page contains missing readings") == 1
        device.draw_text.assert_not_called()
    finally:
        _warn_unconfigured.cache_clear()


def test_unavailable_solar_reading_does_not_crash_or_mutate():
    from unittest.mock import Mock, patch
    from custom_components.divoom_pixoo.pages.solar import solar
    page = SOLAR.copy()
    device = Mock()
    with patch("custom_components.divoom_pixoo.pages.solar.Template") as template:
        template.return_value.async_render.return_value = "unavailable"
        solar(device, None, page, None, None)
    assert page == SOLAR
    device.draw_text.assert_not_called()
