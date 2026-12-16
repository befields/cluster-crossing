using UnityEngine;

// All on-screen text: title menu, HUD, question panel, gate labels, feedback, name entry and the high score table.
public partial class Game
{
    Font fBlack, fBold, fText, fMono;
    Texture2D panel, panelHi, panelGreen, chip, white, lifeIcon;
    GUIStyle st;
    public int menuSel;
    float S => Screen.height / 720f;

    // what the HUD drew in the last frame (read by the self-test)
    public bool hudScore, hudLives, hudTimer, hudQuestion, hudGates, hudLevel;

    static readonly string[] TitleItems = { "PLAY", "HOW TO PLAY", "HIGH SCORES", "MUSIC", "SOUND FX", "QUIT" };
    static readonly string[] PauseItems = { "RESUME", "MUSIC", "SOUND FX", "QUIT TO TITLE" };

    void UIInit()
    {
        fBlack = Resources.Load<Font>("Fonts/RedHatDisplay-Black");
        fBold = Resources.Load<Font>("Fonts/RedHatDisplay-Bold");
        fText = Resources.Load<Font>("Fonts/RedHatText-Medium");
        fMono = Resources.Load<Font>("Fonts/RedHatMono-Bold");
        panel = Art.RoundRect(new Color(0.03f, 0.05f, 0.09f, 0.82f), new Color(0.3f, 0.75f, 0.9f, 0.55f));
        panelHi = Art.RoundRect(new Color(0.75f, 0.05f, 0.08f, 0.95f), new Color(1f, 0.5f, 0.5f, 0.9f));
        panelGreen = Art.RoundRect(new Color(0.05f, 0.45f, 0.15f, 0.95f), new Color(0.5f, 1f, 0.6f, 1f));
        chip = Art.RoundRect(new Color(0.85f, 0.06f, 0.1f, 1f), new Color(0.85f, 0.06f, 0.1f, 1f), 64, 30, 1);
        white = Art.Solid(Color.white);
        lifeIcon = Art.RoundRect(new Color(0.9f, 0.08f, 0.1f, 1f), new Color(1f, 0.6f, 0.6f, 1f), 32, 10, 2);
        st = new GUIStyle { richText = true, wordWrap = true };
    }

    GUIStyle Style(Font f, float size, Color c, TextAnchor a = TextAnchor.MiddleCenter, bool wrap = true)
    {
        st.font = f;
        st.fontSize = Mathf.Max(8, Mathf.RoundToInt(size * S));
        st.normal.textColor = c;
        st.alignment = a;
        st.wordWrap = wrap;
        return st;
    }

    void Text(Rect r, string s, Font f, float size, Color c, TextAnchor a = TextAnchor.MiddleCenter, bool shadow = true, bool wrap = true)
    {
        if (shadow)
        {
            var sr = r; sr.x += 2 * S; sr.y += 2 * S;
            GUI.Label(sr, s, Style(f, size, new Color(0, 0, 0, 0.7f * c.a), a, wrap));
        }
        GUI.Label(r, s, Style(f, size, c, a, wrap));
    }

    static readonly Color PanelFill = new Color(0.03f, 0.05f, 0.09f, 0.84f), PanelLine = new Color(0.3f, 0.75f, 0.9f, 0.6f);
    static readonly Color HiFill = new Color(0.78f, 0.04f, 0.08f, 0.96f), HiLine = new Color(1f, 0.55f, 0.55f, 0.95f);
    static readonly Color GreenFill = new Color(0.05f, 0.45f, 0.15f, 0.95f), GreenLine = new Color(0.5f, 1f, 0.6f, 1f);

    void Panel(Rect r, Texture2D tex = null)
    {
        Color fill = PanelFill, line = PanelLine;
        if (tex == panelHi) { fill = HiFill; line = HiLine; }
        else if (tex == panelGreen) { fill = GreenFill; line = GreenLine; }
        float rad = Mathf.Min(12f * S, r.height / 2f);
        GUI.DrawTexture(r, white, ScaleMode.StretchToFill, true, 0, fill, 0, rad);
        GUI.DrawTexture(r, white, ScaleMode.StretchToFill, true, 0, line, Mathf.Max(1f, 1.5f * S), rad);
    }

    Rect R(float x, float y, float w, float h) => new Rect(x * S, y * S, w * S, h * S);
    float W => Screen.width / S; // virtual width at 720p height

    void OnGUI()
    {
        if (st == null) return;
        if (Event.current.type == EventType.Repaint) { hudScore = hudLives = hudTimer = hudQuestion = hudGates = hudLevel = false; }
        GUI.depth = 0;
        switch (state)
        {
            case State.Title: DrawTitle(); break;
            case State.HowTo: DrawHowTo(); break;
            case State.Scores: DrawScores(); break;
            case State.Playing:
            case State.Dying:
            case State.Feedback:
            case State.Paused:
                DrawHud();
                if (state == State.Dying) DrawDying();
                if (state == State.Feedback) DrawFeedback();
                if (state == State.Paused) DrawPause();
                break;
            case State.NameEntry: DrawNameEntry(); break;
        }
        DrawAudioBadge();
    }

    // ------------------------------------------------------------------ title
    void DrawTitle()
    {
        float w = W;
        // dim
        GUI.color = new Color(0, 0, 0, 0.35f);
        GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), white);
        GUI.color = Color.white;
        float bob = Mathf.Sin(Time.time * 2f) * 4f;
        Text(R(0, 70 + bob, w, 90), "CLUSTER CROSSING", fBlack, 76, Color.white);
        Text(R(0, 150 + bob, w, 30), "<color=#ff4a55>OPEN SOURCE TECH ARCADE</color>  ·  hop · ride · answer", fBold, 20, new Color(0.85f, 0.92f, 1f));

        float mw = 360, mh = 44, my = 230;
        int n = TitleItems.Length;
        Panel(R(w / 2 - mw / 2 - 20, my - 16, mw + 40, n * (mh + 8) + 24));
        for (int i = 0; i < n; i++)
        {
            string label = TitleItems[i];
            if (i == 3) label = "MUSIC:  " + (Sound.I.MusicOn ? "ON" : "OFF");
            if (i == 4) label = "SOUND FX:  " + (Sound.I.SfxOn ? "ON" : "OFF");
            if (MenuButton(R(w / 2 - mw / 2, my + i * (mh + 8), mw, mh), label, i)) TitleAction(i);
        }
        MenuKeys(n, TitleAction);
        Text(R(0, 640, w, 24), "ARROWS / WASD to choose  ·  ENTER to select  ·  M music  ·  N sound  ·  F11 fullscreen", fText, 15, new Color(0.7f, 0.8f, 0.9f, 0.9f));
        var top = HighScores.List.Count > 0 ? HighScores.List[0] : null;
        if (top != null) Text(R(0, 668, w, 24), "TODAY'S TOP:  " + top.name + "  " + top.score.ToString("N0"), fMono, 16, new Color(1f, 0.85f, 0.3f));
    }

    void TitleAction(int i)
    {
        Sound.I.Play("select");
        switch (i)
        {
            case 0: StartGame(); break;
            case 1: state = State.HowTo; stateT = 0; break;
            case 2: lastRank = -1; state = State.Scores; stateT = 0; break;
            case 3: Sound.I.ToggleMusic(); break;
            case 4: Sound.I.ToggleSfx(); break;
            case 5: Application.Quit(); break;
        }
    }

    bool MenuButton(Rect r, string label, int idx)
    {
        bool hover = r.Contains(Event.current.mousePosition);
        if (hover && Event.current.type == EventType.MouseMove) menuSel = idx;
        bool sel = menuSel == idx;
        if (sel) Panel(r, panelHi);
        Text(r, (sel ? "›  " : "") + label, fBold, 22, sel ? Color.white : new Color(0.8f, 0.88f, 0.95f), TextAnchor.MiddleCenter, sel);
        if (Event.current.type == EventType.MouseDown && Event.current.button == 0 && hover)
        {
            menuSel = idx;
            Event.current.Use();
            return true;
        }
        return false;
    }

    void MenuKeys(int n, System.Action<int> act)
    {
        if (Event.current.type != EventType.KeyDown) return;
        var k = Event.current.keyCode;
        if (k == KeyCode.UpArrow || k == KeyCode.W) { menuSel = (menuSel + n - 1) % n; Sound.I.Play("move"); Event.current.Use(); }
        else if (k == KeyCode.DownArrow || k == KeyCode.S) { menuSel = (menuSel + 1) % n; Sound.I.Play("move"); Event.current.Use(); }
        else if (k == KeyCode.Return || k == KeyCode.KeypadEnter || k == KeyCode.Space) { Event.current.Use(); act(menuSel); }
    }

    // ------------------------------------------------------------------ how to play
    void DrawHowTo()
    {
        float w = W;
        GUI.color = new Color(0, 0, 0, 0.5f);
        GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), white);
        GUI.color = Color.white;
        Panel(R(w / 2 - 430, 60, 860, 580));
        Text(R(w / 2 - 400, 80, 800, 50), "HOW TO PLAY", fBlack, 40, Color.white);
        string body =
            "<b>Goal:</b> read the question at the top, then guide your robot across the board and hop into the gate (A, B, C or D) with the right answer.\n\n" +
            "<b>Move:</b> Arrow keys or WASD — one hop per press. On a touch screen, tap above, below or beside the robot.\n\n" +
            "<b>Traffic lanes:</b> dodge the bug bots and delivery trucks.\n" +
            "<b>Data stream:</b> don't fall in! Ride the shipping containers and pods. Pods that flash red are about to sink.\n" +
            "<b>Server racks</b> block the middle row. <b>Gold chips</b> are bonus points.\n\n" +
            "<b>Scoring:</b> +10 per new row, +50 per chip, +500 per right answer, +100 per answer streak, +10 per second left. Every 3 right answers = next level (faster!). Extra life every 5,000 points.\n\n" +
            "<b>You lose a life</b> when you're hit, fall in, run out of time, or pick the wrong gate (you'll see the right answer and why).\n\n" +
            "<b>M</b> music on/off   ·   <b>N</b> sound effects on/off   ·   <b>P / Esc</b> pause";
        Text(R(w / 2 - 390, 140, 780, 440), body, fText, 17, new Color(0.9f, 0.94f, 1f), TextAnchor.UpperLeft, false);
        Text(R(0, 600, w, 30), "PRESS ENTER TO GO BACK", fBold, 18, new Color(1f, 0.85f, 0.3f, 0.6f + Mathf.Sin(Time.time * 4) * 0.4f));
        if (stateT > 0.2f && (Event.current.type == EventType.KeyDown && (Event.current.keyCode == KeyCode.Return || Event.current.keyCode == KeyCode.Escape || Event.current.keyCode == KeyCode.Space) || Event.current.type == EventType.MouseDown))
        { Event.current.Use(); state = State.Title; Sound.I.Play("select"); }
    }

    // ------------------------------------------------------------------ HUD
    void DrawHud()
    {
        float w = W;
        // score (top-left)
        Panel(R(16, 14, 210, 78));
        Text(R(32, 18, 190, 22), "SCORE", fBold, 15, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleLeft, false);
        Text(R(32, 38, 190, 40), score.ToString("N0"), fMono, 32, Color.white, TextAnchor.MiddleLeft);
        hudScore = true;
        int hi = Mathf.Max(score, HighScores.List.Count > 0 ? HighScores.List[0].score : 0);
        Text(R(32, 92, 220, 22), "HI  " + hi.ToString("N0"), fMono, 15, new Color(1f, 0.85f, 0.3f), TextAnchor.MiddleLeft);

        // lives and level (top-right)
        Panel(R(w - 226, 14, 210, 78));
        Text(R(w - 210, 18, 100, 22), "LIVES", fBold, 15, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleLeft, false);
        for (int i = 0; i < lives; i++) { GUI.DrawTexture(R(w - 210 + i * 30, 50, 24, 10), white, ScaleMode.StretchToFill, true, 0, new Color(0.9f, 0.08f, 0.1f), 0, 5 * S); GUI.DrawTexture(R(w - 204 + i * 30, 40, 12, 14), white, ScaleMode.StretchToFill, true, 0, new Color(0.9f, 0.08f, 0.1f), 0, 4 * S); GUI.DrawTexture(R(w - 204 + i * 30, 49, 12, 3), white, ScaleMode.StretchToFill, true, 0, new Color(0.1f, 0.05f, 0.05f), 0, 0); }
        hudLives = true;
        Text(R(w - 110, 18, 80, 22), "LEVEL", fBold, 15, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleRight, false);
        Text(R(w - 110, 38, 80, 40), level.ToString(), fMono, 32, Color.white, TextAnchor.MiddleRight);
        hudLevel = true;
        if (streak >= 2) Text(R(w - 230, 92, 214, 22), "STREAK x" + streak, fMono, 15, new Color(0.4f, 1f, 0.6f), TextAnchor.MiddleRight);

        // question panel (top-centre)
        if (current != null)
        {
            float qw = Mathf.Min(w - 500, 760);
            Panel(R(w / 2 - qw / 2, 12, qw, 84));
            var chipR = R(w / 2 - qw / 2 + 14, 20, 120, 22);
            GUI.DrawTexture(chipR, white, ScaleMode.StretchToFill, true, 0, new Color(0.85f, 0.06f, 0.1f), 0, 11 * S);
            Text(chipR, current.q.topic.ToUpper(), fBold, 12, Color.white, TextAnchor.MiddleCenter, false);
            Text(R(w / 2 - qw / 2 + 140, 20, qw - 154, 22), "QUESTION " + asked, fBold, 13, new Color(0.6f, 0.75f, 0.85f), TextAnchor.MiddleLeft, false);
            Text(R(w / 2 - qw / 2 + 14, 44, qw - 28, 48), current.q.text, fBold, 21, Color.white, TextAnchor.MiddleCenter);
            hudQuestion = true;
        }

        // timer bar (bottom)
        float tw = 520;
        float frac = timerMax > 0 ? Mathf.Clamp01(timer / timerMax) : 0;
        Panel(R(w / 2 - tw / 2 - 10, 680, tw + 20, 26));
        Color tc = frac > 0.33f ? new Color(0.2f, 0.85f, 1f) : (Mathf.Repeat(Time.time * 4, 1) < 0.5f ? new Color(1f, 0.2f, 0.2f) : new Color(1f, 0.6f, 0.1f));
        GUI.color = tc;
        GUI.DrawTexture(R(w / 2 - tw / 2, 687, tw * frac, 12), white, ScaleMode.StretchToFill, true, 0, tc, 0, 6 * S);
        GUI.color = Color.white;
        Text(R(w / 2 - tw / 2 - 90, 680, 70, 26), "TIME", fBold, 14, new Color(0.7f, 0.85f, 0.95f), TextAnchor.MiddleRight);
        Text(R(w / 2 + tw / 2 + 18, 680, 60, 26), Mathf.CeilToInt(timer).ToString(), fMono, 18, tc, TextAnchor.MiddleLeft);
        hudTimer = true;

        // gate labels, projected above each gate
        if (current != null && cam != null)
        {
            for (int g = 0; g < 4; g++)
            {
                Vector3 sp = cam.WorldToScreenPoint(new Vector3(GateX[g], 0.85f, GoalRow - 0.2f));
                if (sp.z < 0) continue;
                float lw = 166, lh = 52;
                float cx = sp.x / S, cy = (Screen.height - sp.y) / S;
                var r = R(cx - lw / 2, cy - lh / 2, lw, lh);
                bool reveal = state == State.Feedback;
                Texture2D bg = panel;
                if (reveal && g == current.correct) bg = panelGreen;
                else if (reveal && g == lastGate && !lastCorrect) bg = panelHi;
                Panel(r, bg);
                var lr = new Rect(r.x + 6 * S, r.y + 6 * S, 30 * S, r.height - 12 * S);
                GUI.DrawTexture(lr, white, ScaleMode.StretchToFill, true, 0, GateCol[g], 0, 8 * S);
                Text(lr, Letters[g], fBlack, 20, new Color(0.05f, 0.05f, 0.1f), TextAnchor.MiddleCenter, false);
                Text(new Rect(r.x + 40 * S, r.y + 2 * S, r.width - 46 * S, r.height - 4 * S), current.answers[g], fBold, 14, Color.white, TextAnchor.MiddleCenter);
            }
            hudGates = true;
        }

        // popups
        foreach (var p in popups)
        {
            if (cam == null) break;
            Vector3 sp = cam.WorldToScreenPoint(p.world + Vector3.up * (0.5f + p.t * 1.2f));
            var c = p.col; c.a = 1f - p.t / 1.2f;
            Text(new Rect(sp.x - 100 * S, Screen.height - sp.y - 20 * S, 200 * S, 40 * S), p.text, fBlack, 26, c);
        }

        if (levelBanner > 0 && state == State.Playing)
        {
            float a = Mathf.Clamp01(levelBanner * 2f);
            Text(R(0, 300, w, 70), "LEVEL " + level, fBlack, 64, new Color(1f, 1f, 1f, a));
            Text(R(0, 362, w, 30), level == 1 ? "Find the right gate!" : "Traffic speeds up!", fBold, 22, new Color(1f, 0.85f, 0.3f, a));
        }
    }

    void DrawDying()
    {
        float w = W;
        Text(R(0, 300, w, 60), deathReason, fBlack, 44, new Color(1f, 0.35f, 0.35f));
        Text(R(0, 356, w, 30), lives - 1 > 0 ? (lives - 1) + (lives - 1 == 1 ? " LIFE LEFT" : " LIVES LEFT") : "LAST LIFE LOST", fBold, 20, Color.white);
    }

    void DrawFeedback()
    {
        float w = W;
        float pw = 700;
        Panel(R(w / 2 - pw / 2, 250, pw, 210), lastCorrect ? null : null);
        if (lastCorrect)
        {
            Text(R(w / 2 - pw / 2, 262, pw, 56), "CORRECT!  +" + lastAward, fBlack, 46, new Color(0.4f, 1f, 0.55f));
        }
        else
        {
            Text(R(w / 2 - pw / 2, 262, pw, 56), "NOT QUITE!", fBlack, 46, new Color(1f, 0.35f, 0.35f));
        }
        Text(R(w / 2 - pw / 2 + 20, 318, pw - 40, 30), "Answer: <b>" + Letters[current.correct] + "  ·  " + current.answers[current.correct] + "</b>", fBold, 21, Color.white);
        Text(R(w / 2 - pw / 2 + 30, 350, pw - 60, 70), current.q.why, fText, 18, new Color(0.85f, 0.92f, 1f));
        if (stateT > 1f) Text(R(w / 2 - pw / 2, 420, pw, 30), "PRESS ENTER TO CONTINUE", fBold, 15, new Color(1f, 0.85f, 0.3f, 0.6f + Mathf.Sin(Time.time * 4) * 0.4f));
    }

    void DrawPause()
    {
        float w = W;
        GUI.color = new Color(0, 0, 0, 0.55f);
        GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), white);
        GUI.color = Color.white;
        Text(R(0, 170, w, 70), "PAUSED", fBlack, 60, Color.white);
        float mw = 340, mh = 44, my = 260;
        Panel(R(w / 2 - mw / 2 - 20, my - 16, mw + 40, PauseItems.Length * (mh + 8) + 24));
        for (int i = 0; i < PauseItems.Length; i++)
        {
            string label = PauseItems[i];
            if (i == 1) label = "MUSIC:  " + (Sound.I.MusicOn ? "ON" : "OFF");
            if (i == 2) label = "SOUND FX:  " + (Sound.I.SfxOn ? "ON" : "OFF");
            if (MenuButton(R(w / 2 - mw / 2, my + i * (mh + 8), mw, mh), label, i)) PauseAction(i);
        }
        MenuKeys(PauseItems.Length, PauseAction);
        if (Event.current.type == EventType.KeyDown && (Event.current.keyCode == KeyCode.Escape || Event.current.keyCode == KeyCode.P) && stateT > 0.1f)
        { Event.current.Use(); PauseAction(0); }
    }

    void PauseAction(int i)
    {
        Sound.I.Play("select");
        switch (i)
        {
            case 0: state = State.Playing; break;
            case 1: Sound.I.ToggleMusic(); break;
            case 2: Sound.I.ToggleSfx(); break;
            case 3: state = State.Title; menuSel = 0; Sound.I.Track("menu"); hero.gameObject.SetActive(true); BuildLanes(1); foreach (var o in orbs) if (o.t) Destroy(o.t.gameObject); orbs.Clear(); current = null; break;
        }
    }

    // ------------------------------------------------------------------ game over + name entry
    void DrawNameEntry()
    {
        float w = W;
        GUI.color = new Color(0, 0, 0, 0.55f);
        GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), white);
        GUI.color = Color.white;
        Text(R(0, 80, w, 80), "GAME OVER", fBlack, 72, new Color(1f, 0.3f, 0.35f));
        Panel(R(w / 2 - 330, 180, 660, 420));
        Text(R(w / 2 - 300, 196, 600, 30), "YOUR SCORE", fBold, 20, new Color(0.7f, 0.85f, 0.95f));
        Text(R(w / 2 - 300, 226, 600, 70), score.ToString("N0"), fMono, 60, Color.white);
        Text(R(w / 2 - 300, 300, 600, 30), "Level " + level + "   ·   " + correctTotal + " of " + asked + " answered right   ·   best streak " + bestStreak, fText, 17, new Color(0.85f, 0.9f, 1f));
        bool qual = HighScores.Qualifies(score);
        Text(R(w / 2 - 300, 342, 600, 30), qual ? "NEW HIGH SCORE! ENTER YOUR NAME" : "ENTER YOUR NAME", fBold, 22, new Color(1f, 0.85f, 0.3f));
        var box = R(w / 2 - 220, 384, 440, 64);
        Panel(box, panelHi);
        string caret = Mathf.Repeat(Time.time * 2, 1) < 0.5f ? "_" : " ";
        Text(box, nameEntry + caret, fMono, 36, Color.white);
        Text(R(w / 2 - 300, 462, 600, 26), "Type with the keyboard (up to 12 letters)  ·  BACKSPACE to fix  ·  ENTER to save", fText, 15, new Color(0.7f, 0.8f, 0.9f));
        if (MenuButtonPlain(R(w / 2 - 110, 510, 220, 48), "SAVE SCORE")) SubmitName();

        var e = Event.current;
        if (e.type == EventType.KeyDown && stateT > 0.6f)
        {
            if (e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter) { e.Use(); SubmitName(); return; }
            if (e.keyCode == KeyCode.Backspace) { if (nameEntry.Length > 0) nameEntry = nameEntry.Substring(0, nameEntry.Length - 1); e.Use(); return; }
            char c = e.character;
            if (c != '\0' && nameEntry.Length < 12 && (char.IsLetterOrDigit(c) || c == ' ' || c == '-' || c == '_' || c == '.'))
            {
                nameEntry += char.ToUpperInvariant(c);
                Sound.I.Play("move", 0.5f);
                e.Use();
            }
        }
    }

    bool MenuButtonPlain(Rect r, string label)
    {
        bool hover = r.Contains(Event.current.mousePosition);
        Panel(r, hover ? panelHi : panel);
        Text(r, label, fBold, 20, Color.white);
        if (Event.current.type == EventType.MouseDown && hover) { Event.current.Use(); return true; }
        return false;
    }

    // ------------------------------------------------------------------ high scores
    string exportMsg = "";
    bool confirmClear;

    void DrawScores()
    {
        float w = W;
        GUI.color = new Color(0, 0, 0, 0.55f);
        GUI.DrawTexture(new Rect(0, 0, Screen.width, Screen.height), white);
        GUI.color = Color.white;
        Text(R(0, 40, w, 70), "ALL-TIME HIGH SCORES", fBlack, 52, Color.white);
        Panel(R(w / 2 - 380, 120, 760, 470));
        var list = HighScores.List;
        Text(R(w / 2 - 350, 132, 60, 26), "RANK", fBold, 14, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleLeft, false);
        Text(R(w / 2 - 270, 132, 260, 26), "NAME", fBold, 14, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleLeft, false);
        Text(R(w / 2 + 20, 132, 80, 26), "LEVEL", fBold, 14, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleCenter, false);
        Text(R(w / 2 + 100, 132, 90, 26), "RIGHT", fBold, 14, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleCenter, false);
        Text(R(w / 2 + 190, 132, 160, 26), "SCORE", fBold, 14, new Color(1f, 0.45f, 0.5f), TextAnchor.MiddleRight, false);
        for (int i = 0; i < HighScores.Max; i++)
        {
            float y = 162 + i * 41;
            bool mine = i == lastRank;
            if (mine) Panel(R(w / 2 - 364, y - 2, 728, 38), panelHi);
            Color c = mine ? Color.white : (i == 0 ? new Color(1f, 0.85f, 0.3f) : new Color(0.88f, 0.93f, 1f));
            if (i < list.Count)
            {
                var s = list[i];
                Text(R(w / 2 - 350, y, 60, 34), (i + 1).ToString(), fMono, 20, c, TextAnchor.MiddleLeft);
                Text(R(w / 2 - 270, y, 280, 34), s.name, fMono, 20, c, TextAnchor.MiddleLeft, true, false);
                Text(R(w / 2 + 20, y, 80, 34), s.level.ToString(), fMono, 20, c, TextAnchor.MiddleCenter);
                Text(R(w / 2 + 100, y, 90, 34), s.correct + "/" + s.asked, fMono, 20, c, TextAnchor.MiddleCenter);
                Text(R(w / 2 + 190, y, 160, 34), s.score.ToString("N0"), fMono, 20, c, TextAnchor.MiddleRight);
            }
            else Text(R(w / 2 - 350, y, 60, 34), (i + 1).ToString(), fMono, 20, new Color(1, 1, 1, 0.3f), TextAnchor.MiddleLeft);
        }
        string sub = lastRank < 0 && score > 0 && stateT < 30 && current != null ? "Not in the top 10 this time — try again!" : "";
        if (sub != "") Text(R(0, 594, w, 26), sub, fBold, 17, new Color(1f, 0.6f, 0.6f));
        Text(R(0, 622, w, 26), confirmClear ? "Clear ALL scores? Press Y to confirm, any other key to cancel" :
            "ENTER play again  ·  ESC title  ·  E export scores for upload", fBold, 17, new Color(1f, 0.85f, 0.3f));
        if (exportMsg != "") Text(R(0, 650, w, 24), exportMsg, fText, 14, new Color(0.7f, 0.9f, 1f));

        var e = Event.current;
        if (e.type == EventType.KeyDown && stateT > 0.3f)
        {
            if (confirmClear)
            {
                if (e.keyCode == KeyCode.Y) { HighScores.Clear(); exportMsg = "High score table cleared."; }
                confirmClear = false; e.Use(); return;
            }
            if (e.keyCode == KeyCode.Return || e.keyCode == KeyCode.KeypadEnter || e.keyCode == KeyCode.Space) { e.Use(); exportMsg = ""; StartGame(); }
            else if (e.keyCode == KeyCode.Escape) { e.Use(); exportMsg = ""; state = State.Title; menuSel = 0; current = null; hero.gameObject.SetActive(true); }
            else if (e.keyCode == KeyCode.E)
            {
                e.Use();
                try { exportMsg = "Saved: " + HighScores.Export(); }
                catch (System.Exception ex) { exportMsg = "Export failed: " + ex.Message; }
                Sound.I.Play("select");
            }
            else if (e.keyCode == KeyCode.Backspace && e.control && e.shift) { e.Use(); confirmClear = true; }
        }
        if (e.type == EventType.MouseDown && stateT > 0.3f) { e.Use(); state = State.Title; menuSel = 0; current = null; hero.gameObject.SetActive(true); }
    }

    // ------------------------------------------------------------------ audio badge
    void DrawAudioBadge()
    {
        if (state == State.Playing || state == State.Dying || state == State.Feedback || state == State.Paused)
        {
            Text(R(16, 682, 300, 24), "M  MUSIC " + (Sound.I.MusicOn ? "ON" : "OFF") + "    N  SOUND " + (Sound.I.SfxOn ? "ON" : "OFF"), fBold, 13,
                new Color(0.7f, 0.85f, 0.95f, 0.85f), TextAnchor.MiddleLeft);
        }
    }
}
