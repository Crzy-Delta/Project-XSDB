using Microsoft.Win32;
using System.IO;
using XboxDashboard.Models;

namespace XboxDashboard.Services;

public sealed class BattleNetService
{
    public List<LauncherGameCandidate> ScanInstalledGames()
    {
        var results = new Dictionary<string, LauncherGameCandidate>(
            StringComparer.OrdinalIgnoreCase);

        foreach (RegistryHive hive in new[]
                 {
                     RegistryHive.LocalMachine,
                     RegistryHive.CurrentUser
                 })
        {
            foreach (RegistryView view in new[]
                     {
                         RegistryView.Registry64,
                         RegistryView.Registry32
                     })
            {
                ScanBlizzardRegistry(hive, view, results);
                ScanUninstallRegistry(hive, view, results);
            }
        }

        return results.Values
            .Where(item => !IsLauncherOnly(item.Name))
            .OrderBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static void ScanBlizzardRegistry(
        RegistryHive hive,
        RegistryView view,
        Dictionary<string, LauncherGameCandidate> results)
    {
        try
        {
            using RegistryKey root = RegistryKey.OpenBaseKey(
                hive,
                view);

            using RegistryKey? blizzard = root.OpenSubKey(
                @"SOFTWARE\Blizzard Entertainment");

            if (blizzard is null)
                return;

            ScanRegistryTree(blizzard, "Blizzard Entertainment", results, 0);
        }
        catch
        {
        }
    }

    private static void ScanRegistryTree(
        RegistryKey key,
        string fallbackName,
        Dictionary<string, LauncherGameCandidate> results,
        int depth)
    {
        if (depth > 3)
            return;

        string name = ReadString(
            key,
            "DisplayName",
            "ProductName",
            "GameName",
            "Name");

        string install = ReadString(
            key,
            "InstallPath",
            "InstallLocation",
            "GamePath",
            "Path");

        string executable = ReadString(
            key,
            "Executable",
            "GameExe",
            "ExePath");

        if (!string.IsNullOrWhiteSpace(install))
        {
            name = string.IsNullOrWhiteSpace(name)
                ? fallbackName
                : name;

            executable = ResolveExecutable(install, executable);
            AddResult(results, name, install, executable);
        }

        foreach (string childName in key.GetSubKeyNames())
        {
            try
            {
                using RegistryKey? child = key.OpenSubKey(childName);

                if (child is not null)
                    ScanRegistryTree(child, childName, results, depth + 1);
            }
            catch
            {
            }
        }
    }

    private static void ScanUninstallRegistry(
        RegistryHive hive,
        RegistryView view,
        Dictionary<string, LauncherGameCandidate> results)
    {
        try
        {
            using RegistryKey root = RegistryKey.OpenBaseKey(
                hive,
                view);

            using RegistryKey? uninstall = root.OpenSubKey(
                @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall");

            if (uninstall is null)
                return;

            foreach (string childName in uninstall.GetSubKeyNames())
            {
                using RegistryKey? child = uninstall.OpenSubKey(childName);

                if (child is null)
                    continue;

                string publisher = ReadString(child, "Publisher");
                string displayName = ReadString(child, "DisplayName");

                if (!LooksLikeBattleNetPublisher(publisher, displayName))
                    continue;

                string install = ReadString(child, "InstallLocation");

                if (string.IsNullOrWhiteSpace(install) ||
                    !Directory.Exists(install))
                {
                    continue;
                }

                string displayIcon = ReadString(child, "DisplayIcon");
                string executable = ResolveDisplayIcon(displayIcon, install);

                AddResult(
                    results,
                    displayName,
                    install,
                    executable);
            }
        }
        catch
        {
        }
    }

    private static void AddResult(
        Dictionary<string, LauncherGameCandidate> results,
        string name,
        string install,
        string executable)
    {
        if (string.IsNullOrWhiteSpace(name) ||
            string.IsNullOrWhiteSpace(install) ||
            !Directory.Exists(install))
        {
            return;
        }

        string key = $"{name}|{install}";

        results[key] = new LauncherGameCandidate(
            "battlenet",
            key,
            name,
            install,
            executable,
            "",
            "battlenet");
    }

    private static string ResolveDisplayIcon(
        string displayIcon,
        string install)
    {
        if (!string.IsNullOrWhiteSpace(displayIcon))
        {
            string value = displayIcon.Trim().Trim('"');
            int comma = value.LastIndexOf(',');

            if (comma > 3)
                value = value[..comma].Trim().Trim('"');

            if (File.Exists(value) &&
                value.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
            {
                return value;
            }
        }

        return ResolveExecutable(install, "");
    }

    private static string ResolveExecutable(
        string install,
        string configured)
    {
        if (!string.IsNullOrWhiteSpace(configured))
        {
            string value = configured.Trim().Trim('"');

            if (!Path.IsPathRooted(value))
                value = Path.Combine(install, value);

            if (File.Exists(value))
                return Path.GetFullPath(value);
        }

        try
        {
            return Directory.EnumerateFiles(
                    install,
                    "*.exe",
                    SearchOption.TopDirectoryOnly)
                .Where(file => !LooksLikeUtility(file))
                .OrderByDescending(file => new FileInfo(file).Length)
                .FirstOrDefault() ?? "";
        }
        catch
        {
            return "";
        }
    }

    private static bool LooksLikeBattleNetPublisher(
        string publisher,
        string name)
    {
        string combined = $"{publisher} {name}".ToLowerInvariant();

        return combined.Contains("blizzard") ||
               combined.Contains("battle.net") ||
               combined.Contains("activision");
    }

    private static bool IsLauncherOnly(string name)
    {
        string value = name.Trim().ToLowerInvariant();

        return value is "battle.net" or "battle.net launcher" or "blizzard battle.net";
    }

    private static bool LooksLikeUtility(string path)
    {
        string name = Path.GetFileName(path).ToLowerInvariant();

        return name.Contains("launcher") ||
               name.Contains("uninstall") ||
               name.Contains("crash") ||
               name.Contains("report") ||
               name.Contains("agent") ||
               name.Contains("setup");
    }

    private static string ReadString(
        RegistryKey key,
        params string[] names)
    {
        foreach (string name in names)
        {
            if (key.GetValue(name) is string value &&
                !string.IsNullOrWhiteSpace(value))
            {
                return value.Trim();
            }
        }

        return "";
    }
}
