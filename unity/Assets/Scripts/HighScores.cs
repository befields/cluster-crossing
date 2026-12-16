using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

[Serializable]
public class ScoreEntry
{
    public string name;
    public int score;
    public int level;
    public int correct;
    public int asked;
    public string date; // ISO 8601 UTC
}

[Serializable]
public class ScoreFile
{
    public string game = "cluster-crossing";
    public int version = 1;
    public string exportedAt;
    public List<ScoreEntry> scores = new List<ScoreEntry>();
}

// All-time high score table, kept on this device and exportable as a JSON file for upload to a website later.
public static class HighScores
{
    public const int Max = 10;
    public static string PathOverride { get; private set; }
    public static void UseFile(string path) { PathOverride = path; data = null; }
    static ScoreFile data;

    public static string FilePath => PathOverride ?? Path.Combine(Application.persistentDataPath, "highscores.json");
    public static string ExportPath => Path.Combine(Application.persistentDataPath, "cluster-crossing-scores-export.json");

    public static List<ScoreEntry> List { get { Load(); return data.scores; } }

    public static void Load()
    {
        if (data != null) return;
        data = new ScoreFile();
        try
        {
            string json = null;
            if (File.Exists(FilePath)) json = File.ReadAllText(FilePath);
            else if (PathOverride == null && PlayerPrefs.HasKey("highscores")) json = PlayerPrefs.GetString("highscores");
            if (!string.IsNullOrEmpty(json)) data = JsonUtility.FromJson<ScoreFile>(json) ?? new ScoreFile();
        }
        catch (Exception e) { Debug.LogWarning("High scores unreadable: " + e.Message); data = new ScoreFile(); }
        if (data.scores == null) data.scores = new List<ScoreEntry>();
        if (data.scores.Count == 0 && PathOverride == null) Seed();
    }

    static void Seed()
    {
        string[] names = { "TUX", "SHADOW", "PODMAN", "YAML", "KUBE", "SUDO", "GREP", "CHMOD", "DNF", "SSH" };
        for (int i = 0; i < names.Length; i++)
            data.scores.Add(new ScoreEntry { name = names[i], score = 5000 - i * 450, level = Math.Max(1, 4 - i / 3), correct = Math.Max(1, 8 - i), asked = 9 - i / 2, date = "2026-01-01T00:00:00Z" });
    }

    public static bool Qualifies(int score)
    {
        Load();
        return score > 0 && (data.scores.Count < Max || score > data.scores[data.scores.Count - 1].score);
    }

    // returns the rank index (0-based) or -1
    public static int Add(ScoreEntry e)
    {
        Load();
        e.date = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ");
        data.scores.Add(e);
        data.scores.Sort((a, b) => b.score.CompareTo(a.score));
        int rank = data.scores.IndexOf(e);
        while (data.scores.Count > Max) data.scores.RemoveAt(data.scores.Count - 1);
        Save();
        return rank < Max ? rank : -1;
    }

    public static void Save()
    {
        string json = JsonUtility.ToJson(data, true);
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(FilePath));
            File.WriteAllText(FilePath, json);
        }
        catch (Exception e) { Debug.LogWarning("Could not write high scores: " + e.Message); }
        if (PathOverride == null) { PlayerPrefs.SetString("highscores", json); PlayerPrefs.Save(); }
    }

    public static string Export()
    {
        Load();
        var copy = new ScoreFile { scores = data.scores, exportedAt = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ") };
        string path = PathOverride != null ? PathOverride + ".export.json" : ExportPath;
        File.WriteAllText(path, JsonUtility.ToJson(copy, true));
        return path;
    }

    public static void Clear()
    {
        Load();
        data.scores.Clear();
        Save();
    }
}
