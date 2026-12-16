using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

public static class CraftBuild
{
    const string ScenePath = "Assets/Scenes/Main.unity";

    [MenuItem("Craft/Build Linux")]
    public static void Build()
    {
        try
        {
            Prepare();
            // Always produce a fresh executable (incremental builds otherwise leave the old file untouched).
            if (File.Exists("Build/Game.x86_64")) File.Delete("Build/Game.x86_64");
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = "Build/Game.x86_64",
                target = BuildTarget.StandaloneLinux64,
                options = BuildOptions.None
            });
            if (report.summary.result != BuildResult.Succeeded)
            {
                Debug.LogError("CraftBuild: build failed: " + report.summary.result);
                EditorApplication.Exit(1);
                return;
            }
            if (File.Exists("Build/Game.x86_64")) File.SetLastWriteTimeUtc("Build/Game.x86_64", System.DateTime.UtcNow);
            Debug.Log("CraftBuild: build succeeded " + report.summary.totalSize + " bytes");
            try { File.WriteAllText("Logs/last-build.txt", System.DateTime.Now.ToString("HH:mm:ss") + " succeeded\n" + System.Environment.CommandLine + "\n"); } catch { }
            // Quit right away with a success code so nothing after the build can change the result.
            if (Application.isBatchMode) EditorApplication.Exit(0);
        }
        catch (System.Exception e)
        {
            Debug.LogError("CraftBuild: exception " + e);
            EditorApplication.Exit(1);
        }
    }

    // Browser version (WebGL). Not part of the default build; run with -executeMethod CraftBuild.BuildWeb
    [MenuItem("Craft/Build Web")]
    public static void BuildWeb()
    {
        try
        {
            Prepare();
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            PlayerSettings.WebGL.decompressionFallback = false;
            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = "Build/Web",
                target = BuildTarget.WebGL,
                options = BuildOptions.None
            });
            if (report.summary.result != BuildResult.Succeeded) { EditorApplication.Exit(1); return; }
        }
        catch (System.Exception e)
        {
            Debug.LogError("CraftBuild: exception " + e);
            EditorApplication.Exit(1);
        }
    }

    static void Prepare()
    {
        Directory.CreateDirectory("Assets/Scenes");
        Directory.CreateDirectory("Assets/Settings");
        Directory.CreateDirectory("Assets/Resources/Mats");

        // --- Player settings
        PlayerSettings.companyName = "Open Tech Arcade";
        PlayerSettings.productName = "Cluster Crossing";
        PlayerSettings.runInBackground = true;
        PlayerSettings.visibleInBackground = true;
        PlayerSettings.resizableWindow = true;
        PlayerSettings.fullScreenMode = FullScreenMode.Windowed;
        PlayerSettings.defaultScreenWidth = 1280;
        PlayerSettings.defaultScreenHeight = 720;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        PlayerSettings.usePlayerLog = true;
        PlayerSettings.SplashScreen.show = false;

        // --- Built-in renderer with HDR, MSAA and soft shadows (glow is done by the PostFX image effect)
        GraphicsSettings.defaultRenderPipeline = null;
        int levels = QualitySettings.names.Length;
        int cur = QualitySettings.GetQualityLevel();
        for (int i = 0; i < levels; i++)
        {
            QualitySettings.SetQualityLevel(i, false);
            QualitySettings.renderPipeline = null;
            QualitySettings.antiAliasing = 4;
            QualitySettings.shadows = ShadowQuality.All;
            QualitySettings.shadowResolution = ShadowResolution.High;
            QualitySettings.shadowDistance = 45f;
            QualitySettings.shadowCascades = 1;
            QualitySettings.pixelLightCount = 8;
            QualitySettings.anisotropicFiltering = AnisotropicFiltering.Enable;
        }
        QualitySettings.SetQualityLevel(cur, false);
        if (AssetDatabase.IsValidFolder("Assets/Settings")) AssetDatabase.DeleteAsset("Assets/Settings");

        // --- Base materials, loaded at runtime from Resources
        var std = Shader.Find("Standard");
        MakeMat("Lit", std, false);
        MakeMat("LitEmissive", std, true);
        AssetDatabase.DeleteAsset("Assets/Resources/Mats/Unlit.mat");
        var post = Shader.Find("Hidden/CraftPost");
        if (post == null) throw new System.Exception("post shader missing");
        var postPath = "Assets/Resources/Mats/Post.mat";
        var pm = AssetDatabase.LoadAssetAtPath<Material>(postPath);
        if (pm == null) AssetDatabase.CreateAsset(new Material(post), postPath);
        else { pm.shader = post; EditorUtility.SetDirty(pm); }
        AssetDatabase.SaveAssets();

        // --- Scene: a single boot object builds everything at runtime
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        RenderSettings.fog = true; // keeps linear-fog shader variants in the build
        RenderSettings.fogMode = FogMode.Linear;
        var boot = new GameObject("Boot");
        boot.AddComponent<Boot>();
        EditorSceneManager.SaveScene(scene, ScenePath);
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
    }

    static void MakeMat(string name, Shader sh, bool emissive)
    {
        var path = "Assets/Resources/Mats/" + name + ".mat";
        var m = AssetDatabase.LoadAssetAtPath<Material>(path);
        bool create = m == null;
        if (create) m = new Material(sh);
        else m.shader = sh;
        m.SetFloat("_Glossiness", 0.55f);
        m.SetFloat("_Metallic", 0.1f);
        if (emissive)
        {
            m.EnableKeyword("_EMISSION");
            m.SetColor("_EmissionColor", Color.white);
            m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
        }
        if (create) AssetDatabase.CreateAsset(m, path);
        else EditorUtility.SetDirty(m);
    }

    static void SetInt(SerializedObject so, string n, int v) { var p = so.FindProperty(n); if (p != null) p.intValue = v; else Debug.LogWarning("CraftBuild: no property " + n); }
    static void SetBool(SerializedObject so, string n, bool v) { var p = so.FindProperty(n); if (p != null) p.boolValue = v; else Debug.LogWarning("CraftBuild: no property " + n); }
    static void SetFloat(SerializedObject so, string n, float v) { var p = so.FindProperty(n); if (p != null) p.floatValue = v; else Debug.LogWarning("CraftBuild: no property " + n); }
}
