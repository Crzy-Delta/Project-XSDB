namespace XboxDashboard.Models;

public sealed record LauncherGameCandidate(
    string Source,
    string Id,
    string Name,
    string InstallPath,
    string ExecutablePath,
    string LaunchUri,
    string PlatformBadge);
