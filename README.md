<img src="images/logo.png" alt="Pixoo 64 logo" align="right" height="90" />

# Pixoo 64 Enhanced — Home Assistant Integration

[![Active repository](https://img.shields.io/badge/GitHub-Pixoo64%20Enhanced-blue?logo=github)](https://github.com/markinsutton/pixoo64-homeassistant)
[![HACS custom repository](https://img.shields.io/badge/HACS-Custom%20repository-orange)](https://github.com/markinsutton/pixoo64-homeassistant#optional-hacs-installation)
[![Licence](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Support the original author](https://img.shields.io/badge/Donate-Original%20author-yellow)](https://www.buymeacoffee.com/gickowtf)

Bring your Home Assistant data to life on the Divoom Pixoo 64 pixel display. Create custom 64 × 64 displays with clocks, images, live sensor readings, progress bars, gauges and notifications. Rotate pages automatically, control brightness and display power, or design your own layouts using the graphical editor.

## Features

| Feature | Description |
| --- | --- |
| Local integration | Connect to a Pixoo 64 on your local network through Home Assistant. |
| Automatic page rotation | Show multiple designs with individual display durations and conditional visibility. |
| Display controls | Switch the display on or off and adjust brightness using its Home Assistant light entity. |
| Live Home Assistant data | Display sensor readings, entity states and attributes using templates. |
| Custom graphics | Combine text, images, rectangles and templatable components on one page. |
| Built-in page types | Use clock faces, Divoom channels, GIFs, visualizers, solar/PV displays, progress bars and fuel-price displays. |
| Notifications and automations | Temporarily show a custom page in response to a Home Assistant event, then return to normal rotation. |
| Fonts and colours | Use bundled pixel fonts, custom BDF fonts, RGB colours and conditional formatting. |

## What's new in the independent integration

### Graphical page editor (Beta 3–5)

Design and manage your display from Home Assistant without needing to write every layout in YAML.

![Pixoo graphical editor showing a clock page selected, a 64 × 64 display preview and page settings](images/pixoo-editor-clock.webp)

*Screenshot of an earlier Pixoo Editor build in Home Assistant. The selected clock page illustrates the editor's basic layout; Beta 5 has additional canvas and layout controls.*

The graphical editor is a visual workspace for creating and managing the pages that rotate on your Divoom Pixoo 64:

| Area | Purpose |
| --- | --- |
| Device selector (top) | Choose the configured Pixoo 64 display to edit. |
| Pages (left) | Select, add, remove or reorder clock and graphic pages in the rotation. |
| Display preview (centre) | Preview the 64 × 64 pixel canvas and position elements on graphic pages. The built-in clock preview is illustrative, not an exact reproduction of the device's clock face. |
| Page settings (right) | Enable a page, set how long it appears, and select the clock ID for clock pages. |
| Elements (right) | Select a graphic page to create and configure visual elements such as text and rectangles. |
| Save | Apply your draft changes to the configured display's page list. |


- Open the editor from **Settings → Devices & services → Divoom Pixoo 64**, or visit `/pixoo-editor` directly while signed in as an administrator.
- Select a configured Pixoo display, create and name pages, duplicate pages, reorder them and configure display durations.
- Position text, rectangles, locally imported images, progress bars and semicircular gauges on a 64 × 64 pixel canvas.
- Set text fonts, alignment and colours; use the entity selector to insert live Home Assistant values.
- Preview graphics using the integration's font renderer and Home Assistant templates without sending preview updates to the physical display.
- Use the pixel grid, undo/redo and JSON design import/export to build and reuse layouts.
- Save changes explicitly. The editor checks for conflicting edits to prevent overwriting a newer configuration.
- Send a selected saved page to the display with **Show saved page**; normal rotation resumes afterwards.

The editor is now opened through the integration settings rather than adding an item to the Home Assistant sidebar. YAML configuration is still supported for advanced layouts and templates.

### Beta 4 improvements

| Improvement | What it adds |
| --- | --- |
| Page controls | Enable or disable existing advanced pages and set their display durations. |
| Solar/PV configuration | Configure solar page readings using Home Assistant entity selectors. |
| Gauge and progress-bar controls | Select entities for widget values and configure ranges and colours. |
| Element duplication | Copy an existing design element without recreating it manually. |

New solar pages start disabled. Configure all required readings before enabling them. Built-in clocks are illustrative in the editor; some advanced or external-image elements may be omitted from the preview. Beta 5 now includes a solar preview. Existing advanced components and templates are preserved unless explicitly changed or removed.

### Beta 5 improvements

| Improvement | What it adds |
| --- | --- |
| Solar preview | Render the solar/PV layout locally using the same layout as the physical display, with refreshes while the editor is visible and on demand. |
| Clean preview | View the design without editing overlays. |
| Snap-to-grid | Drag elements with pixel-grid snapping. |
| Keyboard positioning | Move a selected element with the arrow keys; hold Shift to move eight pixels. |
| Canvas alignment | Align selected elements against the canvas; text uses its rendering anchor, but height and selection bounds are estimated. |
| Starter layouts | Add ready-made time/date, energy or room-status graphic pages. |
| Single-page import/export | Save or reuse individual graphic designs as JSON, as well as whole designs. |

Starter layouts are added as disabled drafts without replacing existing pages. Configure the sample values and entities before enabling them. Previews do not send updates to the physical device. The existing YAML editing workflow remains available.

## Installation and migration

### Requirements

- A Divoom Pixoo 64 connected to the same reachable network as Home Assistant.
- A running Home Assistant installation.
- Administrator access for setup and the graphical editor.
- A Home Assistant backup before upgrading or changing installation sources.

### Install through HACS

Use the **independent repository**, not this older fork:

1. Open **HACS** in Home Assistant.
2. Open the three-dot menu and select **Custom repositories**.
3. Enter:

   ```text
   https://github.com/markinsutton/pixoo64-homeassistant
   ```

4. Select **Integration** as the repository type.
5. Add the repository and install a suitable version of the integration. Enable prerelease versions if you specifically want to test a beta.
6. Restart Home Assistant.
7. Go to **Settings → Devices & services** and add **Divoom Pixoo 64** if you haven't configured it already.
8. Select the discovered display or manually enter its IP address.

This is an optional HACS custom repository, not an integration in the default HACS catalogue.

### Updating an existing installation

1. Check the [independent repository's releases](https://github.com/markinsutton/pixoo64-homeassistant/releases) for the desired version.
2. If using HACS, check that the independent repository is the installation source and that the desired prerelease is selectable.
3. Back up Home Assistant before updating. Restart after installing the update and confirm the version shown by the integration.
4. If HACS continues to show an old version, check the selected release and installation source before considering a reinstall. Avoid deleting the configured device unnecessarily, to preserve its pages and entities.

### Moving from this older fork

Both projects use the same Home Assistant integration domain: `divoom_pixoo`.

1. Back up the Home Assistant configuration and existing integration files.
2. Stop HACS from managing the old repository as an installation source.
3. Install the independent integration using HACS or the manual method below.
4. Restart Home Assistant and verify your existing device, entities, page rotation and automations.

Do not run both installations simultaneously or mix files from different versions. You should not need to delete your configured Home Assistant device when changing the code source.

### Manual installation

1. Download a suitable version from the [independent repository's releases](https://github.com/markinsutton/pixoo64-homeassistant/releases).
2. Copy the entire `custom_components/divoom_pixoo` directory into the Home Assistant configuration directory, replacing the old component files rather than merging versions.
3. Ensure another installation source will not overwrite these files.
4. Restart Home Assistant and check the integration.

Manual installation does not require HACS.

## Get started

You can still configure pages manually in the integration's options. For example, rotate a clock with a custom temperature display:

```yaml
- page_type: clock
  id: 182
  duration: 15

- page_type: components
  duration: 10
  components:
    - type: text
      position: [2, 4]
      content: "TEMPERATURE"
      font: pico_8
      color: white
    - type: text
      position: [2, 20]
      content: "{{ states('sensor.example_temperature') }} C"
      font: gicko
      color: yellow
```

Replace the example sensor with one from your own Home Assistant installation.

For the complete guide, including page types, YAML examples, Home Assistant actions, templates, fonts and troubleshooting, refer to the [current README](https://github.com/markinsutton/pixoo64-homeassistant#readme).

## Documentation

| Topic | Link |
| --- | --- |
| Latest installation and setup instructions | [Current documentation](https://github.com/markinsutton/pixoo64-homeassistant#readme) |
| Graphical editor | [Beta 5 editor guide](https://github.com/markinsutton/pixoo64-homeassistant#graphical-page-editor-beta-5) |
| Clock IDs | [Clock reference](https://github.com/markinsutton/pixoo64-homeassistant/blob/main/READMES/CLOCKS.md) |
| Pixel fonts and custom BDF fonts | [Font guide](https://github.com/markinsutton/pixoo64-homeassistant/blob/main/READMES/fonts.md) |
| Full legacy Beta 2 documentation | [Previous README](https://github.com/markinsutton/pixoo-homeassistant/blob/ed92b3fb900ba959d703b33261230f71d3693435/README.md) |

## Development and support

All new development takes place in the [independent Pixoo 64 Enhanced repository](https://github.com/markinsutton/pixoo64-homeassistant).

**Release status:** 1.25.0-beta.5 is a development prerelease. The maintainer has reported a successful installation and operation of Beta 5 on a physical Pixoo 64. Earlier builds were also tested for page rotation and light control. This does not establish that every new editor feature has been independently verified on hardware. Automated validation is not a substitute for device testing.

Please use the [active issue tracker](https://github.com/markinsutton/pixoo64-homeassistant/issues) for feature requests or bug reports. Include the Home Assistant version, integration version, a description of the problem and relevant log entries with personal data, IP addresses and credentials removed.

## Credits and licence

Pixoo 64 Enhanced originated from [gickowtf/pixoo-homeassistant](https://github.com/gickowtf/pixoo-homeassistant) and is independently maintained by [markinsutton](https://github.com/markinsutton).

Thanks to the original author, [@SB2DD](https://github.com/SB2DD) and all other contributors to the original integration. See the [MIT licence](LICENSE) for details.

This is an unofficial community integration and is not affiliated with or supported by Divoom. Use it at your own risk.
