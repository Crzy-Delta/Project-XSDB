using Microsoft.Win32;
using System.IO;
using XboxDashboard.Models;

namespace XboxDashboard.Services;

public sealed class GogService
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
                ReadGamesKey(hive, view, results);
            }
        }

        return results.Values
            .OrderBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static void ReadGamesKey(
        RegistryHive hive,
        RegistryView view,
        Dictionary<string, LauncherGameCandidate> results)
    {
        try
        {
            using RegistryKey baseKey = RegistryKey.OpenBaseKey(hive, view);
            using RegistryKey? games = baseKey.OpenSubKey(@"SOFTWARE\GOG.com\Games");

            if (games is null)
                return;

            foreach (string subKeyName in games.GetSubKeyNames())
            {
                using RegistryKey? game = games.OpenSubKey(subKeyName);

                if (game is null)
                    continue;

                string name = ReadString(game, "gameName", "name");
                string path = ReadString(game, "path", "installPath");
                string exe = ReadString(game, "exe", "executable", "exeFile");
                string command = ReadString(game, "launchCommand");
                string id = ReadString(game, "gameID", "gameId");

                if (string.IsNullOrWhiteSpace(name))
                    name = subKeyName;

                if (string.IsNullOrWhiteSpace(path) ||
                    !Directory.Exists(path))
                {
                    continue;
                }

                string executable = ResolveExecutable(path, exe, command);
                string key = !string.IsNullOrWhiteSpace(id)
                    ? id
                    : $"{name}|{path}";

                results[key] = new LauncherGameCandidate(
                    "gog",
                    string.IsNullOrWhiteSpace(id) ? subKeyName : id,
                    name,
                    path,
                    executable,
                    "",
                    "gog");
            }
        }
        catch
        {
        }
    }

    private static string ResolveExecutable(
        string path,
        string exe,
        string command)
    {
        string candidate = !string.IsNullOrWhiteSpace(exe)
            ? exe
            : ExtractExecutable(command);

        if (!string.IsNullOrWhiteSpace(candidate))
        {
            candidate = candidate.Trim().Trim('"');

            if (!Path.IsPathRooted(candidate))
                candidate = Path.Combine(path, candidate);

            if (File.Exists(candidate))
                return Path.GetFullPath(candidate);
        }

        try
        {
            return Directory.EnumerateFiles(
                    path,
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

    private static string ExtractExecutable(string command)
    {
        if (string.IsNullOrWhiteSpace(command))
            return "";

        string trimmed = command.Trim();

        if (trimmed.StartsWith('"'))
        {
            int closing = trimmed.IndexOf('"', 1);
            return closing > 1 ? trimmed[1..closing] : "";
        }

        int exeEnd = trimmed.IndexOf(
            ".exe",
            StringComparison.OrdinalIgnoreCase);

        return exeEnd >= 0
            ? trimmed[..(exeEnd + 4)]
            : "";
    }

    private static bool LooksLikeUtility(string path)
    {
        string name = Path.GetFileName(path).ToLowerInvariant();

        return name.Contains("unins") ||
               name.Contains("setup") ||
               name.Contains("crash") ||
               name.Contains("support") ||
               name.Contains("galaxy");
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
