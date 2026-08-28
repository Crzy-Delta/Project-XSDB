using System.Text.Json;
using System.IO;
using XboxDashboard.Models;

namespace XboxDashboard.Services;

public sealed class EpicGamesService
{
    public List<LauncherGameCandidate> ScanInstalledGames()
    {
        string programData = Environment.GetFolderPath(
            Environment.SpecialFolder.CommonApplicationData);

        string manifests = Path.Combine(
            programData,
            "Epic",
            "EpicGamesLauncher",
            "Data",
            "Manifests");

        if (!Directory.Exists(manifests))
            return [];

        var results = new Dictionary<string, LauncherGameCandidate>(
            StringComparer.OrdinalIgnoreCase);

        foreach (string file in Directory.EnumerateFiles(
                     manifests,
                     "*.item",
                     SearchOption.TopDirectoryOnly))
        {
            LauncherGameCandidate? candidate = ParseManifest(file);

            if (candidate is null)
                continue;

            string key = !string.IsNullOrWhiteSpace(candidate.Id)
                ? candidate.Id
                : $"{candidate.Name}|{candidate.InstallPath}";

            results[key] = candidate;
        }

        return results.Values
            .OrderBy(item => item.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private static LauncherGameCandidate? ParseManifest(string file)
    {
        try
        {
            using JsonDocument document = JsonDocument.Parse(
                File.ReadAllText(file));

            JsonElement root = document.RootElement;

            string name = GetString(root, "DisplayName");
            string installPath = GetString(root, "InstallLocation");
            string launchExecutable = GetString(root, "LaunchExecutable");
            string appName = GetString(root, "AppName");
            string catalogId = GetString(root, "CatalogItemId");

            if (string.IsNullOrWhiteSpace(name) ||
                string.IsNullOrWhiteSpace(installPath) ||
                !Directory.Exists(installPath))
            {
                return null;
            }

            string executable = ResolveExecutable(
                installPath,
                launchExecutable);

            string id = !string.IsNullOrWhiteSpace(appName)
                ? appName
                : catalogId;

            string uri = !string.IsNullOrWhiteSpace(appName)
                ? $"com.epicgames.launcher://apps/{Uri.EscapeDataString(appName)}?action=launch&silent=true"
                : "";

            return new LauncherGameCandidate(
                "epic",
                id,
                name,
                installPath,
                executable,
                uri,
                "epic");
        }
        catch
        {
            return null;
        }
    }

    private static string GetString(JsonElement root, string name)
    {
        if (!root.TryGetProperty(name, out JsonElement value) ||
            value.ValueKind != JsonValueKind.String)
        {
            return "";
        }

        return value.GetString()?.Trim() ?? "";
    }

    private static string ResolveExecutable(
        string installPath,
        string launchExecutable)
    {
        if (string.IsNullOrWhiteSpace(launchExecutable))
            return "";

        if (Path.IsPathRooted(launchExecutable))
            return File.Exists(launchExecutable) ? launchExecutable : "";

        string combined = Path.Combine(
            installPath,
            launchExecutable.Replace('/', Path.DirectorySeparatorChar));

        return File.Exists(combined)
            ? Path.GetFullPath(combined)
            : combined;
    }
}
