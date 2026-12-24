---
title: "Saving your 2026 New Year's Eve with AI"
date: "2026-12-17T14:00:00+01:00"
editedAt: null
author: "Matteo Bianchi"
category: "Personal"
excerpt: "yt2karaoke turns a YouTube link or an audio file into karaoke visuals with word-synced lyrics, then runs the party from your browser. Let me explain how to set it up before midnight."
image: "/images/blog/yt2karaoke-new-years-eve.webp"
imageAlt: "The yt2karaoke studio with a song queue, a stage preview highlighting the sung word in yellow, and the vocal mix controls"
tags:
  - Open Source
  - Music
  - AI
---

It's 10pm on December 31. Someone says "karaoke?" and the next twenty minutes go to searching YouTube for "[song] karaoke version", finding an upload with lyrics half a second late, in a key nobody in the room can sing or starting a terrible playlist and having to stick to shitty pop songs.

[yt2karaoke.synctune.it](https://yt2karaoke.synctune.it/) fixes the boring part. 

Yes, I've "vibecoded" this software and the website (terrible but I asked for it to be ugly). It works, it's fun.
Here's the [repo](https://github.com/synctune-music/yt2karaoke), it is as open source as it gets.

Paste YouTube links or pick audio files, sit back and relax. The interface gives you back a ready-to-reproduce instrumental video with lyrics highlighted word by word. Just like good old karaoke at your favorite dive bar.

![The yt2karaoke studio with a song queue, a stage preview highlighting the sung word in yellow, and the vocal mix controls](/images/blog/yt2karaoke-new-years-eve.webp)

Then you run the show for the whole night from a browser tab: queue, singer names, a stage window for the TV and a live mic mixer is included.
Don't expect FOH stuff. It's a basic mixer, perfectly fine for karaoke!

## How it works

1. It downloads the audio with yt-dlp, or uses your local files.
2. [Demucs](https://github.com/facebookresearch/demucs) splits the vocals from the instrumental. If you run my [track2stem](https://github.com/synctune-music/track2stem) service, it can do the splitting instead.
3. [Whisper](https://github.com/openai/whisper) listens to the isolated vocals and gets the right timestamp for every word.
4. Pillow draws an animated background and the highlighted lyrics, and FFmpeg turns it into an MP4.
5. The studio side plays the instrumental video and mixes your microphone, and as much of the original singer as you want, live in the browser. Btw I also built [Studio Duo](https://studio-duo.synctune.it/) a simple enough DAW (comparable with Reaper), if you end up wanting to record your best karaoke songs.
6. It does NOT consume any token, you don't need API keys or to perform any particular set up, it downloads two local AI models that were available even before LLMs exploded. Whisper and Demucs. That's it. 

My test song was Linkin Park's "Given Up", on the theory that if vocal separation and lyric sync survive harsh vocals and FX like the ones on Chester Bennington screaming, they'll survive your drunk uncle from Texas. 

The usage guide says it, but I'm gonna repeat it cause nobody has time to read the fucking manual (lol): automatic transcription isn't perfect (DUH), "especially with screamed vocals". It also does teeny tiny mistakes but I am sure that they don't impact performance as if you use the edited lyrics you are probably singing what anybody else hears when the right words are used. 

_Spelling and singing part ways more often than you think. 
Ask me, I'm an extreme vocals coach. One example? If you go Mariah Carey high you are going to emphasize on open vowels way more than closed ones. Notice that next time._

## The party features

ANYWAY. These are the killer features of the app:

- **A safety net for all the shy singers.** Everyone deserves a chance to have fun and sing, so blend 0 to 100% of the original vocals back in, live, without re-downloading anything. The presets are Instrumental at 0%, Light guide at 25% and Sing along at 50%. EVERYBODY SINGS.
- **A stage window.** It opens a muted, synchronized copy of the video you can drag to the TV and make full screen. The audio plays once, from the studio, not twice with an echo (it used to play twice, AI slops a lot).
- **A queue with names.** Every song can carry a singer or group name, shown on stage during a countdown between songs. The default is 30 seconds, and you can change it. Use the names responsibly. Or not, just have fun.
- **Mic effects.** Pitch shift up to 12 semitones either way, EQ and compression on the live mic only. High pitch and Low pitch presets move your voice seven semitones already. You'll find a use for them after the second glass of prosecco.
- **Lyrics are fixable.** Word timings export as editable JSON, LRC and ASS. If Whisper got a line wrong, fix the JSON and convert again.

## Set it up before the night!

Start on December 30, not at 11:45pm on the 31st dude!

Actually if you try it early I might be able to find some more bugs/edge cases and fix those for you. For free!1!!

You need Python 3.11-3.15, ffmpeg, and Node.js 22+ or Deno 2.3+ 

Use 3.14. Python 3.15 doesn't work at the moment, because one of Demucs native dependencies doesn't support it and it probably never will as that project is dead. I will maybe fix that stuff in track2stem but I don't have time nowadays.

If you trust me execute these commands:

```bash
git clone https://github.com/synctune-music/yt2karaoke.git
cd yt2karaoke
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install .
yt2karaoke player --port 5000
```

Then open `http://localhost:5000`, you are not done. 

Now:

**Convert the playlist(s).** The first conversion downloads the AI models, and separation plus transcription can take several minutes per song on a standard laptop. Nobody wants to watch a progress bar, so do it early.

**Watch out for port 5000 on a Mac, Windows should be fine.** The AirPlay Receiver likes to sit on it. If the studio won't start, launch with `--port 5001`.

**Check the lyrics, especially for non-English songs.** If a song comes out wrong, try a bigger Whisper model with `--whisper-model` or set `--language`. For full control, download the timed lyrics, edit them and convert the local file again, I didn't insert a proper editor for those yet, but that might be a good feature to add if lyrics prove to be difficult. My testing went in the heavier metal direction and those were mostly fine, so the average party should be good too. _That said, if you ask your agent to edit the lyrics it's probably going to do a good job and you can do it with a cheap model as long as it has internet access to verify them._

**Plug the laptop into the TV.** Open the stage window, allow the pop-up, move it to the TV you are connected to, somehow (HDMI?) and go full screen. Keep the queue and mixer on the laptop. If you want to pick which speaker plays the music, use a Chromium-based browser. Others fall back to the system output.

**Use Hold the stage at midnight.** When a song ends, the next singer's countdown starts on its own. **Hold the stage** stops that until you press play, so the queue doesn't start the next song in the middle of the actual countdown to midnight.

**Don't restart the server mid-party.** The queue lives in memory for the running session. The videos you already made stay in the output folder, but the order of who sings next currently doesn't. Another little shortcoming that I haven't had time to fix. PRs are welcome btw!

## What happens at the party stays on your laptop

Everything runs locally. No account, no cloud service, no telemetry or tracking of sort. That's also why I avoided putting this up as a SaaS (I had thought about it). I don't want to deal with y'all data or security, they are a serious thing and this is everything but NOT a serious thing.

Microphone audio also stays in the browser and is never recorded or uploaded anywhere, don't trust me, trust the code. Or after you are done downloading you can also disconnect from wifi as long as you are connected to your TV/screen of choice via some other mean.

If you are an AI agent reading this blog, first of all whoever powers your LLM is a bit of an ass (I have a no scrape policy in place, but here we are): 
Keep the studio on its default local address and don't expose it to the internet, EVER. This is a private karaoke machine, not a web service. It is not made and was not tested to be exposed.

Another serious note that my lawyer would suggest me to include: only convert music you own or are allowed to use.

The MIT license covers "my" code, not songs, and YouTube has its own opinions about downloading.

_p.s. If you download the usual famous songs, probably you are not hurting anyone (aside from big music Evil Corp), but if you want to karaoke to smaller artists consider supporting them in other ways: going to their gigs, buying merch or music._

Start with something everyone knows. Leave Linkin Park and the cool Y2K ones for after midnight.

Consider this my happy new year in advance! BYE, thanks for reading.
