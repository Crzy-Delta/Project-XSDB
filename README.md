# XSDB

XSDB is the first Xbox Series dashboard recreation with multiple features like controller support, local profile data, steam library connection, profile customization, custom wallpapers and much more.

XSDB is still under development.

## Known Issues

XSDB is still actively being improved. The following issue is known and is currently being worked on:

- Controller input may not work correctly in certain parts of the project. Controller navigation and button behavior are still being refined.


## Features

- Console-inspired dashboard interface
- Custom game library
- Steam game scanning and launching
- Support for manually added executables and launch links
- Custom game covers, icons and backgrounds
- Local profile customization
- Controller-first navigation with keyboard and mouse support
- Guide-style overlay and quick actions
- Discord Rich Presence
- Game activity detection
- Desktop wallpaper integration for selected games
- Remote news support
- Dashboard themes, wallpapers and accent colors
- Fullscreen and windowed modes
- Local SQLite database for game information

## Requirements

For normal use:

- Windows 10 or Windows 11 x64
- Microsoft Edge WebView2 Runtime

For building from source:

- .NET 8 SDK
- Visual Studio 2022 with the .NET desktop development workload, or the .NET CLI

Run the development build with:

```powershell
dotnet restore
dotnet run
```

Create a Windows x64 release build with:

```powershell
dotnet publish -c Release -r win-x64 --self-contained true -o ".\dist\XSDB"
```

## Known issues

Controller input may still not work correctly in certain parts of the project. The input and scrolling systems were substantially rebuilt in 1.6, but every unusual screen/layout still needs real-controller testing.

Battle.net scanning is best-effort and can miss titles depending on launcher/game installation details. Review imported entries before saving them.

The Store is a preview/test implementation and does not install real Windows application packages.

## Visual design

The 1.6 interface uses the screenshots and console-style layouts as visual references while retaining XSDB branding. Windows-provided Segoe Fluent glyphs are used where appropriate. Community Playnite/Xbox-style themes may be useful design references, but third-party theme artwork is not copied into this source update.

## Legal / Disclaimer

XSDB is an unofficial community project. It is not affiliated with, endorsed by, sponsored by, or developed by Microsoft or Xbox. It is also not affiliated with Valve, Steam, Epic Games, Blizzard Entertainment, Battle.net, GOG, Google/YouTube, Discord, Activision, or other third-party companies referenced by integrations.

Third-party names, logos, trademarks and imagery belong to their respective owners and are referenced only to describe compatibility, integration or visual inspiration.
