using System.Collections.Generic;
using UnityEngine;

public enum State { Title, HowTo, Scores, Playing, Dying, Feedback, Paused, NameEntry }
public enum LaneKind { Safe, Road, Stream, Goal }
public enum MoverKind { Truck, Bug, Container, Pod }

public class Mover
{
    public MoverKind kind;
    public float x, len;
    public Transform t;
    public List<Transform> parts = new List<Transform>(); // legs, wheels or pod discs
    public List<Renderer> rings = new List<Renderer>();
    public float phase;      // pod sink cycle offset
    public bool sinks;
    public float depth;      // 0 = surfaced, 1 = submerged
}

public class Lane
{
    public int row;
    public LaneKind kind;
    public float speed;      // base cells/second
    public int dir;
    public List<Mover> movers = new List<Mover>();
}

class Bit { public Transform t; public Vector3 v; public float life, max; public Vector3 spin; }
class Popup { public string text; public Vector3 world; public float t; public Color col; }

public partial class Game : MonoBehaviour
{
    // ---------------- tuning (see MECHANICS.md)
    public const int MinX = -7, MaxX = 7, GoalRow = 12, MedianRow = 6;
    public const float Wrap = 11f;
    public const float HopTime = 0.14f, HopHeight = 0.45f;
    public const int StartLives = 3, MaxLives = 5, ExtraLifeEvery = 5000;
    public const int PtsRow = 10, PtsOrb = 50, PtsCorrect = 500, PtsStreak = 100, PtsPerSecond = 10, PtsLevel = 250;
    public const int AnswersPerLevel = 3;
    public static readonly int[] GateX = { -6, -2, 2, 6 };
    public static readonly string[] Letters = { "A", "B", "C", "D" };
    public static readonly Color[] GateCol = { new Color(1f, 0.25f, 0.3f), new Color(0.2f, 0.85f, 1f), new Color(1f, 0.8f, 0.15f), new Color(0.35f, 1f, 0.45f) };

    public static Game I;
    public State state = State.Title;
    public Camera cam;

    // run state
    public int score, lives, level, correctTotal, asked, streak, bestStreak, nextLifeAt;
    public float timer, timerMax;
    public int furthestRow;
    public AskedQuestion current;
    List<Question> deck;
    int deckPos;
    System.Random rng = new System.Random();

    // player
    public Vector3 ppos;
    Vector3 hopFrom, hopTo;
    float hopT = -1f;
    public bool Hopping => hopT >= 0f;
    public float PlayerX => ppos.x;
    public int PlayerRow => Mathf.RoundToInt(ppos.z);
    Transform hero, heroBody, heroHat;
    float heroYaw, heroYawTarget;
    Mover riding;
    Vector2Int queued;
    bool hasQueued;
    int pendingGate = -1;
    public float maxHopY;

    // board
    public readonly List<Lane> lanes = new List<Lane>();
    readonly HashSet<int> rackCols = new HashSet<int>();
    readonly List<Transform> rackObjs = new List<Transform>();
    readonly List<(Transform t, int x, int row)> orbs = new List<(Transform, int, int)>();
    Transform board, movers;
    Material streamMat;
    readonly List<Renderer> gatePortals = new List<Renderer>();
    readonly List<Light> gateLights = new List<Light>();

    // feedback
    public bool lastCorrect;
    public int lastGate;
    float stateT;
    string deathReason = "";
    float shake;
    float levelBanner;
    float tickAcc;
    readonly List<Bit> bits = new List<Bit>();
    readonly List<Popup> popups = new List<Popup>();
    public int lastRank = -1;
    public string nameEntry = "";

    // input injection (self-test)
    readonly Queue<Vector2Int> injected = new Queue<Vector2Int>();
    public void Inject(Vector2Int d) => injected.Enqueue(d);

    void Awake()
    {
        I = this;
    }

    public void Build()
    {
        board = new GameObject("Board").transform;
        movers = new GameObject("Movers").transform;
        BuildBoard();
        hero = Art.Hero(transform, out heroBody, out heroHat);
        hero.localScale = Vector3.one * 1.35f;
        BuildLanes(1);
        ppos = new Vector3(0, 0, 0);
        PlaceHero();
        UIInit();
        Sound.I.Track("menu");
    }

    // ------------------------------------------------------------------ board construction
    void BuildBoard()
    {
        var gridTex = Art.GridTexture(new Color(0.09f, 0.11f, 0.15f), new Color(0.16f, 0.5f, 0.6f), 128, 3);
        var safeMat = Art.Textured(gridTex, Color.white, 0.6f, false);
        safeMat.mainTextureScale = new Vector2(15, 1);
        var roadMat = Art.Lit(new Color(0.045f, 0.05f, 0.065f), 0.35f, 0.1f);
        var floorTex = Art.GridTexture(new Color(0.03f, 0.035f, 0.05f), new Color(0.07f, 0.09f, 0.14f), 128, 2);
        var floorMat = Art.Textured(floorTex, Color.white, 0.5f, false);
        floorMat.mainTextureScale = new Vector2(40, 40);

        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.75f, 6), new Vector3(80, 0.1f, 80), floorMat, null, false).GetComponent<Renderer>().receiveShadows = true;

        // safe rows
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.2f, 0), new Vector3(15, 0.4f, 1), safeMat);
        var med = Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.2f, MedianRow), new Vector3(15, 0.4f, 1), safeMat);
        // start pad glow
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, 0.01f, -0.47f), new Vector3(15, 0.02f, 0.04f), Art.Glow(new Color(0.2f, 0.8f, 1f), 2f), null, false);
        // road
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.22f, 3), new Vector3(15, 0.4f, 5), roadMat);
        var dash = Art.Glow(new Color(0.55f, 0.35f, 1f), 1.6f);
        var edge = Art.Glow(new Color(1f, 0.55f, 0.1f), 2f);
        for (int r = 1; r < 5; r++)
            for (int x = MinX; x <= MaxX; x++)
                Art.Part(board, PrimitiveType.Cube, new Vector3(x, -0.01f, r + 0.5f), new Vector3(0.45f, 0.02f, 0.05f), dash, null, false);
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.01f, 0.52f), new Vector3(15, 0.02f, 0.05f), edge, null, false);
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.01f, 5.48f), new Vector3(15, 0.02f, 0.05f), edge, null, false);
        // stream
        streamMat = Art.Textured(Art.StreamTexture(), new Color(0.4f, 0.6f, 0.8f), 0.95f, true, 1.4f);
        streamMat.mainTextureScale = new Vector2(3, 2.5f);
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.45f, 9), new Vector3(30, 0.4f, 5), streamMat, null, false);
        var bank = Art.Glow(new Color(0.1f, 0.9f, 1f), 2.5f);
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.01f, 6.48f), new Vector3(15, 0.03f, 0.05f), bank, null, false);
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.01f, 11.52f), new Vector3(15, 0.03f, 0.05f), bank, null, false);
        // goal row base
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, -0.2f, GoalRow), new Vector3(15, 0.4f, 1), safeMat);

        // side tunnels where traffic enters/leaves
        var wallMat = Art.Lit(new Color(0.06f, 0.065f, 0.08f), 0.5f, 0.4f);
        var trim = Art.Glow(new Color(0.85f, 0.05f, 0.08f), 2.2f);
        for (int s = -1; s <= 1; s += 2)
        {
            float cx = s * 11f;
            Art.Box(board, new Vector3(cx, 0.3f, 6), new Vector3(6.8f, 1.4f, 13.4f), wallMat);
            Art.Part(board, PrimitiveType.Cube, new Vector3(s * 7.63f, 0.7f, 6), new Vector3(0.06f, 0.06f, 13.2f), trim, null, false);
            Art.Part(board, PrimitiveType.Cube, new Vector3(s * 7.63f, -0.1f, 6), new Vector3(0.06f, 0.04f, 13.2f), trim, null, false);
            for (int r = 0; r <= GoalRow; r += 2)
            {
                var rk = Art.Rack(board);
                rk.localPosition = new Vector3(s * (8.4f + (r % 4 == 0 ? 0 : 1.1f)), 1f, r);
                rk.localScale = Vector3.one * 0.9f;
            }
        }
        // back wall with racks behind the gates
        Art.Box(board, new Vector3(0, 0.6f, GoalRow + 1.5f), new Vector3(30, 2.2f, 1.6f), wallMat);
        for (int x = -12; x <= 12; x += 1)
        {
            var rk = Art.Rack(board);
            rk.localPosition = new Vector3(x, 1.7f, GoalRow + 1.6f);
        }
        Art.Part(board, PrimitiveType.Cube, new Vector3(0, 1.72f, GoalRow + 0.69f), new Vector3(30, 0.05f, 0.05f), trim, null, false);

        // gates and firewall blocks
        var gateFrame = Art.Lit(new Color(0.16f, 0.17f, 0.2f), 0.8f, 0.7f);
        var fw = Art.Lit(new Color(0.2f, 0.05f, 0.04f), 0.5f, 0.2f);
        var fwGlow = Art.Glow(new Color(1f, 0.3f, 0.05f), 2.5f);
        for (int x = MinX; x <= MaxX; x++)
        {
            int gi = System.Array.IndexOf(GateX, x);
            if (gi >= 0) continue;
            bool nextToGate = System.Array.IndexOf(GateX, x - 1) >= 0 || System.Array.IndexOf(GateX, x + 1) >= 0;
            if (nextToGate) continue; // gate pillars stand here
            Art.Box(board, new Vector3(x, 0.4f, GoalRow), new Vector3(0.92f, 0.8f, 0.8f), fw);
            Art.Part(board, PrimitiveType.Cube, new Vector3(x, 0.55f, GoalRow - 0.41f), new Vector3(0.8f, 0.06f, 0.02f), fwGlow, null, false);
            Art.Part(board, PrimitiveType.Cube, new Vector3(x, 0.3f, GoalRow - 0.41f), new Vector3(0.8f, 0.06f, 0.02f), fwGlow, null, false);
        }
        for (int g = 0; g < 4; g++)
        {
            float gx = GateX[g];
            var gt = new GameObject("Gate" + g).transform;
            gt.SetParent(board, false);
            gt.localPosition = new Vector3(gx, 0, GoalRow);
            var glow = Art.Glow(GateCol[g], 3f);
            for (int s = -1; s <= 1; s += 2)
            {
                Art.Box(gt, new Vector3(s * 0.95f, 0.8f, 0), new Vector3(0.36f, 1.6f, 0.6f), gateFrame);
                Art.Part(gt, PrimitiveType.Cube, new Vector3(s * 0.76f, 0.8f, -0.1f), new Vector3(0.04f, 1.5f, 0.04f), glow, null, false);
            }
            Art.Box(gt, new Vector3(0, 1.72f, 0), new Vector3(2.3f, 0.3f, 0.62f), gateFrame);
            Art.Part(gt, PrimitiveType.Cube, new Vector3(0, 1.55f, -0.1f), new Vector3(1.52f, 0.04f, 0.04f), glow, null, false);
            var portal = Art.Part(gt, PrimitiveType.Cube, new Vector3(0, 0.78f, 0.12f), new Vector3(1.5f, 1.5f, 0.03f), Art.GlowUnique(GateCol[g], 0.6f), null, false);
            gatePortals.Add(portal.GetComponent<Renderer>());
            Art.Part(gt, PrimitiveType.Cube, new Vector3(0, 0.01f, 0), new Vector3(1.5f, 0.02f, 0.9f), Art.Glow(GateCol[g], 1.2f), null, false);
            var lg = new GameObject("GateLight").AddComponent<Light>();
            lg.transform.SetParent(gt, false);
            lg.transform.localPosition = new Vector3(0, 1.2f, -0.8f);
            lg.type = LightType.Point;
            lg.color = GateCol[g];
            lg.range = 3.5f;
            lg.intensity = 2.5f;
            gateLights.Add(lg);
        }
    }

    // ------------------------------------------------------------------ lanes and movers
    struct LaneDef { public int row; public LaneKind kind; public MoverKind mk; public float speed; public int dir; public int count; public float len; }

    LaneDef[] Defs(int lvl)
    {
        return new[]
        {
            new LaneDef { row = 1, kind = LaneKind.Road, mk = MoverKind.Truck, speed = 1.5f, dir = 1, count = 3, len = 1.8f },
            new LaneDef { row = 2, kind = LaneKind.Road, mk = MoverKind.Bug, speed = 1.9f, dir = -1, count = 4, len = 0.8f },
            new LaneDef { row = 3, kind = LaneKind.Road, mk = MoverKind.Truck, speed = 2.3f, dir = 1, count = 3, len = 1.8f },
            new LaneDef { row = 4, kind = LaneKind.Road, mk = MoverKind.Bug, speed = 1.4f, dir = -1, count = lvl >= 3 ? 6 : 5, len = 0.8f },
            new LaneDef { row = 5, kind = LaneKind.Road, mk = MoverKind.Bug, speed = 3.4f, dir = 1, count = lvl >= 4 ? 3 : 2, len = 0.8f },
            new LaneDef { row = 7, kind = LaneKind.Stream, mk = MoverKind.Container, speed = 1.2f, dir = 1, count = 3, len = 3f },
            new LaneDef { row = 8, kind = LaneKind.Stream, mk = MoverKind.Pod, speed = 1.7f, dir = -1, count = 4, len = 3f },
            new LaneDef { row = 9, kind = LaneKind.Stream, mk = MoverKind.Container, speed = 2.1f, dir = 1, count = 3, len = 4f },
            new LaneDef { row = 10, kind = LaneKind.Stream, mk = MoverKind.Pod, speed = 1.5f, dir = -1, count = 5, len = 2f },
            new LaneDef { row = 11, kind = LaneKind.Stream, mk = MoverKind.Container, speed = 1.8f, dir = 1, count = 3, len = 3f },
        };
    }

    public float SpeedMult => Mathf.Min(1f + 0.07f * correctTotal, 2.1f);

    void BuildLanes(int lvl)
    {
        foreach (Transform c in movers) Destroy(c.gameObject);
        lanes.Clear();
        foreach (var d in Defs(lvl))
        {
            var lane = new Lane { row = d.row, kind = d.kind, speed = d.speed, dir = d.dir };
            float spacing = (Wrap * 2f) / d.count;
            float off = (float)rng.NextDouble() * spacing;
            for (int i = 0; i < d.count; i++)
            {
                var m = new Mover { kind = d.mk, len = d.len };
                m.x = -Wrap + off + i * spacing + (float)(rng.NextDouble() - 0.5) * spacing * 0.25f;
                MakeMoverVisual(m, lane);
                if (d.mk == MoverKind.Pod)
                {
                    m.sinks = (lvl >= 2 && d.row == 8 && i % 2 == 0) || (lvl >= 3 && d.row == 10 && i % 2 == 1);
                    m.phase = (float)rng.NextDouble() * 7f;
                }
                lane.movers.Add(m);
            }
            lanes.Add(lane);
        }
        // median racks block a few cells
        foreach (var r in rackObjs) Destroy(r.gameObject);
        rackObjs.Clear();
        rackCols.Clear();
        int racks = Mathf.Min(3 + lvl, 6);
        while (rackCols.Count < racks)
        {
            int x = rng.Next(MinX, MaxX + 1);
            if (x == 0 || rackCols.Contains(x - 1) || rackCols.Contains(x + 1)) continue;
            rackCols.Add(x);
        }
        foreach (int x in rackCols)
        {
            var rk = Art.Rack(board);
            rk.localPosition = new Vector3(x, 0, MedianRow);
            rk.localScale = new Vector3(0.95f, 0.75f, 0.95f);
            rackObjs.Add(rk);
        }
    }

    void MakeMoverVisual(Mover m, Lane lane)
    {
        Transform t;
        switch (m.kind)
        {
            case MoverKind.Truck:
            {
                Color[] cols = { new Color(1f, 0.45f, 0.08f), new Color(0.9f, 0.9f, 0.93f), new Color(0.15f, 0.45f, 0.95f) };
                t = Art.Truck(movers, cols[rng.Next(cols.Length)], out var wheels);
                m.parts.AddRange(wheels);
                t.localEulerAngles = new Vector3(0, lane.dir > 0 ? 0 : 180, 0);
                break;
            }
            case MoverKind.Bug:
            {
                t = Art.Bug(movers, out var legs);
                t.localScale = Vector3.one * 1.3f;
                m.parts.AddRange(legs);
                t.localEulerAngles = new Vector3(0, lane.dir > 0 ? 90 : -90, 0);
                break;
            }
            case MoverKind.Container:
            {
                Color[] cols = { new Color(0.75f, 0.06f, 0.06f), new Color(0.75f, 0.06f, 0.06f), new Color(0.15f, 0.35f, 0.45f), new Color(0.55f, 0.57f, 0.6f) };
                t = Art.Container(movers, m.len, cols[rng.Next(cols.Length)]);
                break;
            }
            default:
            {
                t = new GameObject("Pods").transform;
                t.SetParent(movers, false);
                int n = Mathf.RoundToInt(m.len);
                for (int i = 0; i < n; i++)
                {
                    var p = Art.Pod(t, out var ring);
                    p.localPosition = new Vector3(i - (n - 1) / 2f, 0, 0);
                    m.parts.Add(p);
                    m.rings.Add(ring);
                }
                break;
            }
        }
        m.t = t;
        PositionMover(m, lane, 0);
    }

    float PlatformTop(Mover m) => m.kind == MoverKind.Container ? 0.5f : 0.32f - m.depth * 0.6f;

    void PositionMover(Mover m, Lane lane, float time)
    {
        float y = 0;
        if (m.kind == MoverKind.Container) y = -0.12f + Mathf.Sin(time * 2f + m.x * 0.7f) * 0.03f;
        if (m.kind == MoverKind.Pod) y = -0.05f + Mathf.Sin(time * 2.5f + m.phase) * 0.03f - m.depth * 0.6f;
        if (m.kind == MoverKind.Bug) y = Mathf.Abs(Mathf.Sin(time * 14f + m.phase)) * 0.04f;
        m.t.localPosition = new Vector3(m.x, y, lane.row);
    }

    void UpdateMovers(float dt)
    {
        float time = Time.time;
        float mult = SpeedMult;
        foreach (var lane in lanes)
        {
            float v = lane.speed * lane.dir * mult;
            foreach (var m in lane.movers)
            {
                m.x += v * dt;
                if (m.x > Wrap) m.x -= Wrap * 2;
                if (m.x < -Wrap) m.x += Wrap * 2;
                // animation
                if (m.kind == MoverKind.Truck)
                    foreach (var w in m.parts) w.Rotate(0, -Mathf.Abs(v) * dt * 340f, 0, Space.Self);
                if (m.kind == MoverKind.Bug)
                    for (int i = 0; i < m.parts.Count; i++)
                        m.parts[i].localEulerAngles = new Vector3(0, Mathf.Sin(time * 18f + i * 1.7f) * 25f, 0);
                if (m.kind == MoverKind.Pod)
                {
                    float d = 0;
                    Color c = new Color(0.1f, 1f, 0.6f);
                    if (m.sinks)
                    {
                        float cyc = Mathf.Repeat(time + m.phase, 7f);
                        if (cyc > 3.6f && cyc < 4.6f) c = (Mathf.Repeat(cyc * 6, 1) < 0.5f) ? new Color(1f, 0.2f, 0.1f) : new Color(1f, 0.7f, 0.1f);
                        if (cyc >= 4.6f && cyc < 5.0f) d = (cyc - 4.6f) / 0.4f;
                        else if (cyc >= 5.0f && cyc < 6.2f) d = 1f;
                        else if (cyc >= 6.2f && cyc < 6.6f) d = 1f - (cyc - 6.2f) / 0.4f;
                        if (d > 0.3f) c = new Color(1f, 0.1f, 0.1f);
                    }
                    m.depth = d;
                    foreach (var r in m.rings) r.material.SetColor("_EmissionColor", c * 2.5f);
                    for (int i = 0; i < m.parts.Count; i++) m.parts[i].Rotate(0, dt * 40f * lane.dir, 0);
                }
                PositionMover(m, lane, time);
            }
        }
        // stream scroll
        if (streamMat != null) streamMat.mainTextureOffset = new Vector2(time * 0.05f, time * 0.02f);
    }

    Lane LaneAt(int row)
    {
        foreach (var l in lanes) if (l.row == row) return l;
        return null;
    }

    LaneKind KindOf(int row)
    {
        if (row == 0 || row == MedianRow) return LaneKind.Safe;
        if (row == GoalRow) return LaneKind.Goal;
        if (row >= 1 && row <= 5) return LaneKind.Road;
        return LaneKind.Stream;
    }

    // ------------------------------------------------------------------ run control
    public void StartGame()
    {
        score = 0; lives = StartLives; level = 1; correctTotal = 0; asked = 0; streak = 0; bestStreak = 0;
        nextLifeAt = ExtraLifeEvery;
        deck = Questions.ShuffledDeck(rng);
        deckPos = 0;
        BuildLanes(1);
        NextQuestion();
        Respawn();
        state = State.Playing;
        Sound.I.Track("game");
        Sound.I.Play("start");
        levelBanner = 2.2f;
    }

    void NextQuestion()
    {
        if (deckPos >= deck.Count) { deck = Questions.ShuffledDeck(rng); deckPos = 0; }
        current = Questions.Ask(deck[deckPos++], rng);
        asked++;
        SpawnOrbs();
    }

    void Respawn()
    {
        ppos = new Vector3(0, 0, 0);
        hopT = -1;
        riding = null;
        hasQueued = false;
        pendingGate = -1;
        furthestRow = 0;
        timerMax = level >= 5 ? 35f : level >= 3 ? 40f : 45f;
        timer = timerMax;
        heroYawTarget = 0;
        hero.gameObject.SetActive(true);
        PlaceHero();
    }

    void SpawnOrbs()
    {
        foreach (var o in orbs) if (o.t) Destroy(o.t.gameObject);
        orbs.Clear();
        int n = 3;
        int guard = 0;
        while (orbs.Count < n && guard++ < 100)
        {
            int row = rng.Next(1, 7);
            int x = rng.Next(MinX, MaxX + 1);
            if (row == MedianRow && rackCols.Contains(x)) continue;
            bool dup = false;
            foreach (var o in orbs) if (o.x == x && o.row == row) dup = true;
            if (dup) continue;
            var t = Art.Orb(board);
            t.localPosition = new Vector3(x, 0.5f, row);
            orbs.Add((t, x, row));
        }
    }

    // ------------------------------------------------------------------ frame update
    void Update()
    {
        float dt = Time.deltaTime;
        stateT += dt;
        HandleGlobalKeys();

        if (state != State.Paused) UpdateMovers(dt);
        UpdateBits(dt);
        UpdateOrbs();
        UpdateGates();

        switch (state)
        {
            case State.Title:
                hero.gameObject.SetActive(true);
                ppos = new Vector3(0, 0, 0);
                heroYawTarget = Mathf.Sin(Time.time * 0.8f) * 40f;
                break;
            case State.Playing:
                UpdatePlaying(dt);
                break;
            case State.Dying:
                if (stateT > 1.4f) AfterLifeLost();
                break;
            case State.Feedback:
            {
                float hold = lastCorrect ? 2.6f : 5.5f;
                bool skip = stateT > 1.0f && ConfirmPressed();
                if (stateT > hold || skip) AfterFeedback();
                break;
            }
        }
        AnimateHero(dt);
        UpdateCamera(dt);
        if (levelBanner > 0) levelBanner -= dt;
        for (int i = popups.Count - 1; i >= 0; i--) { popups[i].t += dt; if (popups[i].t > 1.2f) popups.RemoveAt(i); }
    }

    bool ConfirmPressed() => Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.KeypadEnter) || Input.GetKeyDown(KeyCode.Space) || Input.GetMouseButtonDown(0);

    void HandleGlobalKeys()
    {
        if (state == State.NameEntry) return; // typing letters there
        if (Input.GetKeyDown(KeyCode.M)) Sound.I.ToggleMusic();
        if (Input.GetKeyDown(KeyCode.N)) Sound.I.ToggleSfx();
        if (Input.GetKeyDown(KeyCode.F11) || ((Input.GetKey(KeyCode.LeftAlt) || Input.GetKey(KeyCode.RightAlt)) && Input.GetKeyDown(KeyCode.Return)))
            Screen.fullScreenMode = Screen.fullScreenMode == FullScreenMode.Windowed ? FullScreenMode.FullScreenWindow : FullScreenMode.Windowed;
    }

    Vector2Int ReadDir()
    {
        if (injected.Count > 0) return injected.Dequeue();
        if (Input.GetKeyDown(KeyCode.UpArrow) || Input.GetKeyDown(KeyCode.W)) return Vector2Int.up;
        if (Input.GetKeyDown(KeyCode.DownArrow) || Input.GetKeyDown(KeyCode.S)) return Vector2Int.down;
        if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.A)) return Vector2Int.left;
        if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.D)) return Vector2Int.right;
        if (Input.GetMouseButtonDown(0) && cam != null)
        {
            // tap / click relative to the hero (touch-screen kiosks)
            Vector3 sp = cam.WorldToScreenPoint(hero.position + Vector3.up * 0.4f);
            Vector2 d = (Vector2)Input.mousePosition - (Vector2)sp;
            if (d.magnitude < 12f) return Vector2Int.up;
            if (Mathf.Abs(d.x) > Mathf.Abs(d.y)) return d.x > 0 ? Vector2Int.right : Vector2Int.left;
            return d.y > 0 ? Vector2Int.up : Vector2Int.down;
        }
        return Vector2Int.zero;
    }

    void UpdatePlaying(float dt)
    {
        if (Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.P)) { state = State.Paused; stateT = 0; menuSel = 0; Sound.I.Play("select"); return; }

        timer -= dt;
        if (timer < 6f)
        {
            tickAcc += dt;
            if (tickAcc > 1f) { tickAcc = 0; Sound.I.Play("tick"); }
        }
        if (timer <= 0f) { timer = 0; Die("TIME'S UP!"); return; }

        var d = ReadDir();
        if (d != Vector2Int.zero)
        {
            if (Hopping) { queued = d; hasQueued = true; }
            else TryHop(d);
        }

        if (Hopping)
        {
            hopT += dt / HopTime;
            float k = Mathf.Clamp01(hopT);
            Vector3 p = Vector3.Lerp(hopFrom, hopTo, k);
            p.y = Mathf.Lerp(hopFrom.y, hopTo.y, k) + 4f * HopHeight * k * (1 - k);
            ppos = p;
            maxHopY = Mathf.Max(maxHopY, p.y - Mathf.Max(hopFrom.y, hopTo.y));
            if (hopT >= 1f) { hopT = -1; Land(); if (state != State.Playing) return; }
        }
        else
        {
            if (hasQueued) { hasQueued = false; TryHop(queued); }
            // ride platforms
            if (KindOf(PlayerRow) == LaneKind.Stream)
            {
                var lane = LaneAt(PlayerRow);
                if (riding != null && lane != null)
                {
                    ppos.x += lane.speed * lane.dir * SpeedMult * dt;
                    ppos.y = PlatformTop(riding);
                    if (riding.depth > 0.5f) { Die("YOUR POD SANK!", "splash"); return; }
                    if (Mathf.Abs(ppos.x) > 7.4f) { Die("SWEPT AWAY!", "splash"); return; }
                    if (!OnMover(riding, ppos.x)) riding = null;
                }
                if (riding == null) { Die("FELL IN THE DATA STREAM!", "splash"); return; }
            }
        }

        // road hazards
        int row = PlayerRow;
        if (KindOf(row) == LaneKind.Road)
        {
            var lane = LaneAt(row);
            if (lane != null && (!Hopping || Mathf.Abs(ppos.z - row) < 0.3f))
                foreach (var m in lane.movers)
                    if (Mathf.Abs(ppos.x - m.x) < m.len / 2f + 0.3f)
                    {
                        Die(m.kind == MoverKind.Truck ? "HIT BY A DELIVERY TRUCK!" : "BITTEN BY A BUG!", "hit");
                        return;
                    }
        }
        PlaceHero();
    }

    bool OnMover(Mover m, float x) => Mathf.Abs(x - m.x) <= m.len / 2f + 0.12f && m.depth < 0.5f;

    void TryHop(Vector2Int d)
    {
        heroYawTarget = d == Vector2Int.up ? 0 : d == Vector2Int.down ? 180 : d == Vector2Int.left ? -90 : 90;
        int fromRow = PlayerRow;
        int toRow = fromRow + d.y;
        if (toRow < 0) { Bump(); return; }
        var toKind = KindOf(toRow);
        float tx = ppos.x + d.x;
        if (toKind != LaneKind.Stream) tx = Mathf.Round(tx);
        if (tx < MinX - 0.01f || tx > MaxX + 0.01f)
        {
            if (toKind != LaneKind.Stream) { Bump(); return; }
        }
        pendingGate = -1;
        if (toKind == LaneKind.Goal)
        {
            int best = -1;
            for (int g = 0; g < 4; g++) if (Mathf.Abs(ppos.x - GateX[g]) <= 0.85f) best = g;
            if (best < 0) { Bump(); return; }
            tx = GateX[best];
            pendingGate = best;
        }
        if (toRow == MedianRow && rackCols.Contains(Mathf.RoundToInt(tx))) { Bump(); return; }

        hopFrom = ppos;
        float ty = 0;
        if (toKind == LaneKind.Stream)
        {
            var lane = LaneAt(toRow);
            Mover target = null;
            // predict where platforms will be when we land
            if (lane != null)
                foreach (var m in lane.movers)
                {
                    float futureX = m.x + lane.speed * lane.dir * SpeedMult * HopTime;
                    if (Mathf.Abs(tx - futureX) <= m.len / 2f + 0.12f) target = m;
                }
            ty = target != null ? PlatformTop(target) : -0.3f;
        }
        hopTo = new Vector3(tx, ty, toRow);
        hopT = 0;
        maxHopY = 0;
        riding = null;
        Sound.I.Play("hop", 0.8f);
    }

    void Bump()
    {
        Sound.I.Play("bump", 0.6f);
        bumpT = 0.15f;
    }
    float bumpT;

    void Land()
    {
        ppos = hopTo;
        int row = PlayerRow;
        var kind = KindOf(row);
        if (row > furthestRow && kind != LaneKind.Goal)
        {
            AddScore((row - furthestRow) * PtsRow, null);
            furthestRow = row;
        }
        if (kind == LaneKind.Stream)
        {
            var lane = LaneAt(row);
            riding = null;
            if (lane != null) foreach (var m in lane.movers) if (OnMover(m, ppos.x)) riding = m;
            if (riding == null) { Die("FELL IN THE DATA STREAM!", "splash"); return; }
            ppos.y = PlatformTop(riding);
        }
        else ppos.y = 0;

        // orbs
        for (int i = orbs.Count - 1; i >= 0; i--)
        {
            var o = orbs[i];
            if (o.row == row && Mathf.Abs(o.x - ppos.x) < 0.5f)
            {
                Burst(o.t.position, new Color(1f, 0.8f, 0.2f), 14);
                Destroy(o.t.gameObject);
                orbs.RemoveAt(i);
                AddScore(PtsOrb, o.t.position);
                Sound.I.Play("orb");
            }
        }
        if (kind == LaneKind.Goal && pendingGate >= 0) EnterGate(pendingGate);
    }

    public void EnterGate(int g)
    {
        lastGate = g;
        lastCorrect = g == current.correct;
        state = State.Feedback;
        stateT = 0;
        hasQueued = false;
        Vector3 gp = new Vector3(GateX[g], 1f, GoalRow);
        if (lastCorrect)
        {
            correctTotal++;
            streak++;
            bestStreak = Mathf.Max(bestStreak, streak);
            int pts = PtsCorrect + PtsStreak * Mathf.Min(streak - 1, 5) + Mathf.CeilToInt(timer) * PtsPerSecond;
            lastAward = pts;
            AddScore(pts, gp);
            Burst(gp, new Color(0.3f, 1f, 0.5f), 40);
            Sound.I.Play("correct");
            Sound.I.Play("gate", 0.6f);
            hero.gameObject.SetActive(false);
        }
        else
        {
            streak = 0;
            lastAward = 0;
            Burst(gp, new Color(1f, 0.2f, 0.2f), 30);
            Sound.I.Play("wrong");
            shake = 0.35f;
        }
    }
    public int lastAward;

    void AfterFeedback()
    {
        if (lastCorrect)
        {
            int newLevel = 1 + correctTotal / AnswersPerLevel;
            if (newLevel > level)
            {
                level = newLevel;
                AddScore(PtsLevel * (level - 1), null);
                levelBanner = 2.5f;
                Sound.I.Play("levelup");
                BuildLanes(level);
            }
            NextQuestion();
            Respawn();
            state = State.Playing;
        }
        else
        {
            lives--;
            if (lives <= 0) { GameOver(); return; }
            NextQuestion();
            Respawn();
            state = State.Playing;
        }
        stateT = 0;
    }

    void Die(string why, string sfx = "hit")
    {
        if (state != State.Playing) return;
        deathReason = why;
        state = State.Dying;
        stateT = 0;
        shake = 0.4f;
        streak = 0;
        Sound.I.Play(sfx);
        Burst(hero.position + Vector3.up * 0.4f, sfx == "splash" ? new Color(0.2f, 0.8f, 1f) : new Color(1f, 0.3f, 0.2f), 30);
        hero.gameObject.SetActive(false);
        riding = null;
        hopT = -1;
    }

    void AfterLifeLost()
    {
        lives--;
        if (lives <= 0) { GameOver(); return; }
        Respawn();
        state = State.Playing;
        stateT = 0;
    }

    void GameOver()
    {
        state = State.NameEntry;
        stateT = 0;
        nameEntry = PlayerPrefs.GetString("lastName", "");
        lastRank = -1;
        Sound.I.Play("gameover");
        Sound.I.Track("menu");
        hero.gameObject.SetActive(false);
    }

    public void SubmitName()
    {
        string n = nameEntry.Trim();
        if (n.Length == 0) n = "PLAYER";
        PlayerPrefs.SetString("lastName", n);
        lastRank = HighScores.Add(new ScoreEntry { name = n, score = score, level = level, correct = correctTotal, asked = asked });
        state = State.Scores;
        stateT = 0;
        Sound.I.Play("select");
    }

    void AddScore(int pts, Vector3? where)
    {
        score += pts;
        if (where.HasValue) popups.Add(new Popup { text = "+" + pts, world = where.Value, col = new Color(1f, 0.9f, 0.4f) });
        while (score >= nextLifeAt)
        {
            nextLifeAt += ExtraLifeEvery;
            if (lives < MaxLives) { lives++; Sound.I.Play("life"); popups.Add(new Popup { text = "1UP!", world = hero.position + Vector3.up, col = new Color(0.4f, 1f, 0.5f) }); }
        }
    }

    // ------------------------------------------------------------------ visuals
    void PlaceHero()
    {
        if (hero == null) return;
        hero.position = ppos;
    }

    void AnimateHero(float dt)
    {
        heroYaw = Mathf.MoveTowardsAngle(heroYaw, heroYawTarget, dt * 900f);
        hero.rotation = Quaternion.Euler(0, heroYaw, 0);
        float sq = 1f;
        if (Hopping)
        {
            float k = Mathf.Clamp01(hopT);
            sq = 1f + Mathf.Sin(k * Mathf.PI) * 0.18f;
        }
        else
        {
            sq = 1f + Mathf.Sin(Time.time * 4f) * 0.025f;
        }
        if (bumpT > 0) { bumpT -= dt; sq = 0.85f; }
        heroBody.localScale = new Vector3(1f / Mathf.Sqrt(sq), sq, 1f / Mathf.Sqrt(sq));
        heroHat.localEulerAngles = new Vector3(-8 + (Hopping ? -10 : 0), 0, 6);
        if (state == State.Title) hero.position = new Vector3(0, Mathf.Abs(Mathf.Sin(Time.time * 3f)) * 0.15f, 0);
    }

    void UpdateCamera(float dt)
    {
        if (cam == null) return;
        Vector3 basePos = new Vector3(0, 12.4f, -6.3f);
        Vector3 look = new Vector3(0, 0, 6.3f);
        if (state == State.Title)
        {
            look = new Vector3(0, 0, 6.0f);
            float a = Time.time * 0.12f;
            basePos = new Vector3(Mathf.Sin(a) * 4f, 11.5f, -5.5f);
        }
        if (shake > 0) shake -= dt;
        Vector3 jitter = shake > 0 ? Random.insideUnitSphere * shake * 0.35f : Vector3.zero;
        cam.transform.position = Vector3.Lerp(cam.transform.position, basePos, dt * 3f) + jitter;
        cam.transform.rotation = Quaternion.Slerp(cam.transform.rotation, Quaternion.LookRotation(look - cam.transform.position), dt * 4f);
    }

    public void SnapCamera()
    {
        Vector3 basePos = state == State.Title ? new Vector3(0, 11.5f, -5.5f) : new Vector3(0, 12.4f, -6.3f);
        cam.transform.position = basePos;
        cam.transform.rotation = Quaternion.LookRotation(new Vector3(0, 0, state == State.Title ? 6.0f : 6.3f) - basePos);
    }

    void UpdateOrbs()
    {
        float t = Time.time;
        foreach (var o in orbs)
            if (o.t)
            {
                o.t.localPosition = new Vector3(o.x, 0.45f + Mathf.Sin(t * 3f + o.x) * 0.08f, o.row);
                o.t.localRotation = Quaternion.Euler(0, t * 120f, 0);
            }
    }

    void UpdateGates()
    {
        float t = Time.time;
        for (int g = 0; g < gatePortals.Count; g++)
        {
            Color c = GateCol[g];
            float inten = 0.5f + Mathf.Sin(t * 3f + g) * 0.2f;
            if (state == State.Feedback)
            {
                if (g == current.correct) { c = new Color(0.3f, 1f, 0.4f); inten = 2.5f + Mathf.Sin(t * 12f) * 1f; }
                else if (g == lastGate && !lastCorrect) { c = new Color(1f, 0.1f, 0.1f); inten = 2f; }
                else inten = 0.15f;
            }
            gatePortals[g].material.SetColor("_EmissionColor", c * inten);
            gateLights[g].color = c;
            gateLights[g].intensity = 1.5f + inten;
        }
    }

    void Burst(Vector3 at, Color c, int n)
    {
        var mat = Art.Glow(c, 3f);
        for (int i = 0; i < n; i++)
        {
            var go = Art.Part(null, PrimitiveType.Cube, at, Vector3.one * Random.Range(0.06f, 0.14f), mat, null, false);
            bits.Add(new Bit
            {
                t = go.transform,
                v = new Vector3(Random.Range(-3f, 3f), Random.Range(2f, 6f), Random.Range(-3f, 3f)),
                life = 0, max = Random.Range(0.6f, 1.1f),
                spin = Random.insideUnitSphere * 720f
            });
        }
    }

    void UpdateBits(float dt)
    {
        for (int i = bits.Count - 1; i >= 0; i--)
        {
            var b = bits[i];
            b.life += dt;
            b.v += Vector3.down * 12f * dt;
            b.t.position += b.v * dt;
            b.t.Rotate(b.spin * dt);
            if (b.t.position.y < 0.05f && b.v.y < 0) { b.v.y *= -0.4f; b.v.x *= 0.7f; b.v.z *= 0.7f; }
            float s = 1f - b.life / b.max;
            if (b.life >= b.max) { Destroy(b.t.gameObject); bits.RemoveAt(i); }
            else b.t.localScale = Vector3.one * 0.12f * s;
        }
    }

    // ------------------------------------------------------------------ test hooks
    public bool RoadClearNear(int row, float x, float margin)
    {
        var lane = LaneAt(row);
        if (lane == null) return true;
        foreach (var m in lane.movers) if (Mathf.Abs(m.x - x) < m.len / 2f + margin) return false;
        return true;
    }
    public bool RackAt(int x) => rackCols.Contains(x);
    public string DeathReason => deathReason;
}
