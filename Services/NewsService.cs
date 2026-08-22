using System.IO;
using System.Net.Http;
using System.Text.Json;
using XboxDashboard.Models;

namespace XboxDashboard.Services;

public sealed class NewsService
{
    private readonly HttpClient _httpClient;

    public NewsService()
    {
        _httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(12)
        };

        // GitHub's API endpoints require a User-Agent and some CDNs behave better with one.
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("XSDB/7.0");
        _httpClient.DefaultRequestHeaders.Accept.ParseAdd("application/json,text/plain,*/*");
    }

    public async Task<List<NewsItem>> FetchAsync(string? remoteUrl)
    {
        string normalized = NormalizeRemoteUrl(remoteUrl);

        if (!string.IsNullOrWhiteSpace(normalized))
        {
            try
            {
                using HttpResponseMessage response =
                    await _httpClient.GetAsync(normalized);

                response.EnsureSuccessStatusCode();

                string json =
                    await response.Content.ReadAsStringAsync();

                List<NewsItem>? remote = Parse(json);

                if (remote is not null)
                    return remote;
            }
            catch
            {
                // Fall through to local news. The UI should never fail because news is offline.
            }
        }

        string localPath = Path.Combine(
            AppContext.BaseDirectory,
            "Web",
            "data",
            "news.json");

        if (!File.Exists(localPath))
            return [];

        try
        {
            string json = await File.ReadAllTextAsync(localPath);
            return Parse(json) ?? [];
        }
        catch
        {
            return [];
        }
    }

    private static string NormalizeRemoteUrl(string? value)
    {
        string url = value?.Trim() ?? "";

        if (string.IsNullOrWhiteSpace(url))
            return "";

        // Let users paste a normal GitHub "blob" URL instead of having to know the raw URL.
        if (Uri.TryCreate(url, UriKind.Absolute, out Uri? uri) &&
            uri.Host.Equals("github.com", StringComparison.OrdinalIgnoreCase))
        {
            string[] parts = uri.AbsolutePath
                .Trim('/')
                .Split('/', StringSplitOptions.RemoveEmptyEntries);

            if (parts.Length >= 5 &&
                parts[2].Equals("blob", StringComparison.OrdinalIgnoreCase))
            {
                string owner = parts[0];
                string repo = parts[1];
                string branch = parts[3];
                string path = string.Join("/", parts.Skip(4));

                return $"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}";
            }
        }

        return url;
    }

    private static List<NewsItem>? Parse(string json)
    {
        JsonSerializerOptions options = new()
        {
            PropertyNameCaseInsensitive = true
        };

        try
        {
            List<NewsItem>? direct =
                JsonSerializer.Deserialize<List<NewsItem>>(json, options);

            if (direct is not null)
                return direct;
        }
        catch
        {
        }

        try
        {
            NewsWrapper? wrapper =
                JsonSerializer.Deserialize<NewsWrapper>(json, options);

            return wrapper?.Items;
        }
        catch
        {
            return null;
        }
    }

    private sealed class NewsWrapper
    {
        public List<NewsItem> Items { get; set; } = [];
    }
}
