---
title: "Linux Installation"
sidebar_position: 3
description: "How to install and play on Linux with ClassicUO, with optional Razor support."
---

This is one method that worked, tested on CachyOS (Arch-based). Other distros may need different steps. If it doesn't work for you, check **#tech-help** in Discord for other approaches.

You only need Wine to install the game files. ClassicUO runs natively on Linux, so don't run it through Wine.

::steps{level="3"}

### Download the client

Download `uofiles.zip` from the [downloads page](https://uo.mysterious-castle.com/#downloads) and extract it.

### Install the game files with Wine

Install Wine from your distro's package manager. Open a terminal in the extracted `uofiles` folder and run:

```bash
wine UOAOS_July_03.exe
```

- Choose the **2D client** and keep the default folder.
- Decline DirectX if prompted. ClassicUO doesn't need it.
- Skip the message about creating an account. That website is long gone.

The game should now be in one of these folders:

```txt
~/.wine/drive_c/Program Files (x86)/Ultima Online 2D
~/.wine/drive_c/Program Files/Ultima Online 2D
```

The right one contains `client.exe`. This is your **UO folder**.

### Apply the patches

1. Delete the `music` folder inside your UO folder.
2. Extract `patch.zip`.
3. Copy everything **inside** the extracted `patch` folder into your UO folder, overwriting existing files.

You shouldn't need to rename any files.

### Install ClassicUO

Download the **Linux** version of the ClassicUO Launcher, following the [ClassicUO installation guide](https://github.com/ClassicUO/ClassicUO/wiki/Installation). Extract it to its own folder, open a terminal there and run:

```bash
chmod +x ClassicUOLauncher
./ClassicUOLauncher
```

### Create a profile

Create a new profile in the launcher with these settings:

| Setting | Value |
| --- | --- |
| UO path | Your UO folder, **not** the ClassicUO folder |
| Server | `uo.inmaniylem.com` |
| Port | `2593` |
| Client version | `5.0.6.5` |
| Encryption | Auto |

### Play

Save the profile and press **Play**.

There is no account registration page. The username and password you enter at your first login become your account, so type them carefully.

::

## Optional: Razor

1. Install Mono. Razor crashes the game at startup without it.
   - Arch-based: `sudo pacman -S mono`
   - Debian/Ubuntu: `sudo apt install mono-complete`
2. Download the **x64** version of [Razor](https://www.razorce.com/download/) and extract it into `Data/Plugins/Razor` inside your ClassicUO folder. Create the folders if they don't exist.
3. Edit your profile in the launcher, add a plugin, and select `Razor.exe` from that folder.
4. If the game seems stuck on the Razor splash screen, press :kbd{value="Enter"}. A message box may be hidden behind it.

Read the [macroing rules](/server/macroing) before using macros.

## Troubleshooting

- **"Failed to load ./cuo.dll":** you are running `ClassicUO.exe` through Wine. Run `./ClassicUOLauncher` instead.
- **The game can't find its files:** check that the UO path points to the folder containing `client.exe`.
- **Can't connect or log in:** check the server, port and client version, and set encryption to Auto, not None.
- **No music:** check that music is turned on in the game options, and that the `Music/Digital` folder inside your UO folder contains the MP3 files. You don't need to rename them.
- **The game crashes when Razor is enabled:** make sure Mono is installed.
