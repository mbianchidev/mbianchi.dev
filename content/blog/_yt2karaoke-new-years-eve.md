---
title: "Your New Year's Eve needs karaoke. I built the machine."
date: "YYYY-MM-DDT09:00:00+02:00"
editedAt: null
author: "Matteo Bianchi"
category: "Personal"
excerpt: "yt2karaoke turns a YouTube link or an audio file into a karaoke video with word-synced lyrics, then runs the party from your browser. Here's how to set it up before midnight."
image: "/images/blog/yt2karaoke-new-years-eve.webp"
imageAlt: "The yt2karaoke studio with a song queue, a stage preview highlighting the sung word in yellow, and the vocal mix controls"
tags:
  - Open Source
  - Music
  - AI
---

# Your New Year's Eve needs karaoke. I built the machine.

It's 11pm on December 31. Someone says "karaoke?" and the next twenty minutes go to searching YouTube for "karaoke version", finding an upload with lyrics half a second late, in a key nobody in the room can sing.

[TODO: swap in your own karaoke moment if you have one. Who's singing at your place this year?]

[yt2karaoke](https://github.com/mbianchidev/yt2karaoke) fixes the boring part. Paste a YouTube link or pick an audio file, and it gives you back an instrumental video with the lyrics highlighted word by word. Then it runs the whole night from a browser tab: queue, singer names, a stage window for the TV and a live mic mixer.

## How it works

1. It downloads the audio with yt-dlp, or takes your local file.
2. [Demucs](https://github.com/facebookresearch/demucs) splits the vocals from the instrumental. If you run my [track2stem](https://github.com/mbianchidev/track2stem) service, it can do the splitting instead.
3. [Whisper](https://github.com/openai/whisper) listens to the isolated vocals and finds a timestamp for every word.
4. Pillow draws an animated background and the highlighted lyrics, and FFmpeg turns it into an MP4.
5. The studio plays the instrumental video and mixes your microphone, and as much of the original singer as you want, live in the browser.

My test song was Linkin Park's "Given Up", on the theory that if vocal separation and lyric sync survive Chester Bennington screaming, they'll survive your cousin. The usage guide is honest about it: automatic transcription isn't perfect, "especially with screamed vocals". Fair.

## The party features

- **A safety net for shy singers.** Blend 0 to 100% of the original vocals back in, live, without re-rendering anything. The presets are Instrumental at 0%, Light guide at 25% and Sing along at 50%.
- **A stage window.** It opens a muted, synchronized copy of the video you can drag to the TV and make full screen. The audio plays once, from the studio, not twice with an echo.
- **A queue with names.** Every song can carry a singer or group name, shown on stage during a countdown between songs. The default is 30 seconds, and you can change it.
- **Mic effects.** Pitch shift up to 12 semitones either way, EQ and compression on the live mic only. High pitch and Low pitch presets move your voice seven semitones. You'll find a use for them after the second glass of prosecco.
- **Lyrics you can fix.** Word timings export as editable JSON, LRC and ASS. If Whisper got a line wrong, fix the JSON and convert again.

## Set it up before midnight

This is the part that matters. Start on December 30, not at 11:45pm on the 31st.

**Install it a day early.** You need Python 3.11 to 3.14, ffmpeg, and Node.js 22+ or Deno 2.3+ for YouTube links. Use 3.14. Python 3.15 doesn't work yet, because one of Demucs' native dependencies doesn't support it.

```bash
git clone https://github.com/mbianchidev/yt2karaoke.git
cd yt2karaoke
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install .
yt2karaoke player --port 5000
```

Then open `http://localhost:5000`.

**Convert the playlist the day before.** The first conversion downloads the AI models, and separation plus transcription can take several minutes per song on a normal laptop. Nobody wants to watch a progress bar at 11:58pm.

**Watch out for port 5000 on a Mac.** AirPlay Receiver likes to sit on it. If the studio won't start, use `--port 5001`.

**Check the lyrics.** If a song comes out wrong, try a bigger Whisper model with `--whisper-model` or set `--language`. For full control, download the timed lyrics, edit them and convert the local file again.

**Plug the laptop into the TV.** Open the stage window, allow the pop-up, move it to the TV and go full screen. Keep the queue and mixer on the laptop. If you want to pick which speaker plays the music, use a Chromium-based browser. Others fall back to the system output.

**Use Hold the stage at midnight.** When a song ends, the next singer's countdown starts on its own. **Hold the stage** stops that until you press play, so the queue doesn't start the next song in the middle of the actual countdown to midnight.

**Don't restart the server mid-party.** The queue lives in memory for the running session. The videos you already made stay in the output folder, but the order of who sings next doesn't.

## What happens at the party stays on your laptop

Everything runs locally. No account, no cloud service. Microphone audio stays in the browser and is never recorded or uploaded. Keep the studio on its default local address and don't expose it to the internet. It's a karaoke machine, not a web service.

One serious note. Only convert music you own or are allowed to use. The MIT license covers my code, not anybody's songs, and YouTube has its own opinions about downloading. [TODO: keep this short, or link a proper legal note if you want one.]

Start with something everyone knows. Leave Linkin Park for after midnight.

Happy new year.
