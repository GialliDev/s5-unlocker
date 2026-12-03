# S5 Unlocker v2.2.1

Free Chrome WebUSB tool that unlocks cinema-grade video modes on the original **Panasonic Lumix DC-S5**, including Open Gate, Full-Width CinemaScope, True 24.00p, 400M ALL-I, and 0% NR Cinema Mode.

**[Open in Chrome (v2.2.1)](https://rileydeacon.github.io/s5-unlocker/)** · **[Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)** · **[Buy me a coffee](https://rileydeacon.com/tips/)**

> *Unofficial tool, not affiliated with Panasonic. Supports **only the original Lumix DC-S5 on stock FW 2.9** (S5D, S5II, and S5IIX are not supported).*

---

## What's Unlocked

- **Open Gate (3:2 · 10-bit 4:2:0 HEVC):** Full sensor readout in **6K, 4.6K, 4.2K, 3.84K, or 2.88K** at **23.98p**, **True 24.00p** (NTSC), or **25p** (PAL), at **200M / 150M / 100M / 72M**.
- **Full-Width CinemaScope (`~15 ms` rolling shutter · 10-bit 4:2:0 HEVC):**
  - **24p / 25p:** CS6K (`5952×2432`), CS4K (`4096×1664`), UHD Wide (`3840×1536`), or CS3K (`2880×1152`).
  - **High-FPS (optional):** Full sensor width with zero horizontal crop — `3840×1600` at **47.95p / 48.00p** (NTSC) or `3840×1664` at **59.94p** (NTSC) / **50p** (PAL).
- **True `24.00p` 4K UHD (NTSC · 10-bit 4:2:2):** Native `4K 24.00p 150M` LongGOP (`24000/1000` fps).
- **13 Native ALL-I Modes (NTSC · optional · 10-bit 4:2:2):** **400M** in **C4K**, **4K UHD**, and **4K Anamorphic 4:3 (`3328×2496`)** (`23.98p` / `24.00p` / `29.97p`), plus **200M 1080p** (`23.98p` / `24.00p` / `29.97p` / `59.94p`). *(V60/V90 card recommended for 400M; 200M works on V30.)*
- **True 10-bit 4:2:2 1080p S&Q (NTSC `23.98p`):** Upgrades 1080p `23.98p` S&Q slow motion (up to 120fps) to true 10-bit 4:2:2 H.264. *(Menu still says `8-bit 4:2:0`, while the file is 10-bit 4:2:2. PAL S&Q and stock 4K S&Q stay 100% untouched.)*
- **Cinema Mode (0% NR), Live HDMI & Unlimited Recording:** True 0% V-Log sharpening/NR, live HDMI while shooting Open Gate/CinemaScope (with optional 1080p lock), and no fixed recording timers.

### Good to Know (Only 3 Optional Tradeoffs)

Most unlocked modes are pure additions to your MOV menu. Only these optional settings replace a slot or change stock behavior:

- **CinemaScope High-FPS** *(off by default)* replaces stock `4K 60p 200M 10-bit` (NTSC) or `4K 50p 200M 10-bit` (PAL). Leave it off if you need stock 4K 50p/60p 10-bit.
- **PAL CinemaScope `25p`** uses the `5.9K 25p` slot. *(In NTSC, stock `5.9K 29.97p` stays intact.)*
- **0% NR / Force 1080p HDMI** *(both off by default)* turn off hardware 3D temporal NR or 4K HDMI output while active.

### What's New in v2.2.1

- **Hotfix (#25):** Fixed an ISP crop-hook fallthrough that vertically stretched 6K Open Gate and froze recording when **CinemaScope 24p/25p was ON** and **CinemaScope 48p/60p was OFF**.
- Native **True `24.00p`** in `4K UHD 150M`, `C4K 400M ALL-I`, `4K 400M ALL-I`, and `1080p 200M ALL-I` (NTSC).
- **4K Anamorphic 4:3 (`3328×2496`) 400M ALL-I** (`29.97p` / `23.98p` / `24.00p`) — 13 native NTSC ALL-I modes total.
- Hardened CinemaScope isolation (#24) and scoped 10-bit 1080p S&Q strictly to live-verified NTSC `23.98p` S&Q (#23).
- [Full v2.2.1 release notes](https://github.com/rileydeacon/s5-unlocker/releases/tag/v2.2.1)

---

## Quick Start

1. Open the **[Chrome installer](https://rileydeacon.github.io/s5-unlocker/)** on a Mac, Windows, Linux, or Android device (Chrome or Edge).
2. With the camera **off**, set the **drive mode dial to Single Shot**. Hold **PLAYBACK + AF ON** while powering on, then plug in a USB-C data cable.
3. Click **Connect camera** and walk through the 5-step setup (**Temporary** clears when you pull the battery; **Always On** stays saved across battery swaps). When prompted, open **Menu → Video → Rec Quality** on the camera once to finish.
4. Set **Rec File Format** to **MOV** in Creative Video — your new modes are in **Video → Rec Quality**.

Chrome also includes **Check if my camera works** to test compatibility with zero writes, plus a full **[Troubleshooting & FAQ](https://rileydeacon.github.io/s5-unlocker/troubleshooting.html)** guide.

> **Important warning for Always On:** Installing, updating, or uninstalling **Always On** writes a tiny 8 KiB loader to internal camera memory. Use **only** on the original Lumix DC-S5 on firmware 2.9, keep your battery **above 50%**, and do not unplug USB-C until verification finishes. If power is lost during the write, the camera may stop booting and need service. For zero risk to internal memory, use **Temporary** mode.

---

## Rolling Shutter Speeds (Sensor Readout)

Recorded-frame readout times calculated directly from the S5's IMX410 timing tables (same across every output size and bitrate in each mode):

| Mode | Readout |
| --- | ---: |
| **Open Gate 23.98p** | **30.9 ms** |
| **Open Gate True 24.00p / PAL 25p** | **26.5 ms** |
| **CinemaScope 23.98p** | **14.9 ms** |
| **CinemaScope True 24.00p / PAL 25p** | **15.0 ms** |
| **CinemaScope High-FPS** *(48p / 50p / 60p)* | **15.0–15.5 ms** |

*Choosing **True 24.00p** or **PAL 25p** in Open Gate automatically uses Panasonic's faster sensor clock (~4.5 ms faster than 23.98p). CinemaScope runs ~2× faster than Open Gate.*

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
