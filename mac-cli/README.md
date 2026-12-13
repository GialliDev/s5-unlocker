# S5 Unlocker v2.6 for macOS Terminal

Build and run from the repository root with Apple's Command Line Tools installed.

```sh
python3 mac-cli/build.py
./mac-cli/build/s5-unlocker
```

The build produces a standalone native executable for your Mac's architecture. It uses ncurses for the terminal interface, IOKit for direct USB access, and the system JavaScriptCore framework for the v2 patch engine. All runtime dependencies ship with macOS.

Use Up/Down to move between selectable options (text rows are skipped), Tab or Shift-Tab to cycle them, and Enter or Space to select. Press **d** for diagnostics and **q** to quit. Complete **Finish** or **Cancel and undo** before quitting an armed operation. The camera chooser refreshes as cameras are connected or disconnected. Menu groups are split by divider lines and color-coded: cyan headings and choices, green primary actions, yellow hints and progress, red warnings and errors.

The five-step setup includes Temporary and Always On, NTSC/PAL, all Open Gate resolutions, frame rates (23.98p, True 24.00p, PAL 25p) and bitrates, 0% NR & Sharpening (V-Log + global 3D NR), CinemaScope 24p/25p and C4K 48.00p / PAL 50p, 3K Open Gate 24p/25p/48p/50p/60p, Super35 4K UHD 48.00p, C4K, 4K UHD and 4K Anamorphic 4:3 True 24.00p (150M 10-bit 4:2:2 LongGOP), 24-bit 48 kHz LPCM audio (MOV), 1080p HDMI, and granular NTSC ALL-I modes (selectable formats and frame rates across 400M C4K/4K UHD/4K 4:3 and 200M 1080p). Anamorphic 1.65x/1.25x de-squeeze options unlock automatically. Compatibility checks, Temporary removal, switching to Always On, updating, uninstalling, cancellation, and recovery use the website's handlers, including the unlocked-mode removal guard (with Remove anyway fallback) and the SD-plugin safety block.

The original Lumix DC-S5 and DC-S5D on stock firmware 2.9 are the supported cameras. Enter service mode using Single Shot and PLAYBACK + AF ON while powering on. Always On writes internal camera memory. Follow the battery and USB instructions shown in the wizard.

## Exact v2 behavior

The build embeds the installer JavaScript from `../docs/index.html`. Its patch tables, generated ARM code, USB frames, firmware checks, save verification, and rollback routines execute verbatim. The terminal adapter supplies screen state and maps transport calls to IOKit. Screen text, available controls, defaults, and selection handlers come from the same source. Rebuild after changing the website. `--version` prints the embedded website's SHA-256.

JavaScriptCore runs inside the native process. The executable uses terminal input and output throughout.

## Verification

```sh
./mac-cli/build/s5-unlocker --self-test
node mac-cli/verify.mjs
```

Self-tests use simulated camera memory and USB replies to exercise compatibility, configuration, apply, restore, save, update, uninstall, removal guards, plugin blocking, cancellation, and failure recovery. The second command uses Node.js for development verification and compares patch images and RAM command buffers with the original website running in V8.

Real-camera USB timing, flash writes, and on-camera ARM execution require hardware validation. Simulation does not establish those results.
