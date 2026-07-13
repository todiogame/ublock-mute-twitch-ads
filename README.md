## Mute Twitch Ads
A script to mute ads on twitch.tv. It does not skip ads: the ad keeps playing in the background, but its video is hidden and muted. If Twitch displays the stream picture-by-picture during the ad, the script restores its sound and temporarily enlarges it to cover the main player area. The chat, navigation, and the rest of Twitch remain available. When the ad ends, the stream volume and all temporary player styles are restored.

If you want to change the volume while an ad is playing, use the volume controls of the enlarged stream.

## Installation
- You need the [uBlock Origin](https://github.com/gorhill/uBlock) extension installed on your browser
- Open the extension's settings
- On the `Settings` tab (first one), at the bottom, check the `I am an advanced user` and open advanced settings by clicking on the gears
- Set the following configuration (you can also put the permalink of the latest commit if you want to ensure immutability)
    ```
    userResourcesLocation https://raw.githubusercontent.com/todiogame/ublock-mute-twitch-ads/master/mute-twitch-ads.js
    ```
- On the `My filters` tab, add the following lines
    ```
    www.twitch.tv##+js(mute-twitch-ads)
    m.twitch.tv##+js(mute-twitch-ads)
    ```
- Refresh any previously opened Twitch tabs to apply the filter

## Troubleshooting updates
uBlock Origin may keep the script resource in its cache after an update. If the latest version does not appear:

1. Disable and re-enable uBlock Origin, or restart Firefox.
2. Fully reload the Twitch tab.
3. During development, temporarily add a version parameter to the resource URL, for example `mute-twitch-ads.js?v=2`.
