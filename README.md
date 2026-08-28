# XSDB 1.6

XSDB is an unofficial Windows gaming dashboard inspired by the navigation patterns of modern consoles. It uses a native C# / WPF host and a WebView2 interface built with HTML, CSS and JavaScript.

The 1.6 rebuild is based on the latest `main` state used for this update (`065c4dc66d2d69ec4ced67d835fdb2f6b285392d`) and focuses on controller reliability, launcher scanning, the Store preview, profile customization and a more console-like interface.

## 1.6 highlights

- Rebuilt XInput polling with reconnect support, all four XInput slots, D-pad/stick repeat and trigger scrolling.
- Reworked spatial controller navigation so focus can reach normal buttons, inputs, selects, cards and controls below the current viewport.
- Focused controls are automatically scrolled into view, including long Store, Profile, Settings, Library and Guide surfaces.
- Primary navigation uses the Windows `Segoe Fluent Icons` / `Segoe MDL2 Assets` font by default and displays Home, Library, Store, Search, Settings and Guide labels below the icon.
- Primary navigation has deliberately subtle hover/controller-focus movement instead of continuous animation.
- Each primary navigation icon can be individually replaced by a custom image in Settings.
- Steam scanning plus local Epic Games, GOG and Battle.net scanning.
- Combined `Scan PC launchers` flow and a revised Add to Library editor with duplicate detection and automatic platform metadata.
- Rebuilt XSDB Store preview inspired by console Store navigation: compact left rail, Games categories, hero content, app cards and controller-friendly scrolling.
- Internal test apps: Media Center, Quick Notes, Controller Lab, Theme Lab and System Monitor. YouTube Web is an external-browser test entry.
- Installed/uninstalled test-app state is persisted locally. Closing an internal app removes its UI from the DOM instead of leaving a hidden app surface running.
- Rebuilt Profile screen with Welcome / Social / Gaming tabs, large avatar presentation, local status controls, text/image tags and recent activity.
- Two profile badge types: text labels and user-selected image badges.
- Configurable fake/local Gamerscore and achievement count. These values are display-only and never modify an Xbox account.
- Discord Rich Presence now preserves a stable dashboard/game timestamp. Opening menus or saving settings no longer intentionally creates a new elapsed-time session.
- Existing game-cover, platform-badge, wallpaper animation and WAV UI sound systems are preserved.

## Launcher scanning

Steam reads local Steam library manifests. Epic Games reads local Epic `.item` manifests. GOG scans installed-game registry information. Battle.net performs a best-effort scan of Blizzard/Activision registry and Windows uninstall data.

Launcher scanning is local. XSDB does not upload the detected installation information.

## Add to Library

The new source screen supports Windows games, applications, Steam, Epic Games, Battle.net, GOG, combined launcher scanning and custom shortcuts/URIs. Imported entries are opened in the editor before saving so the user can review the path, platform badge, cover, icon and background.

The editor also prevents obvious duplicate entries based on Steam App ID, executable path or launch URI.

## Controller architecture

Controller input is split between two layers:

- `Services/ControllerService.cs` normalizes native XInput hardware events.
- `Web/js/core/navigation.js` owns spatial focus, activation and scrolling.

Main mappings are A to select, B to go back, D-pad/left stick to navigate, LB/RB to move between main pages, LT/RT to scroll, View to open Library and Guide/Menu to open the Guide when enabled.

Controller prompt images remain customizable separately from the Segoe Fluent navigation glyphs.

## Store preview

The 1.6 Store is a local test environment, not a Microsoft Store replacement. Installing a test app enables an internal XSDB app entry and stores that state locally; it does not install a Windows package. Internal test apps are designed to fully close when dismissed.

YouTube Web intentionally launches in the user's default browser rather than running an always-active hidden web page inside XSDB.

## Profile tags and stats

Text badges can be used for custom labels such as `DEV`, `BETA` or `FOUNDER`. Image badges use a user-selected image. XSDB does not bundle or claim official Xbox membership badges.

Gamerscore and achievement values are local presentation values only.

## Preserving existing assets

Do not delete your current `Web/assets` directory before applying this update. Extract/copy the 1.6 files over the current latest checkout so existing images, sounds, controller art and wallpapers remain in place. This update does not intentionally remove those assets.

## Interface direction

XSDB 1.6 uses Microsoft's Segoe Fluent Icons / Segoe UI fonts for the primary dashboard navigation and controller hints. Home, Library, Search, Settings and Guide labels remain visible at all times, with only a very small hover/controller focus animation.

The experimental internal app Store and per-button custom navigation icon system have been removed to keep the dashboard focused on the launcher experience.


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
