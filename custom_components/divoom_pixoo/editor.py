"""Admin-only graphical editor panel and page configuration WebSocket API."""
from copy import deepcopy
from pathlib import Path

try:
    import probatio as schema
except ImportError:  # Home Assistant releases preceding probatio.
    import voluptuous as schema

from homeassistant.components import panel_custom, websocket_api
from homeassistant.core import callback

from .const import DOMAIN, VERSION
from .editor_model import revision, validate_pages
from .editor_preview import (resolve_preview, render_preview, resolve_solar_preview,
                             render_solar_preview)

PANEL_PATH = "pixoo-editor"
MODULE_PATH = "/api/divoom_pixoo/editor.js"


async def async_setup_editor(hass):
    """Register static assets and one panel for all Pixoo devices."""
    path = str(Path(__file__).parent / "frontend" / "editor.js")
    if hasattr(hass.http, "async_register_static_paths"):
        from homeassistant.components.http import StaticPathConfig

        await hass.http.async_register_static_paths([StaticPathConfig(MODULE_PATH, path, False)])
    else:
        hass.http.register_static_path(MODULE_PATH, path, cache_headers=False)
    websocket_api.async_register_command(hass, ws_list)
    websocket_api.async_register_command(hass, ws_save)
    websocket_api.async_register_command(hass, ws_preview)
    websocket_api.async_register_command(hass, ws_show)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="pixoo-enhanced-editor",
        module_url=f"{MODULE_PATH}?v={VERSION}",
        require_admin=True,
        config_panel_domain=DOMAIN,
    )


@websocket_api.websocket_command({"type": "divoom_pixoo/editor/list"})
@websocket_api.require_admin
@callback
def ws_list(hass, connection, msg):
    """Expose only display configuration, never connection details."""
    entries = []
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.disabled_by is not None:
            continue
        entries.append({
            "entry_id": entry.entry_id,
            "title": entry.title,
            "pages": deepcopy(entry.options.get("pages_data") or []),
            "scan_interval": entry.options.get("scan_interval", 15),
            "revision": revision(entry.options),
        })
    connection.send_result(msg["id"], entries)


@websocket_api.websocket_command({
    "type": "divoom_pixoo/editor/save",
    schema.Required("entry_id"): str,
    schema.Required("revision"): str,
    schema.Required("pages"): list,
})
@websocket_api.require_admin
@callback
def ws_save(hass, connection, msg):
    """Update only page data, preserving all connection settings."""
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.disabled_by is not None:
        connection.send_error(msg["id"], "not_found", "Pixoo integration not available.")
        return
    options = dict(entry.options)
    if msg["revision"] != revision(options):
        connection.send_error(msg["id"], "conflict", "Settings changed elsewhere. Reload the editor before saving.")
        return
    try:
        validate_pages(msg["pages"], options.get("pages_data", []))
    except (ValueError, TypeError) as err:
        connection.send_error(msg["id"], "invalid_pages", str(err))
        return
    options["pages_data"] = deepcopy(msg["pages"])
    hass.config_entries.async_update_entry(entry, options=options)
    connection.send_result(msg["id"], {"revision": revision(options)})


@websocket_api.websocket_command({
    "type": "divoom_pixoo/editor/preview",
    schema.Required("entry_id"): str,
    schema.Required("page"): dict,
})
@websocket_api.async_response
@websocket_api.require_admin
async def ws_preview(hass, connection, msg):
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.disabled_by is not None:
        connection.send_error(msg["id"], "not_found", "Pixoo integration not available.")
        return
    page = msg["page"]
    kind = str(page.get("page_type", "")).lower()
    if kind not in ("custom", "components", "pv"):
        connection.send_error(msg["id"], "unsupported", "Only graphic and solar pages have an exact preview.")
        return
    try:
        # Previewing an incomplete solar draft is safe; saving still validates enabled pages.
        candidate = {**page, "enabled": False} if kind == "pv" else page
        validate_pages([candidate], entry.options.get("pages_data", []))
        fonts = hass.data.get(DOMAIN, {}).get(entry.entry_id, {}).get("font_manager")
        if kind == "pv":
            resolved, warnings = resolve_solar_preview(hass, page)
            renderer = render_solar_preview
        else:
            resolved, warnings = resolve_preview(hass, page)
            renderer = render_preview
        pixels, draw_warnings = await hass.async_add_executor_job(renderer, resolved, fonts)
    except (ValueError, TypeError, KeyError, AttributeError) as err:
        connection.send_error(msg["id"], "invalid_page", str(err))
        return
    connection.send_result(msg["id"], {"pixels": pixels, "warnings": warnings + draw_warnings})


@websocket_api.websocket_command({
    "type": "divoom_pixoo/editor/show",
    schema.Required("entry_id"): str,
    schema.Required("revision"): str,
    schema.Required("index"): int,
})
@websocket_api.async_response
@websocket_api.require_admin
async def ws_show(hass, connection, msg):
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    if entry is None or entry.domain != DOMAIN or entry.disabled_by is not None:
        connection.send_error(msg["id"], "not_found", "Pixoo integration not available.")
        return
    if msg["revision"] != revision(entry.options):
        connection.send_error(msg["id"], "conflict", "Settings changed; reload the editor.")
        return
    pages = entry.options.get("pages_data") or []
    index = msg["index"]
    if type(index) is not int or not 0 <= index < len(pages):
        connection.send_error(msg["id"], "invalid_page", "Select a saved page.")
        return
    sensor = hass.data.get(DOMAIN, {}).get(entry.entry_id, {}).get("sensor")
    if sensor is None or not sensor.available:
        connection.send_error(msg["id"], "unavailable", "Display is unavailable or still reloading.")
        return
    try:
        await sensor.async_show_saved_page(index, pages)
    except Exception:
        connection.send_error(msg["id"], "show_failed", "Display could not show this page.")
        return
    connection.send_result(msg["id"], {"shown": True})
