# S5 Unlocker v2

Unlocks **Open Gate** (5 sizes, 23.98p / True 24.00p / PAL 25p), **Full-Width CinemaScope 24p & 48p**, **10-bit 1080p 120p Slow Motion**, **Cinema Mode (0% V-Log NR & Sharpening)**, **live HDMI**, and **unlimited recording** on the original **Lumix DC-S5 (Firmware 2.9)**.

This is an unofficial tool, not affiliated with Panasonic. **Only the original Lumix DC-S5 on stock firmware 2.9 is supported** (the S5D, S5II, and S5IIX are not officially supported). If you are interested in support for your camera, you are welcome to fork this repository and proceed with your own independent research.

**[Open in Chrome (v2)](https://rileydeacon.github.io/s5-unlocker/)**

---

## Read This First: What's Different in v2

v2 gives you a lot more control than v1.7, which means **you choose your custom setup in Chrome before you shoot**. Most unlocked modes are added to the top of your menu without touching stock modes, though a couple of options either share an unlocked slot or replace a stock mode.

### What You Gain vs. What You Give Up

| Feature you turn on | What you get | Menu slot / tradeoff |
| --- | --- | --- |
| **Open Gate** *(always included)* | Full 3:2 sensor in your choice of **6K, 4.6K, 4.2K, 3.84K, or 2.88K**, at **23.98p**, **True 24.00p** (NTSC), or **25.00p** (PAL), at **200M / 150M / 100M / 72M** | Adds to the top of your MOV list (doesn't replace any stock mode). You pick **one** Open Gate size, bitrate, and frame rate at a time. |
| **CinemaScope 24p** *(NTSC · on by default)* | Full-width widescreen (`~2.45:1`) in **CS6K (`5952×2432`), CS4K (`4096×1664`), UHD Wide (`3840×1536`), or CS3K (`2880×1152`)** at **23.98p** or **True 24.00p** with **~15 ms** rolling shutter | **Shares the unlocked `5.9K 23.98p` (16:9) slot** (doesn't replace any stock mode). Turn CinemaScope 24p **Off** in the installer if you want regular 16:9 `5.9K 23.98p` instead. (Unlocked `5.9K 29.97p` is untouched.) |
| **CinemaScope 48p** *(NTSC · off by default)* | Full-width **`3840×1600` (`2.40:1`)** at **47.95p** or **True 48.00p** with **~15 ms** rolling shutter and **zero horizontal crop** | **Replaces `4K 60p 200M 10-bit`.** Leave this **Off** if you need stock 4K 60p 10-bit. (`4K 60p 150M 8-bit`, `C4K 60p`, and PAL `4K 50p` are untouched.) |
| **10-bit 1080p 120p Slow Motion** *(NTSC · included automatically)* | Upgrades **S&Q** full-frame 1080p slow motion (up to 120 fps) to **10-bit 4:2:2** | **Upgrades `S&Q → FHD 23.98p` (`24M` MP4)** to 10-bit 4:2:2 (recorded `.MP4` is true 10-bit 4:2:2 even if the Rec Quality detail text still says 420/8-bit). |
| **Cinema Mode (0% NR)** *(optional)* | True 0% V-Log sharpening and noise reduction at slider `0` (plus disables hardware 3D temporal NR across all Photo Styles) | Turns off hardware 3D temporal NR globally while active. Raising Sharpness or NR to `+0.5` or higher in V-Log restores stock 2D processing. |
| **Force 1080p HDMI** *(optional)* | Locks HDMI output to clean 1080p while recording | Disables 4K HDMI output while active. |

> **PAL (50 Hz) shooters:** In v2, **CinemaScope 24p, CinemaScope 48p, and 10-bit 120p slow motion are NTSC-only**. PAL gets Open Gate 25.00p (all 5 sizes and 4 bitrates), 5.9K 25p, Cinema Mode (0% NR), Force 1080p HDMI, and unlimited recording.

---

## Quick Start

1. Open the **[Chrome installer](https://rileydeacon.github.io/s5-unlocker/)** on a Mac, Windows, or Linux computer (Chrome or Edge).
2. With the camera **off**, turn the **drive mode dial to Single Shot**. Hold **PLAYBACK + AF ON** while turning the camera on, then plug it in with a USB-C data cable.
3. Click **Connect camera** and walk through the 5-step setup:
   - **Step 1 — Method:** Choose **Temporary** (runs in camera memory only; clears when you pull the battery) or **Always On** (stays saved across battery swaps).
   - **Step 2 — Region & Look:** Choose **NTSC** or **PAL**, your Open Gate frame rate (`23.98p` / `24.00p` / `25p`), and **Standard** or **0% NR (Cinema Mode)**.
   - **Step 3 — Open Gate Size & Bitrate:** Pick your oversampled resolution (`6K` down to `2.88K`) and bitrate (`200M` down to `72M`).
   - **Step 4 — Extras:** Configure **CinemaScope 24p**, **CinemaScope 48p**, and **Force 1080p HDMI**.
   - **Step 5 — Review & Apply:** Check your summary, then follow the 2 quick on-camera steps (open **Menu → Video → Rec Quality** once to finish).
4. Set **Rec File Format** to **MOV** in Creative Video for Open Gate & CinemaScope (they appear in **Video → Rec Quality**). For **10-bit 120p slow motion** (NTSC), turn the top mode dial to **S&Q**, pick **`FHD 23.98p`** (badge updates to `100M 422 10bit`; note the detail card may still say 420/8-bit, but the recorded file is true 10-bit 4:2:2), and set **Slow & Quick Setting** to **120 fps** (Image Area: **FULL**).

Chrome also includes **Check if my camera works** to verify your S5 with zero writes.

> **Important warning for Always On:** Installing, updating, or uninstalling **Always On** writes a tiny 4 KiB loader to internal camera memory. Use **only** on the original Lumix DC-S5 on firmware 2.9, keep your battery **above 50%**, and do not unplug USB-C until verification finishes. If power is lost during the write, the camera may stop booting and need service. If you want zero risk to internal memory, use **Temporary** mode.

---

## Rolling Shutter Speeds (Sensor Readout)

Here are exact sensor readout times calculated directly from the Lumix S5's IMX410 timing tables:

| Mode | Sensor Readout | Full Readout | Recorded Frame | Notes |
| --- | --- | --- | --- | --- |
| **Open Gate 23.98p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 31.5 ms | **30.9 ms** | Standard Open Gate readout |
| **Open Gate True 24.00p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 26.9 ms | **26.5 ms** | ~14% faster than 23.98p Open Gate |
| **Open Gate PAL 25.00p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 26.9 ms | **26.5 ms** | ~14% faster than 23.98p Open Gate |
| **CinemaScope 23.98p** *(all 4 sizes)* | Full-width (`6064×2460`, 11-bit) | 15.0 ms | **14.9 ms** | ~2× faster than Open Gate! |
| **CinemaScope True 24.00p** *(all 4 sizes)* | Full-width (`6064×2460`, 11-bit) | 15.2 ms | **15.0 ms** | ~2× faster than Open Gate! |
| **CinemaScope 47.95p** (`3840×1600`) | Full-width (`6064×2460`, 11-bit) | 15.6 ms | **15.5 ms** | Full sensor width, zero horizontal crop |
| **CinemaScope True 48.00p** (`3840×1600`) | Full-width (`6064×2460`, 11-bit) | 15.2 ms | **15.0 ms** | Full sensor width, zero horizontal crop |
| **10-bit 1080p 120p VFR** *(NTSC)* | Full-width 2×2 binned (`3032×1152`) | 5.4 ms | **5.0 ms** | Same ultra-fast readout as stock 120p, now 10-bit 4:2:2 |

*Note: Changing resolution or bitrate inside Open Gate or CinemaScope does not change rolling shutter — every size oversamples from the same sensor readout. Choosing **True 24.00p** or **PAL 25.00p** in Open Gate automatically uses Panasonic's faster sensor clock (~4.5 ms faster than 23.98p).*

---

## Cinema Mode (0% V-Log NR & Sharpening)

Thank you to John Druzbik (johndruzbik.com) for contributing to the development of this feature.

In stock firmware 2.9, setting V-Log **Sharpness = 0** and **Noise Reduction = 0** still applies hidden sharpening and noise reduction. Turning on **0% NR** in Step 2 removes that hidden processing:

- **V-Log Sharpness & 2D/RAW NR (adjustable in-camera):**
  - At **`0`**: **True 0% (completely off)**.
  - At **`+0.5` to `+10`**: **100% factory stock** — raise either slider in **Menu → Photo Style → V-Log** anytime for normal stock processing or quick on-camera comparisons.
- **Hardware 3D Temporal NR:** Turned off across all Photo Styles while 0% NR is active. To turn it back on, pull the battery (in Temporary mode) or plug back into Chrome and switch back to **Standard** (or **Uninstall**).

### Companion LUTs: Match Lumix S5 to BMCC 6K (by John Druzbik)

Because the original Lumix S5 and Blackmagic Cinema Camera 6K share the same IMX410 sensor, John Druzbik built free, white-preserving **65-point V-Log → V-Log match LUTs** that pair naturally with Open Gate and 0% NR:

- **Internal S5 Unlocker v2 footage:** Use `S5_VLog_to_VLog_match_BMCC6K.cube` on **Node 1** ahead of your normal V-Log → Rec.709 CST or show LUT (stays in V-Log/V-Gamut with zero exposure or white-balance shift).
- **External BRAW footage:** Use `S5_BRAW_VLog_to_VLog_match_BMCC6K.cube`.
- **[Read the full study & download the LUTs free at johndruzbik.com](https://johndruzbik.com/blog/five-camera-color-matrix-remapping/)**

---

## Recording Limits, HDMI & Battery Swaps

- **Recording limits:** Fixed recording timers are removed across **all** modes. Thermal protection and SD card limits still apply. Always test your cards and settings before an important shoot.
- **HDMI monitoring:** Stays live while recording Open Gate and CinemaScope internally. Open Gate and CinemaScope are internal recording modes; HDMI outputs the camera's monitoring feed (or forced 1080p if you turn that option on).
- **Swapping batteries in Temporary mode:** Temporary mode survives turning the power switch off and on, and clears when you remove the battery. **Switch back to a regular factory mode before pulling the battery** so the camera doesn't wake up looking for a temporary mode.
- **If the MOV Rec Quality menu ever looks blank or stuck (Temporary mode):**
  1. Press **Q** and pick a normal factory recording mode.
  2. Switch **MOV → MP4 → MOV**.
  3. Open **Setup → Reset → Reset Rec Settings**.

Special thanks to **Shueib Dahir** for helping test this release on real hardware.

[macOS CLI](mac-cli/) · [Android app (v1.5 · RAM-only)](https://github.com/rileydeacon/s5-unlocker/releases/tag/v1.5) · [Report an issue](https://github.com/rileydeacon/s5-unlocker/issues)

Provided as is under the [MIT License](LICENSE). Use at your own risk.
