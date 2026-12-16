using System.Collections.Generic;
using System.Threading;
using UnityEngine;

// Music and sound effects with independent on/off switches (saved between sessions).
public class Sound : MonoBehaviour
{
    public static Sound I;
    AudioSource music, sfx;
    readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>();
    AudioClip gameSong, menuSong;
    float[] gameData, menuData;
    volatile bool ready;
    string wantTrack = "menu";
    string playingTrack = "";

    public bool MusicOn { get; private set; }
    public bool SfxOn { get; private set; }
    public bool MusicReady => gameSong != null && menuSong != null;
    public bool MusicPlaying => music != null && music.isPlaying && music.volume > 0.01f;
    public int SfxPlayed { get; private set; }

    static readonly string[] SfxNames = { "hop", "bump", "orb", "splash", "hit", "correct", "wrong", "gate", "tick", "move", "select", "levelup", "gameover", "life", "start" };

    void Awake()
    {
        I = this;
        MusicOn = PlayerPrefs.GetInt("musicOn", 1) == 1;
        SfxOn = PlayerPrefs.GetInt("sfxOn", 1) == 1;
        music = gameObject.AddComponent<AudioSource>();
        music.loop = true;
        music.volume = 0.5f;
        music.playOnAwake = false;
        sfx = gameObject.AddComponent<AudioSource>();
        sfx.volume = 0.85f;
        sfx.playOnAwake = false;
        foreach (var n in SfxNames)
        {
            var d = Synth.Sfx(n);
            var c = AudioClip.Create(n, d.Length, 1, Synth.SR, false);
            c.SetData(d, 0);
            clips[n] = c;
        }
        // Render the longer music loops off the main thread (browsers have no threads: render inline).
        System.Action render = () =>
        {
            menuData = Synth.RenderSong(Synth.MenuSong);
            gameData = Synth.RenderSong(Synth.GameSong);
            ready = true;
        };
        if (Application.platform == RuntimePlatform.WebGLPlayer) render();
        else
        {
            var th = new Thread(() => render());
            th.IsBackground = true;
            th.Start();
        }
    }

    void Update()
    {
        if (ready && gameSong == null)
        {
            menuSong = AudioClip.Create("menu", menuData.Length / 2, 2, Synth.SR, false);
            menuSong.SetData(menuData, 0);
            gameSong = AudioClip.Create("game", gameData.Length / 2, 2, Synth.SR, false);
            gameSong.SetData(gameData, 0);
            menuData = gameData = null;
        }
        if (MusicReady && playingTrack != wantTrack)
        {
            music.clip = wantTrack == "game" ? gameSong : menuSong;
            music.Play();
            playingTrack = wantTrack;
        }
        float target = MusicOn ? 0.5f : 0f;
        music.volume = Mathf.MoveTowards(music.volume, target, Time.unscaledDeltaTime * 2f);
    }

    public void Track(string name) { wantTrack = name; }

    public void Play(string name, float vol = 1f, float pitch = 1f)
    {
        if (!clips.TryGetValue(name, out var c)) return;
        SfxPlayed++;
        if (!SfxOn) return;
        sfx.pitch = pitch;
        sfx.PlayOneShot(c, vol);
    }

    public void SetMusic(bool on) { MusicOn = on; PlayerPrefs.SetInt("musicOn", on ? 1 : 0); PlayerPrefs.Save(); }
    public void SetSfx(bool on) { SfxOn = on; PlayerPrefs.SetInt("sfxOn", on ? 1 : 0); PlayerPrefs.Save(); }
    public void ToggleMusic() => SetMusic(!MusicOn);
    public void ToggleSfx() { SetSfx(!SfxOn); if (SfxOn) Play("select"); }
}
