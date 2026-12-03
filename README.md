# S5 Unlocker v2.2

Unlock more recording modes on the original **Panasonic Lumix DC-S5** with a free browser tool.

**[Open the installer](https://rileydeacon.github.io/s5-unlocker/)** · [Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html) · [Buy me a coffee](https://rileydeacon.com/tips/)

> This unofficial tool supports only the original **Lumix DC-S5 on stock firmware 2.9**. The S5D, S5II, and S5IIX are untested and unsupported.

[New in v2.2](https://github.com/rileydeacon/s5-unlocker/releases/tag/v2.2) · Native 24.00p in 4K and an expanded set of 13 NTSC ALL-I modes.

## What's Unlocked

- **Open Gate** records 10‑bit 4:2:0 HEVC in five full-sensor 3:2 sizes up to 6K in NTSC and PAL.
- **Full-width CinemaScope** records up to 6K in 10‑bit 4:2:0 HEVC. The optional High-FPS modes also record 10‑bit 4:2:0 HEVC.
- **True 24.00p in 4K UHD** adds a native 10‑bit 4:2:2 mode in NTSC.
- **13 ALL-I modes** add optional 10‑bit 4:2:2 recording in 4K and 1080p in NTSC.
- **1080p slow-motion upgrade** records 10‑bit 4:2:2 at up to 120 fps in the NTSC 23.98p S&Q mode.
- **Cinema Mode** removes hidden V-Log sharpening and noise reduction at zero.
- **Live HDMI** works while recording Open Gate or CinemaScope.
- **Unlimited recording** removes fixed timers across all modes.

<a name="recording-mode-specs"></a>
<details>
<summary>Recording mode specs</summary>

**Open Gate (3:2)**

- Recording format · 10‑bit 4:2:0 HEVC at every size, frame rate, and bitrate
- Sizes · 6K (5952×3968), 4.6K (4608×3072), 4.2K (4224×2816), 3.84K (3840×2560), 2.88K (2880×1920)
- Frame rates · 23.98p or true 24.00p in NTSC, 25p in PAL
- Bitrates · 200M, 150M, 100M or 72M

**Full-width CinemaScope**

- Recording format · 10‑bit 4:2:0 HEVC at standard and High-FPS frame rates
- 23.98p or true 24.00p in NTSC, or 25p in PAL · CS6K (5952×2432), CS4K (4096×1664), UHD Wide (3840×1536), or CS3K (2880×1152)
- Optional High-FPS in NTSC · 3840×1600 at 47.95p or true 48.00p, or 3840×1664 at 59.94p
- Optional High-FPS in PAL · 3840×1664 at 50p

**True 24.00p 4K UHD (NTSC)**

- 150M LongGOP, 10‑bit 4:2:2

**ALL-I (optional, NTSC)**

- 400M · C4K, 4K UHD and 4K Anamorphic 4:3 (3328×2496) at 23.98p, true 24.00p or 29.97p
- 200M · 1080p at 23.98p, true 24.00p, 29.97p or 59.94p
- All 13 modes record 10‑bit 4:2:2. V60 or V90 cards are recommended for 400M. V30 works for 200M.

**1080p S&Q**

- The upgrade applies to NTSC 23.98p S&Q at up to 120 fps. Clips record in 10‑bit 4:2:2 H.264. The camera menu still shows the factory 8‑bit 4:2:0 label.
- PAL S&Q, other NTSC frame rates and 4K S&Q use factory settings.

**Full sensor readout times**

- Open Gate · 6064×4040 at 12‑bit. Full readout takes 31.5 ms at 23.98p and 26.9 ms at true 24.00p or PAL 25p.
- CinemaScope · 6064×2460 at 11‑bit. Full readout takes 15.0 ms at 23.98p, 15.2 ms at true 24.00p or PAL 25p, and 15.2–15.6 ms in High-FPS mode.

</details>

## Quick Start

1. **[Open the installer](https://rileydeacon.github.io/s5-unlocker/).** Use Chrome or Edge on macOS, Windows, Linux, or Android.
2. **Prepare and connect the camera.** With the camera off, set the drive mode dial to **Single Shot**. Hold **PLAYBACK + AF ON** while turning it on, then connect it with a USB-C data cable.
3. **Choose a method and apply.** Click **Connect camera**. **Temporary** lasts until you remove the battery. **Always On** stays active across battery swaps. Follow the installer through setup. When prompted, open **Video → Rec Quality** on the camera, then click **Finish** in the installer.

   > **Always On writes to internal memory** during installation, updates, and uninstallation. Use it only on the original Lumix DC-S5 with firmware 2.9. Keep the battery **above 50%** and leave USB-C connected until verification finishes. Losing power during the write can stop the camera from booting and may require service. Choose **Temporary** to avoid writing to internal memory.

4. **Find your modes.** In Creative Video, set **Rec File Format** to **MOV**, then open **Video → Rec Quality**.

Use **Check if my camera works** in the installer to check compatibility without writing to the camera. [Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)

## What Changes on Your Camera

- **CinemaScope High-FPS** takes the factory 4K 200M 10‑bit 4:2:0 slot at 60p in NTSC or 50p in PAL. It’s off by default.
- **PAL CinemaScope 25p** uses the 5.9K 25p slot. In NTSC, the factory 5.9K 29.97p mode stays available.
- **0% NR** turns off hardware 3D temporal noise reduction across Photo Styles. It’s off by default.
- **Force 1080p HDMI** limits the HDMI feed to 1080p. It’s off by default.

## Rolling Shutter Speeds (Sensor Readout)

These times cover the recorded frame and come from the S5’s IMX410 sensor timing tables.

| Mode and frame rate | Time (ms) |
| --- | ---: |
| Open Gate · 23.98p | 30.9 |
| Open Gate · 24p / 25p | 26.5 |
| CinemaScope · 23.98p | 14.9 |
| CinemaScope · 24p / 25p | 15.0 |
| CinemaScope · High-FPS | 15.0&nbsp;to&nbsp;15.5 |

Here, 24p means true 24.00p in NTSC and 25p is PAL. For a given mode and frame rate, the timing applies to every output size and bitrate. [Full sensor readout times](#recording-mode-specs) are in the recording mode specs.

---

## Cinema Mode (0% V-Log NR & Sharpening)

Thank you to John Druzbik (johndruzbik.com) for contributing to the development of this feature.

In stock firmware 2.9, setting V-Log **Sharpness = 0** and **Noise Reduction = 0** still applies hidden sharpening and noise reduction. Turn on **0% NR** in the installer to remove that hidden processing:

- **V-Log Sharpness & 2D/RAW NR (adjustable in-camera):**
  - At **`0`**: **True 0% (completely off)**.
  - At **`+0.5` to `+10`**: **100% factory stock** — raise either slider in **Menu → Photo Style → V-Log** anytime for normal stock processing or quick on-camera comparisons.
- **Hardware 3D Temporal NR:** Turned off across all Photo Styles while 0% NR is active. To turn it back on, pull the battery (in Temporary mode) or plug back into Chrome and switch back to **Standard** (or **Uninstall**).

### Companion LUTs: Match Lumix S5 to BMCC 6K (by John Druzbik)

Because the original Lumix S5 and Blackmagic Cinema Camera 6K share the same IMX410 sensor, John Druzbik built free, white-preserving **65-point V-Log → V-Log match LUTs** that pair naturally with Open Gate and 0% NR:

- **Internal S5 Unlocker v2.2 footage:** Use `S5_VLog_to_VLog_match_BMCC6K.cube` on **Node 1** ahead of your normal V-Log → Rec.709 CST or show LUT (stays in V-Log/V-Gamut with zero exposure or white-balance shift).
- **External BRAW footage:** Use `S5_BRAW_VLog_to_VLog_match_BMCC6K.cube`.
- **[Read the full study & download the LUTs free at johndruzbik.com](https://johndruzbik.com/blog/five-camera-color-matrix-remapping/)**

---

## Recording Limits, HDMI & Battery Swaps

- **Recording limits:** Fixed recording timers are removed across **all** modes. Thermal protection and SD card limits still apply. Always test your cards and settings before an important shoot.
- **HDMI monitoring:** Stays live while recording Open Gate and CinemaScope internally. Open Gate and CinemaScope are internal recording modes; HDMI outputs the camera's monitoring feed (or forced 1080p if you turn that option on).
- **Swapping batteries in Temporary mode:** Temporary mode survives turning the power switch off and on, and clears when you remove the battery. **Switch back to a regular factory mode before pulling the battery** so the camera doesn't wake up looking for a temporary mode.
- **Need help?** Check the **[Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)** page.

Special thanks to **Shueib Dahir** and the PAL beta testers for helping test this release on real hardware.

[macOS CLI](mac-cli/) · [Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html) · [Report an issue](https://github.com/rileydeacon/s5-unlocker/issues) · [Buy me a coffee](https://rileydeacon.com/tips/)

Provided as is under the [MIT License](LICENSE). Use at your own risk.
