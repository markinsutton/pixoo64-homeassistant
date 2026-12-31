<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/logo.png?raw=true"  title="Example of configuration.yaml"  align="right"  height="90"  />

  

# Pixoo 64 Enhanced — Home Assistant Integration

  

![HACS optional custom repository](https://img.shields.io/badge/HACS-Optional%20custom%20repository-orange)
[![Donate](https://img.shields.io/badge/donate-Coffee-yellow.svg)](https://www.buymeacoffee.com/gickowtf)
![python badge](https://img.shields.io/badge/Made%20with-Python-orange)
![last commit](https://img.shields.io/github/last-commit/markinsutton/pixoo64-homeassistant?color=red)

  
  

Custom component for easy use of a Pixoo64 within Home Assistant. With this integration you have the possibility to display different designs and personalize them with information from the Home Assistant. For example, you can use this integration to display several texts {{ templates }} and images on one page. You can also use this integration to determine how long you want to see a page, e.g. you can set the page to change every 15 seconds. In addition, you also have a light entity for switching the display on and off or changing the brightness. Last but not least, you can create automations with which you can use certain triggers to display the pages that are available to you as a push.

  

## Independent development & installation

**Pixoo 64 Enhanced** is independently maintained at [markinsutton/pixoo64-homeassistant](https://github.com/markinsutton/pixoo64-homeassistant), derived from the previous fork and the original [gickowtf/pixoo-homeassistant](https://github.com/gickowtf/pixoo-homeassistant). The original project and its contributors are credited under the existing MIT licence.

This independent repository will not be submitted to the HACS default repository list or a marketplace. GitHub is the source of development, releases, and issue tracking. HACS support is optional; the HACS workflow is an installation compatibility check, not a request for listing or publication.

**Release status:** development and validation are in progress. A passing CI run alone is not a guarantee of physical-device or current Home Assistant compatibility. Do not install a development branch on a production system just because CI is green.

### Manual installation (no HACS required)

1. Back up Home Assistant, including the existing `custom_components/divoom_pixoo` directory and configuration.
2. Download a tested release from [this repository’s GitHub releases](https://github.com/markinsutton/pixoo64-homeassistant/releases). Copy the entire `custom_components/divoom_pixoo` directory into the Home Assistant configuration directory, replacing the previous component files rather than mixing versions.
3. If the original integration was installed using HACS, stop it from managing or overwriting those same files before installing manually. Do not remove your Home Assistant integration entry or entities just to switch code sources.
4. Restart Home Assistant after backing up and validating the configuration. Existing configured devices should remain in place because the integration domain is unchanged; verify their entities and automations afterwards.
5. For a new installation, add **Divoom Pixoo 64** in Settings → Devices & services and select a discovered device or enter its IP manually.

### Optional HACS installation

Once a tested release is published, add `https://github.com/markinsutton/pixoo64-homeassistant` as an **Integration** custom repository in HACS. A marketplace listing is not required.

Use only one installation source for the `divoom_pixoo` domain. Do not install both upstream and this integration side by side or allow upstream HACS updates to overwrite our files. Back up first and preserve the existing integration configuration. If migrating from `markinsutton/pixoo-homeassistant`, remove the old HACS repository as an installation source (not the configured Home Assistant device), then install this repository and restart. Never run two installations for the same domain.

### Development and release policy

- Work in a branch and open a pull request; keep `main` available as the reviewed baseline.
- Run Python regression tests and Hassfest; retain HACS validation to support optional custom-repository installation.
- Verify compatibility with the target Home Assistant version and physical Pixoo before a production deployment.
- Publish versioned GitHub releases with release notes and rollback guidance; retain upstream attribution and the licence.
- Keep household-specific configurations, IP addresses, credentials and private sensor data out of this public repository.

## Graphical page editor (beta 5)

After installing the beta and restarting Home Assistant, administrators can open the graphical editor from the Divoom Pixoo integration in **Settings → Devices & services** (or visit `/pixoo-editor` directly). The editor does not add a sidebar item. Select a configured display, then create, name, duplicate and reorder pages, adjust duration, and edit text, rectangles, local images, progress bars and semicircular gauges. Graphic previews use the device's actual font renderer and live Home Assistant templates; no preview traffic is sent to the physical display. Built-in clocks are illustrative and advanced or external image elements may be omitted from the preview.

Import images locally (converted to embedded PNGs at up to 64 × 64 pixels); set widget values to a number or a Home Assistant template, with minimum/maximum and colours. A pixel grid, text alignment, undo/redo and JSON design import/export support editing. Imported advanced components must already be part of the current saved configuration. Changes remain local until **Save** is pressed. Saving updates only page options and checks for conflicting edits. **Show saved page** sends the selected saved page to the display and returns to normal rotation afterward; save changes first.

Beta 4 adds page enable/disable and duration controls for existing advanced pages, solar page configuration with entity selectors, an entity selector for gauges and progress bars, and element duplication. Newly added solar pages start disabled. Configure all readings before enabling them. Beta 5 adds an offline solar preview using the same layout as the display, refreshed while the editor is visible (and on demand), a clean preview mode, snap-to-grid dragging, arrow-key movement (Shift for eight pixels), and canvas alignment. Text horizontal alignment uses its actual rendering anchor; text height and selection bounds are estimated. Starter layouts (time/date, energy and room status) and single graphic-page import/export are available; adding a template appends a disabled draft without replacing existing pages. Sample values must be configured before enabling. Existing integration YAML remains supported. Beta 5 is a development prerelease until both automated checks and live-device testing pass.

## Configuration

  

### Base

*Settings > Devices > Divoom Pixoo > Configure*

  

**IP address of the device:** discovered or manually entered IP

  

**Scan interval (in seconds):** The amount of time a page is displayed


**List of pages in YAML:** See below (Optional)
  

# Page Types & Configurations

  

Each page type will have configuration options unique to it. **All configs should be written using YAML**
*If you're new to this integration, we recommend starting with the components page type.*

In the YAML config, all pages are nested under `- page_type: XXX`
When setting the default configuration. Multiple pages can be set. These will be rotated through using the "duration" tag, or by default the time set in "scan interval".

**YAML Layout example**
```yaml
- page_type: channel
  id: 0
- page_type: clock
  id: 182
```
In addition, all page types can be dynamically set to Enable/Disable based on HA entities.


| **Config Options** | **required** | **Default** | **Values**                                                            | 
|--------------------|:------------:|:-----------:|-----------------------------------------------------------------------|
| enabled            |      No      |    true     | bool or {{ template }} *#expects  state = 'true', 'yes', 'on' or '1'* |

```yaml
- page_type: PAGE_TYPE
  enabled: "{{ states.input_boolean.YOURS.state }}"
```

You can also set the duration of a page in seconds. This will override the scan interval set in the device settings. Note that the duration is calculated via the template only when the page is displayed.

| **Config Options** | **required** |     **Default**     | **Values**                                 | 
|--------------------|:------------:|:-------------------:|--------------------------------------------|
| duration           |      No      | (The Scan Interval) | integer/float in seconds or {{ template }} |

```yaml
- page_type: PAGE_TYPE
  duration: 10
```
> [!NOTE]
> The enabled tag and duration tag only apply when used in the configuration. Therefore, they won't word in the service.

## Page: Components
A components page  turns your Pixoo into your canvas!  You can tie multiple text/image configs to a single page.

```yaml
- page_type: components
  components:
    - type: text
      #[text config]
    - type: text
      #[text config]
    - type: image
      #[image config]
    - type: rectangle
      #[rectangle config]
    - type: templatable
      #[templatable config]
```
<br>

> [!NOTE]
> Position X,Y coordinates will need to be manually configured for each component type

#### XY Positioning

<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/XY.png?raw=true"  title="Example XY axis"  height="300"  />

## Component Configurations
-type: [ text | image | rectangle ]

#### Component: Text

 
| **Config Options** | **required** | **Default** | **Values**                                                              | 
|--------------------|:------------:|-------------|-------------------------------------------------------------------------|
| position           |     Yes      |             | The text [position](#xy-positioning) on a XY axis at 64x64 pixel        |
| content            |     Yes      |             | Your message! *{{ templates }} and [Newline](#newline) Support in text* |
| font               |      No      | pico_8      | [Fonts](#fonts)                                                         |
| color              |      No      | white       | [R, G, B] or [Colors](#color-presets)                                   |
| align              |      No      | left        | left, right or center                                                   |

  Example
```yaml
    - type: text
      position: [0,0]
      content: Welcome Home!
```  

#### Component: Image

| **Config Options** | **required**  | **Default** | **Values**                                                                                                                          | 
|--------------------|:-------------:|-------------|-------------------------------------------------------------------------------------------------------------------------------------|
| position           |      Yes      |             | The text [position](#xy-positioning) on a XY axis at 64x64 pixel                                                                    |
| image_path         | Yes(pick one) |             | image path like <code>/config/img/haus.png</code>  </br> do NOT use folder /config/custom_components/divoom_pixoo/img/  !!!         |
| image_url          | Yes(pick one) |             | image url like template {{ entity image }} or https://raw.githubusercontent.com/gickowtf/pixoo-homeassistant/main/images/fuel.png   |
| image_data         | Yes(pick one) |             | image data in base64. Convert images [here](https://base64.guru/converter/encode/image).                                            |
| height             |      No       |             | If none is selected, the image will be at it's original size. If one is selected, it will become the longest side. Proportional     |
| width              |      No       |             | If none is selected, the image will be at it's original size. If one is selected, it will become the longest side. Proportional     |
| resample_mode      |      No       | `box`       | `box`, `nearest`, `bilinear`, `hamming`, `bicubic`, `lanczos`                                                                       |

Example
```yaml
    - type: image
      position: [5,5]
      image_path: /config/image/haus.png
      resample_mode: box
      height: 64
```


#### Component: Rectangle

| **Config Options** | **required** | **Default** | **Values**                                                           | 
|--------------------|:------------:|-------------|----------------------------------------------------------------------|
| position           |     Yes      |             | The text [position](#xy-positioning) on a XY axis at 64x64 pixel     |
| size               |     Yes      |             | final size of the rectangle. looks like [width, height]              |
| color              |      No      |             | [R, G, B] or [Colors](#color-presets)                                |
| filled             |      No      |             | boolean                                                              |

Example
```yaml
    - type: rectangle
      position: [20,  20]
      size: [10,  10]
      color: yellow
      filled: "{{ states.input_boolean.YOURS.state }}"  #optional
```

#### Component: Templatable

| **Config Options** | **required** | **Default** | **Values**      | 
|--------------------|:------------:|-------------|-----------------|
| template           |     Yes      |             | jinja2 template |

Example
```yaml
    - type: templatable
      template: >-
        {% set entities = [["input_boolean.sw1", "input_boolean.sw2"],
        ["input_boolean.sw2"]] %} {% set origin = [1, 62] %}

        {% set output = namespace(list=[], position_x = origin[0], position_y =
        origin[1]) %} {% for entity_group in entities -%} {# {%- if loop.first
        %}The {% elif loop.last %} and the {% else %}, the {% endif -%} #}

        {% for entity in entity_group -%} {# {%- if loop.first %}The {% elif
        loop.last %} and the {% else %}, the {% endif -%} #} {% set entity_state
        = states(entity) %}

        {## Select the color ##} {% if entity_state=="off" or
        entity_state=="not_home" or entity_state == "standby" %} {% set
        color="red" %} {% elif entity_state=="on" or entity_state=="home" %} {%
        set color="green" %} {% elif entity_state=="playing" or
        entity_state=="idle" or entity_state=="paused" %} {% set color="blue" %}
        {% else %} {% set color="white" %} {% endif %}

        {% set component = {"type": "rectangle", "size": [1,1], "color": color,
        "position": [output.position_x, output.position_y]}%}

        {## Make next pixel 2px higher ##} {% set output.position_y =
        output.position_y - 2 %} {## Add to the output list##} {% set
        output.list = output.list + [component] %}

        {%- endfor %} {## Make next pixel 2px to the right ##} {% set
        output.position_x = output.position_x + 2 %} {## reset y ##} {% set
        output.position_y = origin[1] %} {%- endfor %} {{output.list}}
```

#### Variables (Optional) (Only for the components page)
If you wish for easier sharing of your custom component pages, you can define variables in the variables tag. These can then be used in any template.

> [!NOTE]
> The variables tag is not supported in the service call. For those, you have to use Home Assistant's variables feature (with automations/scripts)


Example usage:
```yaml
- page_type: components
  variables:
    power: "{{ states('input_number.power') }}"
    storage: "{{ states('input_number.storage') }}"
  components:
    - type: image
      image_path: /config/custom_components/divoom_pixoo/img/sunpower.png
      position: [2,1]
    - type: text
      content: "{{ power }}"
      color: "{{ [255,175,0] if power|int >= 1 else [131,131,131] }}"
      font: gicko
      position: [17,8]
    - type: image
      image_path: "{{ '/config/custom_components/divoom_pixoo/img/akku80-100.png' if storage|int >= 80 else '/config/custom_components/divoom_pixoo/img/akku60-80.png' if storage|int >= 60 else '/config/custom_components/divoom_pixoo/img/akku40-60.png' if storage|int >= 40 else '/config/custom_components/divoom_pixoo/img/akku20-40.png' if storage|int >= 20 else '/config/custom_components/divoom_pixoo/img/akku00-20.png'}}"
      position: [2, 17]
    - type: text
      content: "{{ storage }}"
      color: "{{ [255,0,68] if storage|int <= 0 else [4,204,2] }}"
      font: gicko
      position: [17, 18]
```

--------------


## Page: gif
*Animated GIFs*

1. Download the gif on your computer.
2. Resize your gif to 16x16, 32x32 or 64x64. I know some websites say it's 64x64, but it has to actually be 64x64. You can resize gifs on multiple websites. Here's an example. (You only have to select manually the width and height of the size down the page).
3. Re-download the gif.
4. Re-upload the gif. You can use many image services like this one. (Make sure you use the gif file's link, and not the "gif viewing page". You can get that by right-clicking the gif on the website, and then clicking "Copy Image Link". The link in your clipboard probably now ends in .gif, like your file. (Although this might not be 100% the case.))

| **Config Options** | **required** | **Default** | **Values** | 
|--------------------|:------------:|-------------|------------|
| gif_url            |     Yes      |             | URL        |

Example:
```yaml
- page_type: gif
  gif_url: https://i.ibb.co/tKnvLs2/ezgif-5-30ff95e9ca.gif
```

--------------

## Page: Channel
*In Divoom app you can set three different custom channels which you can select here.*

> [!NOTE]
> The Divoom custom channel pic cycle rate must be set in the app itself.

 - Channel 1 = `id: 0`
 - Channel 2 = `id: 1`
 - Channel 3 = `id: 2`


| **Config Options** | **required** | **Default** | **Values** | 
|--------------------|:------------:|-------------|------------|
| id                 |     Yes      |             | Integer    |

Example:
```yaml
- page_type: channel
  id: 0
```

--------------


## Page: Clock
*In Divoom app, there's a big list of clocks that you can set to your device.*

  \- page_type: clock


| **Config Options** | **required** | **Default** | **Values**                                                                                                 | 
|--------------------|:------------:|-------------|------------------------------------------------------------------------------------------------------------|
| id                 |     Yes      |             | Clock ID [list of clock ID's](https://github.com/gickowtf/pixoo-homeassistant/blob/main/READMES/CLOCKS.md) |

Example:
```yaml
- page_type: clock
  id: 182
```
  
### Alternative Method to find ClockFace ID's

1. Navigate to settings > integrations > Divoom Pixoo 64 
2. Activate debug logging
3. Open the Divoom app on your smartphone and select your preferred ClockFace.
4. As soon as this is displayed on your Pixoo64, you will find "Device Data" in the log and then "CurClockId".
5. The CurClockId is the number you were looking for.

## Page: Visualizer
This adds the visualizer page to the integration. 
<br>

| **Config Options** | **required** | **Default** | **Values**              | 
|--------------------|:------------:|-------------|-------------------------|
| id                 |     Yes      |             | Clock (visualizer) ID   | 

<br>

*The id starts at zero and it represents the clocks from top left to bottom right as can be seen in the app.*

Example: 

```yaml
- page_type: visualizer
  id: 2
```

<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/visualizer.png?raw=true" height="400"  width="400"  />

## Page: PV
Photovoltaic - PV is a pre-designed page. The icon changes depending on the battery capacity and the font color changes from red to green
*Helper entities may have to be used here*

<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/solar.png?raw=true"  title="Example of configuration.yaml Solar"  align="left"  height="150"  width="150"  />

```yaml 
- page_type: PV
  enabled: "{{ states.input_boolean.YOURS.state }}"  #is only displayed if the state = 'true', 'yes', 'on' or '1'
  power: "{{ states.sensor.YOUR_SENSOR.state }}"
  storage: "{{ states.sensor.YOUR_SENSOR.state }}"
  discharge: "{{ states.sensor.YOUR_SENSOR.state }}"
  powerhousetotal: "{{ states.sensor.YOUR_SENSOR.state }}"
  vomNetz: "{{ states.sensor.YOUR_SENSOR.state }}"
  time: "{{ now().strftime('%H:%M') }}"
```
## Page: Progress Bar
 *Pre-designed page with a progress bar, for example, for the status of the dishwasher or for the charging status of the car*
 
 \- page_type: progress_bar
  
  
<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/progressbar.png?raw=true"  title="Example of configuration.yaml ProgressBar"  align="left"  height="150"  />

| **Config Options**  | **required** | **Default** | **Values**                                       | 
|---------------------|:------------:|-------------|--------------------------------------------------|
| header              |     Yes      |             | string or use {{ template }}  *e.g. Dishwasher*  |
| progress            |     Yes      |             | integer or use {{ template }}                    |
| footer              |     Yes      |             | string or use {{ template }}  *e.g. Date*        |
| bg_color            |      No      | blue        | use "[R, G, B]" or [Colors](#color-presets)      |
| header_offset       |      No      | 2           | integer                                          |
| header_font_color   |      No      | white       | use "[R, G, B]" or [Colors](#color-presets)      |
| progress_bar_color  |      No      | red         | use "[R, G, B]" or [Colors](#color-presets)      |
| progress_text_color |      No      | white       | use "[R, G, B]" or [Colors](#color-presets)      |
| time_color          |      No      | grey        | use "[R, G, B]" or [Colors](#color-presets)      |
| footer_offset       |      No      | 2           | integer                                          |
| footer_font_color   |      No      | white       | use "[R, G, B]" or [Colors](#color-presets)      |

Example:

```yaml
- page_type: progress_bar
  enabled: >-
  {% if is_state('sensor.DISHWASCHER_STATE', 'Run') %} true {% else %} false {% endif %}
  header: DISHWASHER
  progress: "{{ states.sensor.DISHWASHER_PROGRESS.state }}"
  footer: ANY FOOTER
  header_font_color: "[255, 255, 255]"
```

## Page: Fuel
*Special Page for Gas Station Pricing. Helper entities may have to be used here*
 
 \- page_type: fuel
  
  
<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/gasstation.jpg?raw=true"  title="Example of configuration.yaml Solar"  />

<br>

| **Config Options** | **required** | **Default**          | **Values**                                                                   | 
|--------------------|:------------:|----------------------|------------------------------------------------------------------------------|
| title              |     Yes      |                      | string - can use {{ template }}  e.g. Gas Station Name                       |
| name1              |     Yes      |                      | string - can use {{ template }} *e.g. fuel type*                             |   
| price1             |     Yes      |                      | use {{ template }}   *e.g. fuel price*                                       |  
| name2              |     Yes      |                      | string - can use {{ template }}                                              |   
| price2             |     Yes      |                      | use {{ template }}                                                           |   
| name3              |     Yes      |                      | string - can use {{ template }}                                              |       
| price3             |     Yes      |                      | use {{ template }} eg. fuel price                                            |
| status             |     Yes      |                      | string - can use {{ template }} Any extra field in my case an opening status |
|                    |              |                      |                                                                              |
| font_color         |      No      | white                | "[R, G, B]" or [Colors](#color-presets)                                      |       
| bg_color           |      No      | yellow (255, 230, 0) | "[R, G, B]" or [Colors](#color-presets)                                      |              
| price_color        |      No      | white                | "[R, G, B]" or [Colors](#color-presets)                                      |
| title_color        |      No      | black                | "[R, G, B]" or [Colors](#color-presets)                                      |
| stripe_color       |      No      | font_color           | "[R, G, B]" or [Colors](#color-presets)                                      |         
| title_offset       |      No      | 2                    | integer *used to center the text*                                            |

Example of the image:

```yaml
- page_type: Fuel
  enabled: "{{ states.input_boolean.YOURS.state }}"
  title: Classic
  name1: Diesel
  price1: "{{ states.sensor.diesel.state }}"
  name2: Super
  price2: "{{ states.sensor.super.state }}"
  name3: E10
  price3: "{{ states.sensor.e10.state }}"
  status: >-
  {% if is_state('binary_sensor.status', 'on') %} Offen {%
  else %} Geschlossen {% endif %}
  title_offset: "10"
  font_color: "[255, 255, 255]"
```


--------------
### Newline

  

**Newline Support** in `content:` example:

```yaml
content: |-
text 1
{{ states.*.state }}
```

*There is no limit to the maximum newlines except for 64 pixels ;)*

--------------

# Services

  
  

## Service: Send a page to Divoom Pixoo (show_message) Push Notification

  

You can use it for Push Notifications. Trigger with anything! Call it with the Service "Divoom Pixoo 64: Send a page to Divoom Pixoo".

You can input in the _Page Data_ field the data of **one** page in the normal YAML format. It can be anything! 

> [!NOTE]
> This is intended to be a temporary override of your default configuration. Any Enable/disable lines will not be respected here.

  

Some examples of **Page Data:**

```yaml
page_type: clock
id: 182
```

or

```yaml
page_type: components
components:
  - type: text
    position: [10,  0]
    content: 2 github/gickowtf
    font: gicko
    color: [255,  0,  0]
  - type: image
    image_path: /config/img/haus.png
    position: [30,  30]
```

  



## Service: Play a Buzzer

Play the buzzer on the Divoom Pixoo. Beware that this maybe could damage the device. Use at your own risk.

  
  
**Buzzing Time per cycle.** in milliseconds `default: 500 milliseconds`<br>

*The working time of the buzzer per cycle. The buzzer will not buzz continuously; it will go on and off in cycles (duration in-between not controllable).*

**Idle Time per cycle** in milliseconds `default: 500 milliseconds`<br>

*Idle time of the buzzer per cycle.*

  

**Total Time** in milliseconds `default: 3000 milliseconds`<br>

*The total time the buzzer will be working.*

  

<br>

 
## Service: Restart the Divoom Pixoo


Restart the Divoom Pixoo device. (It has a little bit of delay. Be patient.)

  
  

<br>

  
--------------

# Templates

As mentioned above, templates allow you to bring Entity states and attributes directly to your Pixoo! (eg. Temperature, brightness, presence, entity on/off). They can be used in most settings in the integration. *For a deep dive see [https://www.home-assistant.io/docs/configuration/templating/](https://www.home-assistant.io/docs/configuration/templating/) or even [https://jinja.palletsprojects.com/en/latest/templates/](https://jinja.palletsprojects.com/en/latest/templates/) (The language behind templates)*

You can find the entity ID in HA under Developer > States (Although you shouldn't need this.)
  
# Example usages of templates
## Report Raw Sensor Readings

  

Binary sensors are the easiest to start with, as they simply live in one of two states, On or Off.

```yaml
- page_type: components
  components:
    - type: text
      position: [0,0]
      color: white
      content: "Motion-FL1: {{ states('binary_sensor.MotionDetector') }}"
```

  

In the above example, the Pixoo would display

Motion-FL1: [on/off]

  

## Conditionally replacing text based on sensor readings

  
  

What if you want to change *on -> detected* and *off -> clear*?

  

One way is to use a combination of If/then/else (short form below) and a state comparator (is_state)

  

```yaml
content: >-
Motion-FL1: {{ 'Detected' if
is_state('binary_sensor.MotionDetector', ['on']) else
'clear' }}
```

You might say "well that's pretty nifty, but I also want to dynamically change the color because *a e s t h e t i c s*.

  

Well I've got great news for you!

  

## Using templates to dynamically change text color

We can take the exact same concept used for the text, and apply it to color. All we need to do is swap text for color codes.

  

If Motion Detected, color = red *(255,0,0)*; else color = green (0,255,0)

  
 ```yaml
color: >-
{{ [255,0,0] if is_state('binary_sensor.motionDetector',
['on']) else [0,255,0] }}
```

## Animations through automations 

> [!NOTE]
> In this example we're using a count helper to act as a countdown. This also uses an automation and not the config.

```yaml
alias: pixoo64 - auto-ani
description: ""
trigger: []
condition: []
action:
  - service: counter.reset
    metadata: {}
    data: {}
    target:
      entity_id: counter.pixoo_5s_count_down
  - repeat:
      count: 20
      sequence:
        - service: divoom_pixoo.show_message
          target:
            entity_id: sensor.divoom_pixoo_64_current_page
          data:
            page_data:
              page_type: components
              components:
                - type: text
                  position:
                    - 0
                    - 30
                  content: "Auth Check in: {{ states('counter.pixoo_5s_count_down') }}"
                  font: pico_8
                  color: white
                - type: image
                  image_url: https://pub.inflowbogie.dev/lock_closed.png
                  position:
                    - 0
                    - 40
                  resample_mode: box
                  height: 20
                - type: image
                  image_url: https://pub.inflowbogie.dev/key.png
                  position:
                    - "{{ 2 * states('counter.pixoo_5s_count_down') }}"
                    - 50
                  resample_mode: box
                  height: 7
        - service: counter.decrement
          metadata: {}
          data: {}
          target:
            entity_id: counter.pixoo_5s_count_down
        - delay:
            hours: 0
            minutes: 0
            seconds: 1
            milliseconds: 0
        - if:
            - condition: state
              entity_id: counter.pixoo_5s_count_down
              state: "0"
          then:
            - service: counter.reset
              metadata: {}
              data: {}
              target:
                entity_id: counter.pixoo_5s_count_down
mode: single

```


![animated](images/authCheck.gif) 

# References

## Fonts

The integration includes two categories of fonts:

### 1. Bundled BDF Pixel Fonts (Multilingual & Unicode Symbols)
These open-source Adobe BDF fonts provide all kinds of characters and symbols, including full European accents, Cyrillic, fractions, directional arrows, currency signs, math symbols, and more.

| Font | Character Coverage & Language Support | Sample |
| :--- | :--- | :--- |
| **`Tiny5`** | **1,650+ Glyphs (5px proportional):** Broad Western & Central European Latin (`á é ñ ç`), Cyrillic, fractions (`¼ ½ ¾`), arrows (`← ↑ → ↓`), currencies (`₿ € £ ¥ ¢ $`), math (`° ± × ÷`), and symbols (`© ® ™`). | ![Tiny5.png](images%2FTiny5.png) |
| **`PixelifySans`** | **570+ Glyphs (7px):** Proportional modern pixel font with a flourish, supporting Latin, Cyrillic, currencies (`€ £ ¥`), and math symbols (`° ± ×`). | ![PixelifySans.png](images%2FPixelifySans.png) |
| **`PressStart2P`** | **650+ Glyphs (8px Monospace):** Classic 8-bit arcade font supporting Latin, Greek, Cyrillic, math, and retro gaming symbols (`★`, `♥`, `♪`, `◆`, `← ↑ → ↓`). | ![PressStart2P.png](images%2FPressStart2P.png) |
| **`PICO_8`** | **265 Glyphs (3x5 / 4px Monospace):** Official PICO-8 console font, and tinier than Tiny5, supporting uppercase (A–Z), small-caps (a–z), numbers, Katakana, arrows, and retro game symbols (`♥`, `★`, `♪`, `◆`, `⌂`, `⬅ ➡ ⬆ ⬇`). | ![PICO_8.png](images%2FPICO_8.png) |

### 2. Built-in Bit-Matrix Fonts (A–Z, a–z, 0–9)
Fast, compact hardcoded fonts for standard English text, clock displays, and countdown numbers:

| Font | Character Set & Description | Sample |
| :--- | :--- | :--- |
| **`five_pix`** | 5x5 uppercase (A–Z), lowercase (a–z), 0–9, and punctuation (`. , ! ? - / °`). | ![five_pix.png](images%2Ffive_pix.png) |
| **`gicko`** | 6x6 uppercase (A–Z), 0–9, and symbols (lowercase automatically converts to uppercase). | ![FONT_GICKO.png](images%2FFONT_GICKO.png) |
| **`eleven_pix`** | 11px tall uppercase headers (A–Z) and large numbers (0–9). | ![eleven_pix.png](images%2Feleven_pix.png) |
| **`clock`** | Specialized digital clock numbers (0–9) and colon (`:`). | ![CLOCK.png](images%2FCLOCK.png) |

### Custom Fonts
You can drop any standard `.bdf` bitmap font file into `/config/fonts/` (for example `unifont.bdf` or `MinecraftDefault.bdf`) and use it in any text component with `font: unifont`.

See [`READMES/fonts.md`](READMES/fonts.md) for full configuration examples and page layouts.


<br>


--------------

  

## Color Presets
The colors in this chart can be used as presets to replace the [R,G,B] color coding.

<img  src="https://github.com/gickowtf/pixoo-homeassistant/blob/main/images/colors.png?raw=true"  title="colors"  />

<br>

  


--------------

## Issues

  

Sometimes the display crashes, especially with animated images. I have often read on the Internet that this is due to the power supply being too weak or the brightness being too high. I now have the display permanently set to **90%** and it no longer crashes.

  

<br>

  

--------------

  
  

## Discussions

  

I would be happy if you present your own configuration/usages of the integration or ask questions in the discussions!

https://github.com/gickowtf/pixoo-homeassistant/discussions

  

<br>

  

--------------

  

## Disclaimer

This is not official software from Divoom.

It is a custom integration created by me (gickowtf) and therefore Divoom is not responsible for any damages/problems caused by this integration, nor does Divoom provide any end-user support for the integration.

Use this integration at your own risk.

  

<br>

  

--------------

  
  

## ❤️ Many thanks to

[@SB2DD](https://github.com/SB2DD) - Thanks for the conversion to config flow and many many more<br>
[SmartHome yourself](https://www.youtube.com/watch?v=lHtrDga7piI) - A German YouTuber who has created a video about this integration

