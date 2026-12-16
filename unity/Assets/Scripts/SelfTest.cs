using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Text;
using UnityEngine;

// --self-test <file.json>: plays the game with scripted input and records whether each part of the core loop works.
public class SelfTest : MonoBehaviour
{
    public string outPath;
    readonly List<(string step, bool ok, string detail)> results = new List<(string, bool, string)>();

    void Start()
    {
        var tmp = Path.Combine(Application.temporaryCachePath, "selftest-highscores.json");
        if (File.Exists(tmp)) File.Delete(tmp);
        HighScores.UseFile(tmp);
        StartCoroutine(Run());
    }

    IEnumerator Wait(float s) { float t = 0; while (t < s) { t += Time.deltaTime; yield return null; } }

    IEnumerator Run()
    {
        var g = Game.I;
        for (int i = 0; i < 30; i++) yield return null;

        // start a run the way the PLAY menu item does
        g.StartGame();
        yield return Wait(0.5f);
        bool started = g.state == State.Playing && g.lives == Game.StartLives && g.current != null;
        results.Add(("start", started, $"state {g.state}, lives {g.lives}, question: {(g.current != null ? g.current.q.text : "none")}"));

        // ---- move: hop left, right, right along the start row
        float x0 = g.PlayerX;
        g.Inject(Vector2Int.left);
        yield return Wait(0.3f);
        float xl = g.PlayerX;
        g.Inject(Vector2Int.right);
        yield return Wait(0.3f);
        g.Inject(Vector2Int.right);
        yield return Wait(0.3f);
        float x1 = g.PlayerX;
        bool moved = Mathf.Abs(xl - (x0 - 1)) < 0.01f && Mathf.Abs(x1 - (x0 + 1)) < 0.01f;
        results.Add(("move", moved, $"hopped left to x={xl:0.##}, then right twice to x={x1:0.##} (start x={x0:0.##})"));

        // ---- act: hop forward into the first traffic lane when it is clear, earning row points
        bool acted = false; string actDetail = "";
        for (int attempt = 0; attempt < 3 && !acted; attempt++)
        {
            float waitT = 0;
            while (!g.RoadClearNear(1, g.PlayerX, 2.2f) && waitT < 8f) { waitT += Time.deltaTime; yield return null; }
            int s0 = g.score, r0 = g.PlayerRow;
            g.Inject(Vector2Int.up);
            yield return Wait(0.3f);
            acted = g.PlayerRow == r0 + 1 && g.score >= s0 + Game.PtsRow && g.maxHopY > 0.3f;
            actDetail = $"hopped forward from row {r0} to row {g.PlayerRow}, jump height {g.maxHopY:0.00}, score {s0} -> {g.score}";
            if (!acted && g.state == State.Dying) { yield return Wait(1.6f); }
        }
        results.Add(("act", acted, actDetail));

        // ---- hud
        yield return null;
        bool hud = g.hudScore && g.hudLives && g.hudTimer && g.hudQuestion && g.hudGates && g.hudLevel;
        results.Add(("hud", hud, $"score {g.hudScore}, lives {g.hudLives}, level {g.hudLevel}, timer {g.hudTimer}, question {g.hudQuestion}, gate answers {g.hudGates}"));

        // ---- answer: entering the gate with the right answer scores and moves to the next question
        string q0 = g.current.q.text;
        int sc0 = g.score, c0 = g.correctTotal;
        g.EnterGate(g.current.correct);
        bool feedback = g.state == State.Feedback && g.lastCorrect;
        yield return Wait(3.0f);
        bool answered = feedback && g.correctTotal == c0 + 1 && g.score >= sc0 + Game.PtsCorrect && g.state == State.Playing && g.current.q.text != q0;
        results.Add(("answer", answered, $"right gate: correct {c0} -> {g.correctTotal}, score {sc0} -> {g.score}, next question: {g.current.q.text}"));

        // ---- wrong gate costs a life and reveals the answer
        int l0 = g.lives;
        int wrong = (g.current.correct + 1) % 4;
        g.EnterGate(wrong);
        bool showed = g.state == State.Feedback && !g.lastCorrect;
        yield return Wait(6.0f);
        bool learn = showed && g.lives == l0 - 1;
        results.Add(("wrong-answer", learn, $"wrong gate {Game.Letters[wrong]}: feedback shown {showed}, lives {l0} -> {g.lives}"));

        // ---- audio: music and sound effects switch independently
        bool m0 = Sound.I.MusicOn, f0 = Sound.I.SfxOn;
        Sound.I.SetMusic(false); Sound.I.SetSfx(true);
        bool indep1 = !Sound.I.MusicOn && Sound.I.SfxOn;
        Sound.I.SetMusic(true); Sound.I.SetSfx(false);
        bool indep2 = Sound.I.MusicOn && !Sound.I.SfxOn;
        Sound.I.SetMusic(m0); Sound.I.SetSfx(f0);
        bool audio = Sound.I.MusicReady && indep1 && indep2 && Sound.I.SfxPlayed > 0;
        results.Add(("audio", audio, $"music loops ready {Sound.I.MusicReady}, sound effects triggered {Sound.I.SfxPlayed}, music-off/sfx-on {indep1}, music-on/sfx-off {indep2}"));

        // ---- scores: saving a named score lists it in the table and exports it
        int rank = HighScores.Add(new ScoreEntry { name = "TESTER", score = 1234, level = 1, correct = 1, asked = 2 });
        bool listed = rank >= 0 && HighScores.List.Exists(e => e.name == "TESTER" && e.score == 1234);
        string exp = "";
        try { exp = HighScores.Export(); } catch (System.Exception e) { exp = "failed " + e.Message; }
        results.Add(("scores", listed && File.Exists(exp), $"saved TESTER 1234 at rank {rank + 1}, exported {File.Exists(exp)}"));

        Write();
        Application.Quit();
    }

    void Write()
    {
        var sb = new StringBuilder();
        sb.Append("{\"version\": 1, \"steps\": [");
        for (int i = 0; i < results.Count; i++)
        {
            var r = results[i];
            if (i > 0) sb.Append(", ");
            sb.Append("{\"step\": \"").Append(Esc(r.step)).Append("\", \"passed\": ").Append(r.ok ? "true" : "false")
              .Append(", \"detail\": \"").Append(Esc(r.detail)).Append("\"}");
        }
        sb.Append("]}");
        var dir = Path.GetDirectoryName(Path.GetFullPath(outPath));
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        File.WriteAllText(outPath, sb.ToString());
        Debug.Log("Self-test written to " + outPath + ": " + sb);
    }

    static string Esc(string s) => (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ");
}
