using DiscordRPC;

namespace XboxDashboard.Services;

public sealed class DiscordRpcService : IDisposable
{
    private DiscordRpcClient? _client;
    private string _applicationId = "";
    private string _largeImageKey = "";
    private string _largeImageText = "XSDB";
    private string _smallImageKey = "";
    private bool _showElapsedTime = true;

    // Keep one stable XSDB session timestamp. Changing page, opening Guide,
    // settings, profile or another dashboard menu must not restart Discord time.
    private readonly DateTime _dashboardStartedAt = DateTime.UtcNow;
    private string _currentPage = "home";
    private string _activeGameName = "";
    private DateTime? _activeGameStartedAt;

    public bool IsConfigured =>
        _client is not null &&
        !string.IsNullOrWhiteSpace(_applicationId);

    public void Configure(
        string? applicationId,
        bool enabled,
        bool showElapsedTime = true,
        string? largeImageKey = null,
        string? largeImageText = null,
        string? smallImageKey = null)
    {
        string id = applicationId?.Trim() ?? "";

        _showElapsedTime = showElapsedTime;
        _largeImageKey = largeImageKey?.Trim() ?? "";
        _largeImageText = string.IsNullOrWhiteSpace(largeImageText)
            ? "XSDB"
            : largeImageText.Trim();
        _smallImageKey = smallImageKey?.Trim() ?? "";

        if (!enabled || string.IsNullOrWhiteSpace(id))
        {
            Dispose();
            return;
        }

        // Settings are frequently re-sent by the WebView. Reusing the same
        // Discord client prevents a new Rich Presence session from being made.
        if (_client is not null && id == _applicationId)
        {
            RefreshPresence();
            return;
        }

        DisposeClientOnly();

        try
        {
            _applicationId = id;

            _client = new DiscordRpcClient(id)
            {
                SkipIdenticalPresence = true
            };

            _client.Initialize();
            RefreshPresence();
        }
        catch
        {
            DisposeClientOnly();
        }
    }

    public void SetDashboard()
        => SetPage("home");

    public void SetLibrary()
        => SetPage("library");

    public void SetPage(string page)
    {
        _currentPage = string.IsNullOrWhiteSpace(page)
            ? "home"
            : page.Trim().ToLowerInvariant();

        // Page changes are only used when no game is active. Do not replace
        // an active game's timestamp just because a menu was opened.
        if (!string.IsNullOrWhiteSpace(_activeGameName))
        {
            RefreshPresence();
            return;
        }

        RefreshPresence();
    }

    public void SetGame(
        string gameName,
        DateTime? startedAt = null)
    {
        string normalized = gameName?.Trim() ?? "";

        if (string.IsNullOrWhiteSpace(normalized))
        {
            ClearGame();
            return;
        }

        bool sameGame = string.Equals(
            _activeGameName,
            normalized,
            StringComparison.OrdinalIgnoreCase);

        _activeGameName = normalized;

        // Preserve the first timestamp for this running game. MainWindow may
        // call SetGame again when a menu opens or settings are saved.
        if (!sameGame || !_activeGameStartedAt.HasValue)
        {
            _activeGameStartedAt =
                startedAt?.ToUniversalTime() ?? DateTime.UtcNow;
        }

        RefreshPresence();
    }

    public void ClearGame()
    {
        _activeGameName = "";
        _activeGameStartedAt = null;
        RefreshPresence();
    }

    private void RefreshPresence()
    {
        if (_client is null)
            return;

        if (!string.IsNullOrWhiteSpace(_activeGameName))
        {
            SetPresence(
                _activeGameName,
                "Playing on PC",
                _activeGameStartedAt,
                _activeGameName);
            return;
        }

        (string details, string state) = _currentPage switch
        {
            "library" => ("XSDB", "Browsing game library"),
            "settings" => ("XSDB", "Customizing settings"),
            "profile" => ("XSDB", "Viewing profile"),
            _ => ("XSDB", "On the home screen")
        };

        SetPresence(
            details,
            state,
            _dashboardStartedAt,
            gameName: null);
    }

    private void SetPresence(
        string details,
        string state,
        DateTime? startedAt,
        string? gameName)
    {
        if (_client is null)
            return;

        try
        {
            RichPresence presence = new()
            {
                Details = details,
                State = state,
                Assets = BuildAssets(gameName)
            };

            if (_showElapsedTime && startedAt.HasValue)
            {
                presence.Timestamps = new Timestamps
                {
                    Start = startedAt.Value.ToUniversalTime()
                };
            }

            _client.SetPresence(presence);
        }
        catch
        {
        }
    }

    private Assets? BuildAssets(string? gameName)
    {
        if (string.IsNullOrWhiteSpace(_largeImageKey) &&
            string.IsNullOrWhiteSpace(_smallImageKey))
        {
            return null;
        }

        Assets assets = new();

        if (!string.IsNullOrWhiteSpace(_largeImageKey))
        {
            assets.LargeImageKey = _largeImageKey;
            assets.LargeImageText = _largeImageText;
        }

        if (!string.IsNullOrWhiteSpace(_smallImageKey))
        {
            assets.SmallImageKey = _smallImageKey;
            assets.SmallImageText = string.IsNullOrWhiteSpace(gameName)
                ? "XSDB"
                : gameName;
        }

        return assets;
    }

    private void DisposeClientOnly()
    {
        try
        {
            if (_client?.IsInitialized == true)
                _client.ClearPresence();
        }
        catch
        {
        }

        try
        {
            _client?.Dispose();
        }
        catch
        {
        }

        _client = null;
        _applicationId = "";
    }

    public void Dispose()
    {
        DisposeClientOnly();
        _activeGameName = "";
        _activeGameStartedAt = null;
    }
}
