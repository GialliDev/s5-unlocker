# S5 Unlocker v2.2

Free Chrome WebUSB tool that unlocks cinema-grade video modes on the original **Panasonic Lumix DC-S5**, including Open Gate, Full-Width CinemaScope, True 24.00p, 400M ALL-I, and 0% NR Cinema Mode.

**[Open in Chrome (v2.2)](https://rileydeacon.github.io/s5-unlocker/)** · **[Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)** · **[Buy me a coffee](https://rileydeacon.com/tips/)**

> *Unofficial tool, not affiliated with Panasonic. Supports **only the original Lumix DC-S5 on stock FW 2.9** (S5D, S5II, and S5IIX are untested and not officially supported).*

---

## What's Unlocked

- **Open Gate (3:2):** Full sensor readout in **6K, 4.6K, 4.2K, 3.84K, or 2.88K** at **23.98p**, **True 24.00p** (NTSC), or **25p** (PAL), with **200M / 150M / 100M / 72M** bitrates.
- **Full-Width CinemaScope (`~15 ms` rolling shutter):**
  - **24p / 25p:** CS6K (`5952×2432`), CS4K (`4096×1664`), UHD Wide (`3840×1536`), or CS3K (`2880×1152`).
  - **High-FPS (optional):** Full sensor width with zero horizontal crop — `3840×1600` at **47.95p / 48.00p** (NTSC) or `3840×1664` at **59.94p** (NTSC) / **50p** (PAL).
- **True `24.00p` 4K UHD (NTSC):** Native `4K 24.00p 150M` 10-bit 4:2:2 LongGOP (`24000/1000` fps).
- **13 Native ALL-I Modes (NTSC · optional):** **400M** 10-bit 4:2:2 ALL-Intra in **C4K**, **4K UHD**, and **4K Anamorphic 4:3 (`3328×2496`)** (`23.98p` / `24.00p` / `29.97p`), plus **200M 1080p** (`23.98p` / `24.00p` / `29.97p` / `59.94p`). *(V60/V90 card recommended for 400M; 200M works on V30.)*
- **True 10-bit 4:2:2 1080p S&Q (NTSC `23.98p`):** Upgrades 1080p `23.98p` S&Q slow motion (up to 120fps) to true 10-bit 4:2:2 H.264. *(Menu still reads `8-bit 4:2:0`, while the file is 10-bit 4:2:2. PAL S&Q and stock 4K S&Q stay 100% untouched.)*
- **Cinema Mode (0% NR), Live HDMI & Unlimited Recording:** True 0% V-Log sharpening/NR, live HDMI while shooting Open Gate/CinemaScope (with optional 1080p lock), and no fixed recording time limits.

### Good to Know (Only 3 Optional Tradeoffs)

Most unlocked modes are pure additions to your MOV menu. Only these optional settings replace a slot or change stock behavior:

- **CinemaScope High-FPS** *(off by default)* replaces stock `4K 60p 200M 10-bit` (NTSC) or `4K 50p 200M 10-bit` (PAL). Leave it off if you need stock 4K 50p/60p 10-bit.
- **PAL CinemaScope `25p`** uses the `5.9K 25p` slot. *(In NTSC, stock `5.9K 29.97p` stays intact.)*
- **0% NR / Force 1080p HDMI** *(both off by default)* turn off hardware 3D temporal NR or 4K HDMI output while active.

### What's New in v2.2

- Added native **True `24.00p`** in `4K UHD 150M`, `C4K 400M ALL-I`, `4K 400M ALL-I`, and `1080p 200M ALL-I` (NTSC).
- Added **4K Anamorphic 4:3 (`3328×2496`) 400M ALL-I** (`29.97p` / `23.98p` / `24.00p`) — 13 native NTSC ALL-I modes total.
- Hardened CinemaScope isolation so stale MOV quality slots never affect Open Gate or MP4 modes (#24).
- Scoped 10-bit 1080p S&Q strictly to live-verified NTSC `23.98p` S&Q so PAL S&Q stays 100% factory stock (#23).

---

## Quick Start

1. Open the **[Chrome installer](https://rileydeacon.github.io/s5-unlocker/)** on a Mac, Windows, Linux, or Android device (Chrome or Edge).
2. With the camera **off**, turn the **drive mode dial to Single Shot**. Hold **PLAYBACK + AF ON** while turning the camera on, then plug it in with a USB-C data cable.
3. Click **Connect camera** and walk through the 5-step setup:
   - **Step 1 — Method:** Choose **Temporary** (runs in camera memory only; clears when you pull the battery) or **Always On** (stays saved across battery swaps).
   - **Step 2 — Region & Look:** Choose **NTSC** or **PAL**, your Open Gate frame rate (`23.98p` / `24.00p` / `25p`), and **Standard** or **0% NR (Cinema Mode)**.
   - **Step 3 — Open Gate Size & Bitrate:** Pick your oversampled resolution (`6K` down to `2.88K`) and bitrate (`200M` down to `72M`).
   - **Step 4 — Extras:** Configure **CinemaScope 24p/25p**, **CinemaScope 48p/50p/60p**, **ALL-I**, **10-bit 1080p S&Q**, and **Force 1080p HDMI**.
   - **Step 5 — Review & Apply:** Check your summary, then follow the 2 quick on-camera steps (open **Menu → Video → Rec Quality** once to finish).
4. Set **Rec File Format** to **MOV** in Creative Video for Open Gate, CinemaScope, and ALL-I (they appear in **Video → Rec Quality**).

Chrome also includes **Check if my camera works** to verify your S5 with zero writes, plus a full **[Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)** guide.

> **Important warning for Always On:** Installing, updating, or uninstalling **Always On** writes a tiny 8 KiB loader to internal camera memory. Use **only** on the original Lumix DC-S5 on firmware 2.9, keep your battery **above 50%**, and do not unplug USB-C until verification finishes. If power is lost during the write, the camera may stop booting and need service. If you want zero risk to internal memory, use **Temporary** mode.

---

## Rolling Shutter Speeds (Sensor Readout)

Here are exact sensor readout times calculated directly from the Lumix S5's IMX410 timing tables:

| Mode | Sensor Readout | Full Readout | Recorded Frame | Notes |
| --- | --- | --- | --- | --- |
| **Open Gate 23.98p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 31.5 ms | **30.9 ms** | Standard Open Gate readout |
| **Open Gate True 24.00p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 26.9 ms | **26.5 ms** | ~14% faster than 23.98p Open Gate |
| **Open Gate PAL 25.00p** *(all 5 sizes)* | Full 3:2 (`6064×4040`, 12-bit) | 26.9 ms | **26.5 ms** | ~14% faster than 23.98p Open Gate |
| **CinemaScope 23.98p** *(all 4 sizes)* | Full-width (`6064×2460`, 11-bit) | 15.0 ms | **14.9 ms** | ~2× faster than Open Gate |
| **CinemaScope True 24.00p / PAL 25.00p** | Full-width (`6064×2460`, 11-bit) | 15.2 ms | **15.0 ms** | ~2× faster than Open Gate |
| **CinemaScope 47.95p / 48.00p / 50.00p / 59.94p** | Full-width (`6064×2460`, 11-bit) | 15.2–15.6 ms | **15.0–15.5 ms** | Full sensor width, zero horizontal crop |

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
