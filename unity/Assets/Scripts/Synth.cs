using System;
using UnityEngine;

// Offline synthesizer: builds the music loops and sound effects as PCM data at startup (no audio files needed).
public static class Synth
{
    public const int SR = 44100;

    static float Midi(int n) => 440f * Mathf.Pow(2f, (n - 69) / 12f);

    // ------------------------------------------------------------------ music
    public struct Song
    {
        public float bpm;
        public int[][] chords;   // midi notes per bar (root first)
        public int bars;
        public int seed;
        public bool drums;
        public bool lead;
        public float brightness;
    }

    public static Song GameSong => new Song
    {
        bpm = 124, bars = 16, seed = 7, drums = true, lead = true, brightness = 1f,
        chords = new[] { new[] { 57, 60, 64 }, new[] { 53, 57, 60 }, new[] { 48, 52, 55 }, new[] { 55, 59, 62 } }
    };

    public static Song MenuSong => new Song
    {
        bpm = 100, bars = 8, seed = 3, drums = true, lead = false, brightness = 0.6f,
        chords = new[] { new[] { 53, 57, 60, 64 }, new[] { 55, 59, 62, 66 }, new[] { 52, 55, 59, 62 }, new[] { 57, 60, 64, 67 } }
    };

    // returns interleaved stereo
    public static float[] RenderSong(Song s)
    {
        float beat = 60f / s.bpm;
        float bar = beat * 4;
        int total = (int)(bar * s.bars * SR);
        var L = new float[total];
        var R = new float[total];
        var duck = new float[total];
        var rng = new System.Random(s.seed);

        for (int b = 0; b < s.bars; b++)
        {
            int[] ch = s.chords[b % s.chords.Length];
            float t0 = b * bar;
            bool second = b >= s.bars / 2;

            // pad: detuned saws, slow attack
            for (int k = 0; k < ch.Length; k++)
            {
                float f = Midi(ch[k] + 12);
                float pan = (k - (ch.Length - 1) / 2f) * 0.35f;
                Pad(L, R, t0, bar, f, 0.035f, pan, s.brightness);
            }
            // bass: 8th notes, root with octave bounce
            for (int i = 0; i < 8; i++)
            {
                int note = ch[0] - 12 + ((i % 4 == 3) ? 12 : 0);
                Bass(L, R, t0 + i * beat / 2, beat / 2 * 0.9f, Midi(note), 0.22f);
            }
            // arp: 16ths across chord tones
            for (int i = 0; i < 16; i++)
            {
                int idx = (i * 2 + (i / 4)) % ch.Length;
                int oct = (i % 8 < 4) ? 12 : 24;
                float amp = (i % 4 == 0 ? 0.075f : 0.05f) * (second || !s.lead ? 1f : 0.7f);
                Pluck(L, R, t0 + i * beat / 4, beat / 4, Midi(ch[idx] + oct), amp, (i % 2 == 0) ? -0.4f : 0.4f, s.brightness);
            }
            if (s.drums)
            {
                for (int i = 0; i < 4; i++)
                {
                    Kick(L, R, duck, t0 + i * beat, 0.55f);
                    if (i % 2 == 1) Snare(L, R, t0 + i * beat, 0.22f, rng);
                    Hat(L, R, t0 + i * beat + beat / 2, 0.07f, rng);
                    if (b % 2 == 1) Hat(L, R, t0 + i * beat + beat * 0.75f, 0.035f, rng);
                }
            }
            if (s.lead && second)
            {
                // simple motif on chord tones, quarter and eighth notes
                float t = 0;
                while (t < 4f)
                {
                    float len = rng.NextDouble() < 0.5 ? 0.5f : 1f;
                    if (rng.NextDouble() < 0.8)
                    {
                        int tone = ch[rng.Next(ch.Length)] + 24;
                        if (rng.NextDouble() < 0.25) tone += 2;
                        Lead(L, R, t0 + t * beat, len * beat * 0.95f, Midi(tone), 0.09f);
                    }
                    t += len;
                }
            }
        }

        // sidechain-ish ducking on pad/bass, then soft clip, interleave
        var outp = new float[total * 2];
        for (int i = 0; i < total; i++)
        {
            float d = 1f - duck[i] * 0.35f;
            outp[i * 2] = (float)Math.Tanh(L[i] * d * 1.1f);
            outp[i * 2 + 1] = (float)Math.Tanh(R[i] * d * 1.1f);
        }
        return outp;
    }

    static void Add(float[] L, float[] R, int i, float v, float pan)
    {
        if (i < 0 || i >= L.Length) return;
        L[i] += v * (1f - Mathf.Max(0, pan));
        R[i] += v * (1f + Mathf.Min(0, pan));
    }

    static float Saw(double ph) => (float)(2.0 * (ph - Math.Floor(ph + 0.5)));

    static void Pad(float[] L, float[] R, float t0, float dur, float f, float amp, float pan, float bright)
    {
        int s0 = (int)(t0 * SR), n = (int)(dur * SR);
        double p1 = 0, p2 = 0.3, p3 = 0.7;
        float lp = 0, cut = 0.04f + 0.05f * bright;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float env = Mathf.Min(1f, t / 0.25f) * Mathf.Min(1f, (dur - t) / 0.2f);
            p1 += f / SR; p2 += f * 1.006 / SR; p3 += f * 0.994 / SR;
            float v = (Saw(p1) + Saw(p2) + Saw(p3)) / 3f;
            lp += (v - lp) * cut;
            Add(L, R, s0 + i, lp * env * amp * 2.2f, pan);
        }
    }

    static void Bass(float[] L, float[] R, float t0, float dur, float f, float amp)
    {
        int s0 = (int)(t0 * SR), n = (int)(dur * SR);
        double ph = 0; float lp = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float env = Mathf.Exp(-t * 6f) * Mathf.Min(1f, t / 0.004f) * Mathf.Min(1f, (dur - t) / 0.01f);
            ph += f / SR;
            float v = Saw(ph) * 0.6f + Mathf.Sin((float)(ph * 2 * Math.PI)) * 0.6f;
            float cut = 0.03f + 0.25f * Mathf.Exp(-t * 18f);
            lp += (v - lp) * cut;
            Add(L, R, s0 + i, lp * env * amp, 0);
        }
    }

    static void Pluck(float[] L, float[] R, float t0, float dur, float f, float amp, float pan, float bright)
    {
        int s0 = (int)(t0 * SR), n = (int)(dur * 1.6f * SR);
        double ph = 0; float lp = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float env = Mathf.Exp(-t * 14f) * Mathf.Min(1f, t / 0.002f);
            ph += f / SR;
            float sq = (ph - Math.Floor(ph)) < 0.5 ? 1f : -1f;
            float v = sq * 0.5f + Saw(ph * 1.003) * 0.5f;
            lp += (v - lp) * (0.08f + 0.25f * bright * Mathf.Exp(-t * 20f));
            Add(L, R, s0 + i, lp * env * amp, pan);
            // echo
            Add(L, R, s0 + i + (int)(0.375f * SR), lp * env * amp * 0.3f, -pan);
        }
    }

    static void Lead(float[] L, float[] R, float t0, float dur, float f, float amp)
    {
        int s0 = (int)(t0 * SR), n = (int)((dur + 0.15f) * SR);
        double ph = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float env = Mathf.Min(1f, t / 0.02f) * (t < dur ? 1f : Mathf.Exp(-(t - dur) * 25f)) * (0.8f + 0.2f * Mathf.Exp(-t * 4));
            float vib = 1f + 0.005f * Mathf.Sin(t * 2 * Mathf.PI * 5.5f) * Mathf.Min(1, t * 3);
            ph += f * vib / SR;
            float tri = 1f - 4f * Mathf.Abs((float)(ph - Math.Floor(ph)) - 0.5f);
            float v = tri * 0.7f + Mathf.Sin((float)(ph * 4 * Math.PI)) * 0.2f;
            Add(L, R, s0 + i, v * env * amp, 0.1f);
            Add(L, R, s0 + i + (int)(0.25f * SR), v * env * amp * 0.25f, -0.5f);
        }
    }

    static void Kick(float[] L, float[] R, float[] duck, float t0, float amp)
    {
        int s0 = (int)(t0 * SR), n = (int)(0.4f * SR);
        double ph = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float f = 45f + 110f * Mathf.Exp(-t * 30f);
            ph += f / SR;
            float env = Mathf.Exp(-t * 9f);
            float v = Mathf.Sin((float)(ph * 2 * Math.PI)) * env;
            Add(L, R, s0 + i, v * amp, 0);
            int k = s0 + i;
            if (k < duck.Length) duck[k] = Mathf.Max(duck[k], Mathf.Exp(-t * 6f));
        }
    }

    static void Snare(float[] L, float[] R, float t0, float amp, System.Random rng)
    {
        int s0 = (int)(t0 * SR), n = (int)(0.25f * SR);
        float hp = 0, prev = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float noise = (float)(rng.NextDouble() * 2 - 1);
            hp = 0.85f * (hp + noise - prev); prev = noise;
            float v = hp * Mathf.Exp(-t * 16f) + Mathf.Sin(t * 2 * Mathf.PI * 190f) * Mathf.Exp(-t * 30f) * 0.5f;
            Add(L, R, s0 + i, v * amp, 0);
        }
    }

    static void Hat(float[] L, float[] R, float t0, float amp, System.Random rng)
    {
        int s0 = (int)(t0 * SR), n = (int)(0.06f * SR);
        float prev = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float noise = (float)(rng.NextDouble() * 2 - 1);
            float v = (noise - prev); prev = noise;
            Add(L, R, s0 + i, v * Mathf.Exp(-t * 70f) * amp, 0.25f);
        }
    }

    // ------------------------------------------------------------------ sound effects (mono)
    public static float[] Sfx(string name)
    {
        var rng = new System.Random(name.GetHashCode());
        switch (name)
        {
            case "hop": return Tone(0.09f, t => Mathf.Lerp(380, 760, t / 0.09f), 0.35f, 40f, Wave.Tri);
            case "bump": return Tone(0.1f, t => 140, 0.4f, 30f, Wave.Square);
            case "orb": return Join(Tone(0.06f, t => 1318, 0.28f, 10f, Wave.Square), Tone(0.16f, t => 1760, 0.28f, 18f, Wave.Square));
            case "splash": return Noise(0.5f, 0.6f, 7f, rng, 0.05f);
            case "hit": return Mix(Noise(0.35f, 0.5f, 10f, rng, 0.25f), Tone(0.35f, t => 220 * Mathf.Exp(-t * 6), 0.6f, 8f, Wave.Sine));
            case "correct": return Arp(new[] { 72, 76, 79, 84 }, 0.075f, 0.3f, 0.35f);
            case "wrong": return Join(Tone(0.18f, t => 233, 0.3f, 3f, Wave.Saw), Tone(0.35f, t => 175 - t * 40, 0.3f, 4f, Wave.Saw));
            case "gate": return Tone(0.45f, t => 200 + t * 1600, 0.25f, 4f, Wave.Sine);
            case "tick": return Tone(0.04f, t => 1500, 0.3f, 60f, Wave.Square);
            case "move": return Tone(0.05f, t => 900, 0.2f, 40f, Wave.Tri);
            case "select": return Arp(new[] { 79, 86 }, 0.06f, 0.25f, 0.12f);
            case "levelup": return Arp(new[] { 67, 71, 74, 79, 83, 86, 91 }, 0.07f, 0.28f, 0.5f);
            case "gameover": return Arp(new[] { 69, 64, 60, 57, 52 }, 0.18f, 0.3f, 0.8f, Wave.Tri);
            case "life": return Arp(new[] { 84, 88, 91, 96, 91, 96 }, 0.05f, 0.25f, 0.3f);
            case "start": return Arp(new[] { 60, 67, 72, 76, 79 }, 0.06f, 0.3f, 0.45f);
        }
        return new float[100];
    }

    enum Wave { Sine, Square, Tri, Saw }

    static float W(Wave w, double ph)
    {
        double f = ph - Math.Floor(ph);
        switch (w)
        {
            case Wave.Square: return f < 0.5 ? 0.7f : -0.7f;
            case Wave.Tri: return 1f - 4f * Mathf.Abs((float)f - 0.5f);
            case Wave.Saw: return (float)(2 * f - 1) * 0.7f;
            default: return Mathf.Sin((float)(ph * 2 * Math.PI));
        }
    }

    static float[] Tone(float dur, Func<float, float> freq, float amp, float decay, Wave w)
    {
        int n = (int)(dur * SR);
        var d = new float[n];
        double ph = 0;
        float lp = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            ph += freq(t) / SR;
            float env = Mathf.Min(1, t / 0.003f) * Mathf.Exp(-t * decay * 0.3f) * Mathf.Min(1, (dur - t) / 0.01f);
            float v = W(w, ph);
            lp += (v - lp) * 0.35f;
            d[i] = lp * env * amp;
        }
        return d;
    }

    static float[] Noise(float dur, float amp, float decay, System.Random rng, float cutoff)
    {
        int n = (int)(dur * SR);
        var d = new float[n];
        float lp = 0;
        for (int i = 0; i < n; i++)
        {
            float t = i / (float)SR;
            float v = (float)(rng.NextDouble() * 2 - 1);
            lp += (v - lp) * (cutoff + 0.2f * Mathf.Exp(-t * 8));
            d[i] = lp * Mathf.Exp(-t * decay) * amp * 2f;
        }
        return d;
    }

    static float[] Arp(int[] notes, float step, float amp, float tail, Wave w = Wave.Square)
    {
        int n = (int)((notes.Length * step + tail) * SR);
        var d = new float[n];
        for (int k = 0; k < notes.Length; k++)
        {
            var tone = Tone(step + tail * 0.6f, t => Midi(notes[k]), amp, 6f, w);
            int off = (int)(k * step * SR);
            for (int i = 0; i < tone.Length && off + i < n; i++) d[off + i] += tone[i] * 0.8f;
        }
        return d;
    }

    static float[] Join(float[] a, float[] b)
    {
        var d = new float[a.Length + b.Length];
        a.CopyTo(d, 0); b.CopyTo(d, a.Length);
        return d;
    }

    static float[] Mix(float[] a, float[] b)
    {
        var d = new float[Mathf.Max(a.Length, b.Length)];
        for (int i = 0; i < d.Length; i++) d[i] = (i < a.Length ? a[i] : 0) + (i < b.Length ? b[i] : 0);
        return d;
    }
}
