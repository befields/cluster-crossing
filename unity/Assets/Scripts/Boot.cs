using System.Collections;
using System.IO;
using UnityEngine;
using UnityEngine.Rendering;

// Scene entry point: builds camera, lights, post-processing, audio and the game; handles --screenshot and --self-test.
public class Boot : MonoBehaviour
{
    string screenshotPath, selfTestPath;
    bool playNow;

    void Awake()
    {
        Application.runInBackground = true;
        Application.targetFrameRate = 60;
        QualitySettings.vSyncCount = 1;
        var args = System.Environment.GetCommandLineArgs();
        foreach (var a in args) if (a == "--play") playNow = true;
        for (int i = 0; i < args.Length - 1; i++)
        {
            if (args[i] == "--screenshot") screenshotPath = args[i + 1];
            if (args[i] == "--self-test") selfTestPath = args[i + 1];
            if (args[i] == "--play") playNow = true;
        }
        if (screenshotPath != null || selfTestPath != null)
            Screen.SetResolution(1280, 720, FullScreenMode.Windowed);

        Art.Init();

        // camera
        var camGo = new GameObject("Main Camera");
        camGo.tag = "MainCamera";
        var cam = camGo.AddComponent<Camera>();
        cam.fieldOfView = 46f;
        cam.nearClipPlane = 0.3f;
        cam.farClipPlane = 120f;
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = new Color(0.015f, 0.02f, 0.045f);
        cam.allowHDR = true;
        cam.allowMSAA = true;
        camGo.AddComponent<AudioListener>();

        // lights
        var sun = new GameObject("Sun").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.color = new Color(1f, 0.93f, 0.85f);
        sun.intensity = 1.25f;
        sun.shadows = LightShadows.Soft;
        sun.shadowStrength = 0.75f;
        sun.transform.rotation = Quaternion.Euler(52f, -35f, 0f);
        var rim = new GameObject("Rim").AddComponent<Light>();
        rim.type = LightType.Directional;
        rim.color = new Color(0.35f, 0.5f, 1f);
        rim.intensity = 0.45f;
        rim.shadows = LightShadows.None;
        rim.transform.rotation = Quaternion.Euler(30f, 150f, 0f);
        RenderSettings.ambientMode = AmbientMode.Trilight;
        RenderSettings.ambientSkyColor = new Color(0.22f, 0.26f, 0.38f);
        RenderSettings.ambientEquatorColor = new Color(0.16f, 0.12f, 0.2f);
        RenderSettings.ambientGroundColor = new Color(0.05f, 0.05f, 0.07f);
        RenderSettings.fog = true;
        RenderSettings.fogMode = FogMode.Linear;
        RenderSettings.fogColor = cam.backgroundColor;
        RenderSettings.fogStartDistance = 22f;
        RenderSettings.fogEndDistance = 48f;

        // post-processing: bloom, tone mapping, colour and vignette
        var fx = camGo.AddComponent<PostFX>();
        fx.material = Resources.Load<Material>("Mats/Post");

        // systems
        var sys = new GameObject("Systems");
        sys.AddComponent<Sound>();
        var game = sys.AddComponent<Game>();
        game.cam = cam;
        game.Build();
        if (playNow) game.StartGame();
        game.SnapCamera();

        if (selfTestPath != null) sys.AddComponent<SelfTest>().outPath = selfTestPath;
        if (screenshotPath != null) StartCoroutine(Screenshot());
    }

    IEnumerator Screenshot()
    {
        for (int i = 0; i < 120; i++) yield return null;
        yield return new WaitForEndOfFrame();
        var tex = ScreenCapture.CaptureScreenshotAsTexture();
        var png = tex.EncodeToPNG();
        var dir = Path.GetDirectoryName(Path.GetFullPath(screenshotPath));
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        File.WriteAllBytes(screenshotPath, png);
        Debug.Log("Screenshot saved to " + screenshotPath);
        Application.Quit();
    }
}
