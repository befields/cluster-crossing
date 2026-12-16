using System.Collections.Generic;
using UnityEngine;

// Materials and procedurally assembled 3D models (all original shapes built from primitives).
public static class Art
{
    static Material baseLit, baseEmissive;
    static readonly Dictionary<string, Material> cache = new Dictionary<string, Material>();
    static readonly Dictionary<PrimitiveType, Mesh> meshes = new Dictionary<PrimitiveType, Mesh>();
    static Mesh roundedBox;

    public static void Init()
    {
        baseLit = Resources.Load<Material>("Mats/Lit");
        baseEmissive = Resources.Load<Material>("Mats/LitEmissive");
        if (baseLit == null) baseLit = new Material(Shader.Find("Standard"));
        if (baseEmissive == null) baseEmissive = baseLit;
    }

    public static Material Lit(Color c, float smooth = 0.5f, float metal = 0.05f)
    {
        string key = "L" + c + smooth + metal;
        if (cache.TryGetValue(key, out var m)) return m;
        m = new Material(baseLit);
        m.SetColor("_Color", c);
        m.SetFloat("_Glossiness", smooth);
        m.SetFloat("_Metallic", metal);
        cache[key] = m;
        return m;
    }

    public static Material Glow(Color c, float intensity = 2.5f, Color? baseCol = null)
    {
        string key = "G" + c + intensity + baseCol;
        if (cache.TryGetValue(key, out var m)) return m;
        m = new Material(baseEmissive);
        m.SetColor("_Color", baseCol ?? c * 0.6f);
        m.EnableKeyword("_EMISSION");
        m.SetColor("_EmissionColor", c * intensity);
        m.SetFloat("_Glossiness", 0.8f);
        cache[key] = m;
        return m;
    }

    // A fresh (uncached) emissive material whose colour can be animated per object.
    public static Material GlowUnique(Color c, float intensity)
    {
        var m = new Material(baseEmissive);
        m.SetColor("_Color", c * 0.5f);
        m.EnableKeyword("_EMISSION");
        m.SetColor("_EmissionColor", c * intensity);
        return m;
    }

    public static Material Textured(Texture2D tex, Color tint, float smooth, bool emissive, float emitIntensity = 1f)
    {
        var m = new Material(emissive ? baseEmissive : baseLit);
        m.SetTexture("_MainTex", tex);
        m.SetColor("_Color", tint);
        m.SetFloat("_Glossiness", smooth);
        if (emissive)
        {
            m.EnableKeyword("_EMISSION");
            m.SetTexture("_EmissionMap", tex);
            m.SetColor("_EmissionColor", Color.white * emitIntensity);
        }
        return m;
    }

    static Mesh MeshOf(PrimitiveType t)
    {
        if (meshes.TryGetValue(t, out var m)) return m;
        var go = GameObject.CreatePrimitive(t);
        m = go.GetComponent<MeshFilter>().sharedMesh;
        Object.Destroy(go);
        meshes[t] = m;
        return m;
    }

    public static GameObject Part(Transform parent, PrimitiveType t, Vector3 pos, Vector3 scale, Material mat, Vector3? euler = null, bool shadows = true)
    {
        var go = new GameObject(t.ToString());
        go.transform.SetParent(parent, false);
        go.transform.localPosition = pos;
        go.transform.localScale = scale;
        if (euler.HasValue) go.transform.localEulerAngles = euler.Value;
        go.AddComponent<MeshFilter>().sharedMesh = MeshOf(t);
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = shadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
        return go;
    }

    public static GameObject Box(Transform parent, Vector3 pos, Vector3 scale, Material mat, Vector3? euler = null, bool shadows = true)
    {
        var go = new GameObject("RBox");
        go.transform.SetParent(parent, false);
        go.transform.localPosition = pos;
        go.transform.localScale = scale;
        if (euler.HasValue) go.transform.localEulerAngles = euler.Value;
        go.AddComponent<MeshFilter>().sharedMesh = RoundedBox();
        var r = go.AddComponent<MeshRenderer>();
        r.sharedMaterial = mat;
        r.shadowCastingMode = shadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
        return go;
    }

    // Unit cube with bevelled edges (soft highlights look much nicer than hard cubes).
    static Mesh RoundedBox()
    {
        if (roundedBox != null) return roundedBox;
        const float b = 0.08f; // bevel
        var verts = new List<Vector3>();
        var norms = new List<Vector3>();
        var tris = new List<int>();
        // Build from 6 faces inset by bevel, plus edge strips and corner tris via a "superellipsoid" style sampling.
        float[] g = { -1f, -0.97f, -0.92f, -0.86f, -0.84f, 0f, 0.84f, 0.86f, 0.92f, 0.97f, 1f };
        int n = g.Length - 1; // grid per face
        Vector3[] dirs = { Vector3.right, Vector3.left, Vector3.up, Vector3.down, Vector3.forward, Vector3.back };
        foreach (var d in dirs)
        {
            Vector3 u = Mathf.Abs(d.y) > 0.5f ? Vector3.right : Vector3.up;
            Vector3 v = Vector3.Cross(d, u);
            int start = verts.Count;
            for (int i = 0; i <= n; i++)
                for (int j = 0; j <= n; j++)
                {
                    float a = g[i], c = g[j];
                    Vector3 p = d + u * a + v * c; // on cube [-1,1]
                    // inner box half size
                    float h = 1f - b * 2f;
                    Vector3 inner = new Vector3(Mathf.Clamp(p.x, -h, h), Mathf.Clamp(p.y, -h, h), Mathf.Clamp(p.z, -h, h));
                    Vector3 nrm = (p - inner);
                    if (nrm.sqrMagnitude < 1e-6f) nrm = d; else nrm.Normalize();
                    Vector3 pos = inner + nrm * (b * 2f);
                    verts.Add(pos * 0.5f);
                    norms.Add(nrm);
                }
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                {
                    int i0 = start + i * (n + 1) + j;
                    int i1 = i0 + 1, i2 = i0 + (n + 1), i3 = i2 + 1;
                    tris.Add(i0); tris.Add(i1); tris.Add(i2);
                    tris.Add(i1); tris.Add(i3); tris.Add(i2);
                }
        }
        // fix winding: ensure outward-facing
        var vt = verts.ToArray();
        for (int t = 0; t < tris.Count; t += 3)
        {
            Vector3 a = vt[tris[t]], bb = vt[tris[t + 1]], c = vt[tris[t + 2]];
            Vector3 fn = Vector3.Cross(bb - a, c - a);
            if (Vector3.Dot(fn, norms[tris[t]]) < 0) { int tmp = tris[t + 1]; tris[t + 1] = tris[t + 2]; tris[t + 2] = tmp; }
        }
        roundedBox = new Mesh { name = "RoundedBox" };
        roundedBox.SetVertices(verts);
        roundedBox.SetNormals(norms);
        roundedBox.SetTriangles(tris, 0);
        roundedBox.RecalculateBounds();
        return roundedBox;
    }

    // ---------------- Models ----------------

    public static Transform Hero(Transform parent, out Transform body, out Transform hat)
    {
        var root = new GameObject("Hero").transform;
        root.SetParent(parent, false);
        body = new GameObject("Body").transform;
        body.SetParent(root, false);
        var white = Lit(new Color(0.92f, 0.94f, 0.97f), 0.85f, 0.05f);
        var grey = Lit(new Color(0.35f, 0.38f, 0.45f), 0.6f, 0.4f);
        var visor = Glow(new Color(0.2f, 0.9f, 1f), 3.2f, new Color(0.02f, 0.05f, 0.08f));
        var red = Lit(new Color(0.85f, 0.04f, 0.05f), 0.55f, 0f);
        var black = Lit(new Color(0.05f, 0.05f, 0.06f), 0.4f, 0f);
        // feet
        Part(body, PrimitiveType.Sphere, new Vector3(-0.17f, 0.07f, 0.02f), new Vector3(0.2f, 0.14f, 0.26f), grey);
        Part(body, PrimitiveType.Sphere, new Vector3(0.17f, 0.07f, 0.02f), new Vector3(0.2f, 0.14f, 0.26f), grey);
        // torso
        Part(body, PrimitiveType.Sphere, new Vector3(0, 0.3f, 0), new Vector3(0.48f, 0.42f, 0.42f), white);
        Part(body, PrimitiveType.Sphere, new Vector3(0, 0.3f, 0.17f), new Vector3(0.16f, 0.16f, 0.1f), Glow(new Color(1f, 0.25f, 0.2f), 2.5f));
        // arms
        Part(body, PrimitiveType.Capsule, new Vector3(-0.29f, 0.3f, 0), new Vector3(0.11f, 0.13f, 0.11f), grey, new Vector3(0, 0, 25));
        Part(body, PrimitiveType.Capsule, new Vector3(0.29f, 0.3f, 0), new Vector3(0.11f, 0.13f, 0.11f), grey, new Vector3(0, 0, -25));
        // head
        Part(body, PrimitiveType.Sphere, new Vector3(0, 0.66f, 0), new Vector3(0.5f, 0.42f, 0.46f), white);
        Part(body, PrimitiveType.Sphere, new Vector3(0, 0.66f, 0.12f), new Vector3(0.4f, 0.22f, 0.26f), visor);
        // antenna ears
        Part(body, PrimitiveType.Cylinder, new Vector3(-0.26f, 0.66f, 0), new Vector3(0.1f, 0.03f, 0.1f), grey, new Vector3(0, 0, 90));
        Part(body, PrimitiveType.Cylinder, new Vector3(0.26f, 0.66f, 0), new Vector3(0.1f, 0.03f, 0.1f), grey, new Vector3(0, 0, 90));
        // fedora
        hat = new GameObject("Hat").transform;
        hat.SetParent(body, false);
        hat.localPosition = new Vector3(0, 0.84f, -0.01f);
        hat.localEulerAngles = new Vector3(-8, 0, 6);
        Part(hat, PrimitiveType.Cylinder, Vector3.zero, new Vector3(0.62f, 0.015f, 0.56f), red);
        Part(hat, PrimitiveType.Cylinder, new Vector3(0, 0.1f, 0), new Vector3(0.34f, 0.1f, 0.3f), red);
        Part(hat, PrimitiveType.Sphere, new Vector3(0, 0.2f, 0), new Vector3(0.33f, 0.08f, 0.29f), red);
        Part(hat, PrimitiveType.Cylinder, new Vector3(0, 0.04f, 0), new Vector3(0.345f, 0.03f, 0.305f), black);
        return root;
    }

    public static Transform Bug(Transform parent, out List<Transform> legs)
    {
        var root = new GameObject("Bug").transform;
        root.SetParent(parent, false);
        var shell = Lit(new Color(0.45f, 0.14f, 0.62f), 0.9f, 0.25f);
        var stripe = Glow(new Color(1f, 0.15f, 0.85f), 3f);
        var eye = Glow(new Color(1f, 0.1f, 0.05f), 4f);
        var leg = Lit(new Color(0.12f, 0.12f, 0.15f), 0.5f, 0.6f);
        Part(root, PrimitiveType.Sphere, new Vector3(0, 0.28f, -0.05f), new Vector3(0.62f, 0.34f, 0.78f), shell);
        Part(root, PrimitiveType.Cube, new Vector3(0, 0.44f, -0.05f), new Vector3(0.04f, 0.04f, 0.66f), stripe);
        Part(root, PrimitiveType.Cube, new Vector3(-0.16f, 0.4f, -0.05f), new Vector3(0.03f, 0.03f, 0.55f), stripe, new Vector3(0, 0, 25));
        Part(root, PrimitiveType.Cube, new Vector3(0.16f, 0.4f, -0.05f), new Vector3(0.03f, 0.03f, 0.55f), stripe, new Vector3(0, 0, -25));
        Part(root, PrimitiveType.Sphere, new Vector3(0, 0.26f, 0.36f), new Vector3(0.36f, 0.24f, 0.26f), shell);
        Part(root, PrimitiveType.Sphere, new Vector3(-0.1f, 0.3f, 0.47f), Vector3.one * 0.09f, eye);
        Part(root, PrimitiveType.Sphere, new Vector3(0.1f, 0.3f, 0.47f), Vector3.one * 0.09f, eye);
        Part(root, PrimitiveType.Cylinder, new Vector3(-0.08f, 0.42f, 0.5f), new Vector3(0.02f, 0.12f, 0.02f), leg, new Vector3(40, 0, 20));
        Part(root, PrimitiveType.Cylinder, new Vector3(0.08f, 0.42f, 0.5f), new Vector3(0.02f, 0.12f, 0.02f), leg, new Vector3(40, 0, -20));
        legs = new List<Transform>();
        for (int s = -1; s <= 1; s += 2)
            for (int i = 0; i < 3; i++)
            {
                var pivot = new GameObject("Leg").transform;
                pivot.SetParent(root, false);
                pivot.localPosition = new Vector3(s * 0.22f, 0.22f, -0.25f + i * 0.25f);
                Part(pivot, PrimitiveType.Cube, new Vector3(s * 0.16f, -0.08f, 0), new Vector3(0.34f, 0.04f, 0.04f), leg, new Vector3(0, 0, s * -30));
                legs.Add(pivot);
            }
        return root;
    }

    public static Transform Truck(Transform parent, Color body, out List<Transform> wheels)
    {
        var root = new GameObject("Truck").transform;
        root.SetParent(parent, false);
        var paint = Lit(body, 0.75f, 0.2f);
        var dark = Lit(new Color(0.12f, 0.13f, 0.16f), 0.6f, 0.3f);
        var glass = Lit(new Color(0.05f, 0.1f, 0.18f), 0.95f, 0.5f);
        var strip = Glow(new Color(0.2f, 0.6f, 1f), 3f);
        var lamp = Glow(new Color(1f, 0.95f, 0.8f), 5f);
        var tail = Glow(new Color(1f, 0.1f, 0.05f), 3f);
        // facing +x; length 1.8
        Box(root, new Vector3(-0.25f, 0.55f, 0), new Vector3(1.25f, 0.75f, 0.78f), paint);
        Box(root, new Vector3(0.6f, 0.45f, 0), new Vector3(0.5f, 0.55f, 0.74f), dark);
        Box(root, new Vector3(0.78f, 0.55f, 0), new Vector3(0.16f, 0.3f, 0.66f), glass);
        Part(root, PrimitiveType.Cube, new Vector3(-0.25f, 0.3f, 0.395f), new Vector3(1.2f, 0.05f, 0.01f), strip, null, false);
        Part(root, PrimitiveType.Cube, new Vector3(-0.25f, 0.3f, -0.395f), new Vector3(1.2f, 0.05f, 0.01f), strip, null, false);
        Part(root, PrimitiveType.Cube, new Vector3(0.86f, 0.32f, 0.26f), new Vector3(0.02f, 0.08f, 0.14f), lamp, null, false);
        Part(root, PrimitiveType.Cube, new Vector3(0.86f, 0.32f, -0.26f), new Vector3(0.02f, 0.08f, 0.14f), lamp, null, false);
        Part(root, PrimitiveType.Cube, new Vector3(-0.88f, 0.4f, 0.3f), new Vector3(0.02f, 0.08f, 0.1f), tail, null, false);
        Part(root, PrimitiveType.Cube, new Vector3(-0.88f, 0.4f, -0.3f), new Vector3(0.02f, 0.08f, 0.1f), tail, null, false);
        wheels = new List<Transform>();
        float[] xs = { -0.55f, 0.55f };
        foreach (var x in xs)
            for (int s = -1; s <= 1; s += 2)
            {
                var w = Part(root, PrimitiveType.Cylinder, new Vector3(x, 0.17f, s * 0.36f), new Vector3(0.34f, 0.06f, 0.34f), dark, new Vector3(90, 0, 0));
                wheels.Add(w.transform);
            }
        return root;
    }

    public static Transform Container(Transform parent, float length, Color paintCol)
    {
        var root = new GameObject("Container").transform;
        root.SetParent(parent, false);
        var paint = Lit(paintCol, 0.45f, 0.35f);
        var rib = Lit(paintCol * 0.75f, 0.4f, 0.35f);
        var white = Lit(new Color(0.9f, 0.9f, 0.92f), 0.5f, 0.2f);
        float L = length - 0.12f;
        Box(root, new Vector3(0, 0.32f, 0), new Vector3(L, 0.6f, 0.82f), paint);
        int ribs = Mathf.RoundToInt(L * 4);
        for (int i = 0; i < ribs; i++)
        {
            float x = -L / 2 + 0.12f + i * (L - 0.24f) / Mathf.Max(1, ribs - 1);
            Part(root, PrimitiveType.Cube, new Vector3(x, 0.32f, 0.41f), new Vector3(0.05f, 0.52f, 0.03f), rib);
            Part(root, PrimitiveType.Cube, new Vector3(x, 0.32f, -0.41f), new Vector3(0.05f, 0.52f, 0.03f), rib);
        }
        for (int sx = -1; sx <= 1; sx += 2)
            for (int sz = -1; sz <= 1; sz += 2)
                Part(root, PrimitiveType.Cube, new Vector3(sx * (L / 2 - 0.04f), 0.62f, sz * 0.38f), new Vector3(0.1f, 0.06f, 0.1f), white);
        // door latches
        Part(root, PrimitiveType.Cube, new Vector3(L / 2 + 0.01f, 0.32f, 0.12f), new Vector3(0.02f, 0.5f, 0.03f), white);
        Part(root, PrimitiveType.Cube, new Vector3(L / 2 + 0.01f, 0.32f, -0.12f), new Vector3(0.02f, 0.5f, 0.03f), white);
        return root;
    }

    public static Transform Pod(Transform parent, out Renderer ring)
    {
        var root = new GameObject("Pod").transform;
        root.SetParent(parent, false);
        var hull = Lit(new Color(0.85f, 0.88f, 0.92f), 0.8f, 0.3f);
        Part(root, PrimitiveType.Cylinder, new Vector3(0, 0.12f, 0), new Vector3(0.82f, 0.12f, 0.82f), hull);
        var r = Part(root, PrimitiveType.Cylinder, new Vector3(0, 0.25f, 0), new Vector3(0.6f, 0.02f, 0.6f), GlowUnique(new Color(0.1f, 1f, 0.6f), 2.5f));
        Part(root, PrimitiveType.Sphere, new Vector3(0, 0.26f, 0), new Vector3(0.4f, 0.12f, 0.4f), hull);
        ring = r.GetComponent<Renderer>();
        return root;
    }

    public static Transform Rack(Transform parent)
    {
        var root = new GameObject("Rack").transform;
        root.SetParent(parent, false);
        var frame = Lit(new Color(0.07f, 0.075f, 0.09f), 0.65f, 0.6f);
        var face = Lit(new Color(0.14f, 0.15f, 0.18f), 0.4f, 0.5f);
        Box(root, new Vector3(0, 0.9f, 0), new Vector3(0.86f, 1.8f, 0.86f), frame);
        var green = Glow(new Color(0.2f, 1f, 0.4f), 4f);
        var blue = Glow(new Color(0.2f, 0.6f, 1f), 4f);
        var amber = Glow(new Color(1f, 0.6f, 0.1f), 4f);
        for (int i = 0; i < 7; i++)
        {
            float y = 0.25f + i * 0.21f;
            Part(root, PrimitiveType.Cube, new Vector3(0, y, -0.435f), new Vector3(0.7f, 0.16f, 0.02f), face, null, false);
            Part(root, PrimitiveType.Cube, new Vector3(0, y, 0.435f), new Vector3(0.7f, 0.16f, 0.02f), face, null, false);
            for (int k = 0; k < 3; k++)
            {
                var m = ((i + k) % 3 == 0) ? blue : ((i * k) % 4 == 1 ? amber : green);
                Part(root, PrimitiveType.Cube, new Vector3(0.22f + k * 0.06f, y, -0.448f), new Vector3(0.03f, 0.03f, 0.01f), m, null, false);
                Part(root, PrimitiveType.Cube, new Vector3(-0.22f - k * 0.06f, y, 0.448f), new Vector3(0.03f, 0.03f, 0.01f), m, null, false);
            }
        }
        return root;
    }

    public static Transform Orb(Transform parent)
    {
        var root = new GameObject("Orb").transform;
        root.SetParent(parent, false);
        Part(root, PrimitiveType.Cube, Vector3.zero, Vector3.one * 0.26f, Glow(new Color(1f, 0.78f, 0.15f), 3.5f), new Vector3(45, 0, 45), true);
        Part(root, PrimitiveType.Sphere, Vector3.zero, Vector3.one * 0.12f, Glow(Color.white, 4f), null, false);
        return root;
    }

    public static Texture2D GridTexture(Color bg, Color line, int size = 128, int lineW = 3)
    {
        var t = new Texture2D(size, size, TextureFormat.RGBA32, true);
        var px = new Color[size * size];
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                bool l = x < lineW || y < lineW || x >= size - lineW || y >= size - lineW;
                float n = Mathf.PerlinNoise(x * 0.08f, y * 0.08f) * 0.06f;
                px[y * size + x] = l ? line : bg * (0.94f + n);
            }
        t.SetPixels(px);
        t.wrapMode = TextureWrapMode.Repeat;
        t.filterMode = FilterMode.Trilinear;
        t.anisoLevel = 8;
        t.Apply(true);
        return t;
    }

    public static Texture2D StreamTexture()
    {
        int w = 256, h = 64;
        var t = new Texture2D(w, h, TextureFormat.RGBA32, true);
        var px = new Color[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float fx = x / (float)w, fy = y / (float)h;
                float wave = Mathf.Sin(fx * Mathf.PI * 8 + Mathf.Sin(fy * Mathf.PI * 2) * 2) * 0.5f + 0.5f;
                float n = Mathf.PerlinNoise(fx * 12, fy * 6);
                float streak = Mathf.Pow(Mathf.Max(0, Mathf.Sin(fy * Mathf.PI * 6 + n * 3)), 18);
                float bits = (Mathf.Repeat(fx * 32, 1f) < 0.35f && Mathf.Repeat(fy * 8 + Mathf.Floor(fx * 32) * 0.37f, 1f) < 0.12f) ? 1f : 0f;
                Color c = Color.Lerp(new Color(0.0f, 0.08f, 0.22f), new Color(0.0f, 0.35f, 0.6f), wave * 0.5f + n * 0.4f);
                c += new Color(0.3f, 0.9f, 1f) * (streak * 0.8f + bits * 0.5f);
                px[y * w + x] = c;
            }
        t.SetPixels(px);
        t.wrapMode = TextureWrapMode.Repeat;
        t.Apply(true);
        return t;
    }

    public static Texture2D Solid(Color c)
    {
        var t = new Texture2D(1, 1);
        t.SetPixel(0, 0, c);
        t.Apply();
        return t;
    }

    // Soft rounded rectangle texture for UI panels (9-slice via GUIStyle.border).
    public static Texture2D RoundRect(Color fill, Color border, int size = 64, int radius = 18, int bw = 2)
    {
        var t = new Texture2D(size, size, TextureFormat.RGBA32, false);
        var px = new Color[size * size];
        for (int y = 0; y < size; y++)
            for (int x = 0; x < size; x++)
            {
                float cx = Mathf.Clamp(x + 0.5f, radius, size - radius);
                float cy = Mathf.Clamp(y + 0.5f, radius, size - radius);
                float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(cx, cy));
                float a = Mathf.Clamp01(radius - d + 0.5f);
                Color c = d > radius - bw ? border : fill;
                c.a *= a;
                px[y * size + x] = c;
            }
        t.SetPixels(px);
        t.filterMode = FilterMode.Bilinear;
        t.wrapMode = TextureWrapMode.Clamp;
        t.Apply();
        return t;
    }
}
