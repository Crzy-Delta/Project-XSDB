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

    // Optional profile badges/tags such as ULTIMATE, DEV, BETA, etc.
    public List<string> Tags { get; set; } = [];
}
