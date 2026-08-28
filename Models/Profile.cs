namespace XboxDashboard.Models;

public sealed class Profile
{
    public string Name { get; set; } = "User";
    public string Gamertag { get; set; } = "User";
    public string Avatar { get; set; } = "";
    public string Bio { get; set; } = "Ready to play.";
    public string Location { get; set; } = "Home";
    public string Status { get; set; } = "Online";
    public string Theme { get; set; } = "nebula-purple";

    // Fake/local profile statistics. XSDB never writes to a real Xbox profile.
    public int Gamerscore { get; set; }
    public int AchievementCount { get; set; }

    // Legacy text tags remain supported for existing profiles.
    public List<string> Tags { get; set; } = [];

    // V1.6 supports both Xbox-style text tags and user supplied image badges.
    public List<ProfileBadge> Badges { get; set; } = [];
}
