# THRYVONIX — Play · Explore · Conquer

A cinematic portfolio with a black-and-blood-red theme, a linked video introduction, the supplied interactive robot photograph and a separate voice/text Talk Lounge, the supplied THRYVONIX emblem, six interactive math games, and a conversational guide. All website HTML, CSS, JavaScript, illustrations, and icons remain in **`index.html`**. No build or installation is required to open the deployed page. Three.js and GSAP are bundled inline; the introduction and background videos are hosted externally at the user-provided URL. No runtime script CDN, external font, game library, or external 3D asset is needed. The optional **`server.py`** adds a secure, server-side AI connection without putting secret API keys in the browser.


## Brand and repository

- GitHub repository: **[artist251w-collab/THRYVONIX](https://github.com/artist251w-collab/THRYVONIX)**. The repository name was verified through GitHub; this workspace’s origin URL now points to that canonical name.
- The site title, metadata, header/footer wordmark, opening gate, intro mark and guide use **THRYVONIX**. Anuj Kumar Pandey remains the creator/profile identity, not the site’s previous studio branding.
- The red emblem was cropped from the upper-left logo in the supplied `file_0000000041d08211b3b81c61ab6ae880.png` reference and its near-black surround made transparent. It is the supplied raster artwork, not a generated substitute or claimed high-resolution vector. The poster’s dragons, navigation and promotional claims are not functional site features and were not copied as if they were.
- `scripts/embed-cinematic.mjs` embeds the shared logo and favicon, so standalone HTML/static builds do not require external logo downloads. The site’s existing photos, six games, voice lounge, video entry and sound/display fallbacks remain intact.

## Open the site

Recommended (Python 3.10+, standard library only):

```sh
python3 server.py --port 3000
# or: npm run dev
```

The server binds to `0.0.0.0`, serves the portfolio, and exposes relative `/api/assistant` routes. The preview works behind the Arena proxy; the browser never calls localhost to reach another service. No installation or build is required for this command.

You can also open `index.html` directly or use any static host. The entire portfolio, games, and **local** guide work without the optional server. Public chat requires HTTP(S), Firebase connectivity, an enabled database, and appropriate rules. AI mode requires the optional server or equivalent API routes on your host. The optional `npm run build` still produces a Vite static build; copy personal media beside `dist/index.html`, and supply the AI API routes separately when deploying that static build.

## Video entry screen

The user-provided **`https://files.catbox.moe/6w4oi1.mp4`** is now the website introduction, configured in the `data-src` attribute of `#intro-video` in `index.html`. It replaces the previous photo-based intro. After the first playthrough, **WELCOME TO MY WORLD** and **ENTER MY WEBSITE** appear while the introduction repeats behind them instead of freezing. The main homepage still retains its animated car photograph and the supplied robot photograph, with the 3D companion available separately in the Talk Lounge.

**Hosting limitation:** neither supplied clip has been verified from this workspace. Both videos are **linked for direct browser playback**, not downloaded, copied, re-hosted, or transcoded into this repository. Actual Catbox availability, duration, codec compatibility, soundtrack, visual content, and physical Android playback have not been verified. The tests use a local generated VP8 clip, not this external file. Reliable production hosting would require placing a permitted copy on your own host/CDN and changing `data-src`.

- Every load first shows a **full-window Start Experience gate**. The homepage is hidden/inert behind it, and the video is not requested before a visitor acts. Start Experience requests native fullscreen, resumes shared effects/robot voice, and plays the intro with sound in the same user gesture. No synthetic ambient hum is layered over the movie. If playback is blocked, an explicit retry appears; no automatic jump to the homepage occurs.
- **Skip Intro**, Escape, and **Pause/Resume** are available. Background controls are inert while the intro is open. Video completion reveals the entrance; entering or skipping restores focus and access to the portfolio.
- Playback progress/time comes from the actual media element, not a fake eight-second timer. Video is paused when the tab is hidden. Skipping, failure, or entering removes its `src` and aborts playback/download.
- After 12 seconds loading or 15 seconds buffering, a non-blocking notice explains the delay. These timers no longer stop playback or discard the source; native media playback continues when data arrives. **Skip Intro** stays available. An actual missing/unsupported source exposes a welcome screen with **RETRY VIDEO** and **ENTER MY WEBSITE**.
- Reduced-motion visitors see the gate immediately and make no automatic video request. They may explicitly start playback or skip the film. Without JavaScript the intro stays hidden and the portfolio remains readable.
- Every fresh navigation or reload shows the entry again, including visitors with an older viewed-intro storage flag. There is no saved/session skip. A dark boot screen prevents a flash of the portfolio while the inline runtime initializes; it does not automatically expose the homepage on a timer. Entering starts at the top of the homepage; manual replay preserves the current page position. **Watch the Intro Film** remains available on demand.
### Fullscreen and sound across browsers

- The entrance always fills the **browser viewport** (`100vh` with `100dvh` enhancement and safe-area padding). Start Experience also requests native fullscreen on the document, using standard or WebKit-prefixed APIs where available. Fullscreen remains active for the whole site after entry, with an Exit Full Screen control.
- iPhone Safari, embedded previews, browser policies and OS permissions can reject/omit native fullscreen. Those cases stay in full-window layout and explain the fallback; the page never claims it can override OS/browser restrictions. Audible playback and native fullscreen cannot reliably start without a user gesture.
- Visible **Sound Off / Sound On** switches are removed. Start/Skip enables the shared effects and robot voice; arcade sound follows the same state. A **Volume** control remains (including volume zero for accessibility), and speech/microphone Stop controls remain. The decorative background video stays muted to prevent competing soundtracks.
- No microphone or AI-provider request is authorized by starting the entrance. Those remain separate explicit actions. Actual Mac/iOS/Android/Windows hardware and Safari/WebKit/Firefox engines have not been tested here. The 37 entry checks use Chromium, emulated viewports, generated media and mocked fullscreen APIs.

### Moving site background

The second supplied clip, **`https://files.catbox.moe/vwcsr8.mp4`**, is linked via `#site-background-video[data-src]`. It appears only behind the running portfolio, never as the entry video. It uses fixed, full-viewport cover cropping, a dark readability overlay, inline playback and a continuous loop. The entire clip plays as supplied; no subject extraction, new character animation or footage editing is claimed.

- No background request is made until entry/skip. Replaying the intro pauses and releases the background clip; exiting resumes it.
- The background always stays muted at volume zero, independently of the effects/intro sound controls.
- **PAUSE BACKGROUND / PLAY BACKGROUND** controls motion. Hidden tabs pause, visible tabs resume unless manually paused. Reduced-motion visitors make no automatic request and can explicitly opt into background playback.
- Autoplay blocking has gesture recovery; source failure leaves the portfolio usable with **RETRY BACKGROUND**. Buffering never navigates away or ends the experience.
- The background source, like the intro, depends on the external host and browser codec support. Test footage is a generated clip, not either user's MP4.

- The video is external and may send ordinary playback-request metadata (such as IP address) to its host. There is no upload or tracking endpoint added by this project. No captions/transcript were supplied; none have been fabricated.

### Homepage car photograph

The uploaded car image remains in the **Midnight, in motion** banner with a slow camera push and its own Pause Motion control. This is an animated still, not an independently moving 3D vehicle. Tapping it or using Ignition accelerates that camera movement and optionally plays a synthesized engine effect. The source remains 720 × 352 pixels; no 4K upgrade is claimed.

### Editing the experience

`index.html` contains the page, scripts, styles, and embedded photographs; **video playback needs the external video host**. Readable sources are in `scripts/cinematic.js`, `scripts/cinematic.css`, `scripts/robot-experience.js`, `scripts/robot-3d.js`, `scripts/background-video.js`, and `scripts/interaction-audio.js`. After editing those sources or replacing a photograph:

```sh
npm install
npm run build:cinematic
```

The embed script includes `assets/midnight-car.jpg`, `assets/robot-lab.jpg`, `assets/profile.jpg` and `assets/profile-avatar.jpg` automatically. It does not fetch either MP4. To change a video, edit the `data-src` URL on `#intro-video` or `#site-background-video`. The maintainer build uses esbuild but is not required for the Python server or visitors. The optional Vite static build keeps the video link and embeds the images.

## Robot hero and sensory interactions

The supplied **robot photograph** is restored in the main hero, embedded from `assets/robot-lab.jpg`. The new attachment is retained there. It keeps its pointer/camera motion, scan overlay, pause control and Vision/Core/Servo touch sensors. This is an animated photograph, not an independently articulated reconstruction of the pictured robot.

The original procedural 3D companion **TX–01** has moved out of the hero. It is an optional, collapsed **Explore the 3D Companion** preview inside the separate Talk Lounge. Opening that preview lazily creates its WebGL renderer. Head/arm movement, reflective materials, touch sensors, speech-mouth indication and photograph fallback remain available. Animation suspends when the preview/panel closes, the page is hidden, or reduced motion is enabled. This is genuine geometry, not a film-quality photorealistic asset.

### Page edges

The decorative corner/edge 3D shapes, their sensors and their motion control have been removed. The talking 3D robot remains. The linked entrance clip retains its darker treatment and existing movement, skip and pause controls.

### Talk Lounge: a separate slide-out conversation feature

Open **Talk to the AI Companion** below the hero photograph, or the **Open Talk Lounge** feature card at `#voice-companion`. This is a separate right-hand modal slide—not part of the main robot photograph or a seventh math game. Native dialog semantics trap focus; Escape, backdrop and Close dismiss it and restore focus to its opener. The layout is responsive and its slide animation respects reduced motion.

- The default **Local Guide** uses the existing portfolio knowledge. It answers questions about Anuj, skills, projects, games and contact details without sending messages anywhere. It is not a general-purpose AI or a real person.
- Opening the panel checks the same-origin `/api/assistant/status` endpoint, without sending conversation text. **Connect AI** is an explicit opt-in to the configured server-side AI gateway. When configured, questions and bounded conversation history are sent via relative `POST /api/assistant`. General educational/everyday questions are supported by the server prompt; replies remain fallible and are labeled **AI companion**.
- **No live AI provider credentials are installed.** The current preview correctly shows the local guide. To enable general AI answers, follow the server-only configuration steps below using `.env`; never put an AI secret in the webpage or chat. The live provider path has been tested with stubbed responses only.
- Failures, missing configuration and timeouts explicitly switch to local mode, never silently pretend to be AI. Only one reply is active at a time; Stop, panel close, clearing or hiding the page cancels pending requests. Clear Conversation clears page memory, not provider-held records. Inputs/replies are plain text, with a bounded log/history.
- The entry action enables shared sound effects and robot speech synthesis. **Use Microphone** separately requests one question through browser speech recognition, then sends the recognized question to the selected local/AI mode. Microphone permission is requested only after tapping it; recognition is single-shot and time-limited. Close/Stop/master mute/hidden tab stop listening. Volume and Stop controls remain available; the old modal sound toggle is no longer shown.
- Browser recognition may process audio remotely; speech voices may be local or online. This site does not record or store microphone audio. AI-mode text is sent to the configured provider. Typing always remains available if recognition is unsupported or denied. Real-device voice quality and permissions have not been verified; voice tests use mocks.

### Opt-in sounds, engine effects, and robot voice

The Start Experience (or explicit Skip) action enables effects and robot voice once for the current page. Browsers may require another gesture if playback is interrupted or blocked. The old sound-off toggles are hidden; **Volume** opens the shared volume control. Only volume is saved to guarded localStorage. No AudioContext is created until the entry action; microphone permission is never requested automatically.

- Discrete page taps/button clicks generate a short, rate-limited interface tone. Typing, hover, scrolling, and continuous touch movement do not generate sounds.
- The three robot sensors generate distinct scan/core/servo effects. Their text and outline feedback work while muted.
- **Ignition**, or tapping the car image, produces an engine-like effect composed of combustion harmonics and filtered exhaust noise. It is **synthesized**, not a recording of the photographed car. Revs are rate-limited and effects pass through a master gain and compressor.
- Robot Voice uses entry-enabled browser speech synthesis for sensor responses and local/AI conversation replies. It does not itself enable a microphone; the separate Use Microphone control requests it. Available voices/languages vary; some browser voices are online, so the browser service's privacy policy applies. Voice remains separate from the existing guide read-aloud feature, and submitting a new robot question stops the previous robot-owned reply.
- Muting stops sensory oscillators, engine/noise buffers, ambient tones, and robot-owned speech. Arcade tones now share this audio system and follow entry-enabled sound; the retained internal mute API resets game sound too. The guide's separately enabled read-aloud still has its own control.
- Hidden tabs and page exit stop active sensory sounds. The sound console is inert/hidden behind the intro, and settings are keyboard accessible. Effects are optional; unsupported audio or speech never blocks the site.

Implementation sources: `scripts/robot-3d.js`, `scripts/robot-experience.js` and `scripts/interaction-audio.js`, bundled with the existing Three.js/GSAP runtime by `npm run build:cinematic`. No external sound files, voice API keys or new tracking endpoints are added. Optional browser microphone input is described above. The supplied THRYVONIX emblem is embedded inline and retained as `assets/thryvonix-emblem.png`, with a square browser icon at `assets/thryvonix-favicon.png`. The older AP asset is no longer used as site branding; AP initials remain only as the owner portrait fallback.

The current refresh passed **83 video/portfolio browser checks + 46 robot/audio browser checks + 44 focused 3D/conversation checks + 32 site-health checks + 37 entry/display checks**, including real fixture-video playback/end/pause/resume, autoplay-blocked recovery, source failure/retry, non-destructive loading/buffering delays, mute synchronization, media release, image motion, silent sensory startup, optional mocked speech, keyboard sensors, shared arcade audio, replay focus/inert state, reduced motion, no-WebGL fallback, and 320–1920px overflow checks. These are browser/emulated-viewport tests, not physical Android benchmarks or subjective audio-quality listening tests. The supplied profile photograph is now installed; a CV is still optional and has not been fabricated.

## Anuj's conversational guide

Open the floating **Ask Anuj's guide** button, the hero guide link, or the guide feature card. You can ask about Anuj, developing skills, learning projects, education, internships, contact details, CV availability, privacy, and the six math games. It can also calculate simple two-number arithmetic without `eval`. Suggested questions, relevant section links, a clear-conversation action, and keyboard-friendly controls are included.

There are two clearly labeled modes:

- **Local guide · no AI connected** (default): uses written portfolio knowledge and simple intent matching, **not an AI model**. No question is sent to an AI service. Conversation lives only in page memory and is not saved to localStorage or a database. Unsupported questions get an honest scope explanation.
- **AI mode · service configured** / **AI connected · can make mistakes**: the optional server relays the recent conversation to your configured AI service. Replies are rendered as plain text. If the service fails, the guide explicitly falls back to local mode. The server is read-only with respect to the portfolio: it cannot send email, book meetings, change files, or act as Anuj.

### Connect an AI service securely

1. Copy `.env.example` to **`.env`** on the server.
2. Set `AI_CHAT_URL` to the full **HTTPS** URL of an OpenAI-compatible chat-completions API, `AI_API_KEY` to its secret key, and `AI_MODEL` to a model identifier supported by that service. These settings are intentionally blank by default. Environment variables can be used instead of `.env`.
3. Restart `python3 server.py --port 3000`.
4. Open the guide. Refresh the page and open the guide. The header says **AI mode · service configured** when configuration is present, and **AI connected** after a successful reply. A failed request explicitly falls back to the local guide.

Do not paste secret AI keys into chat, `index.html`, or Git. `.env` is ignored and blocked by the server. The existing Firebase web configuration is public client configuration and is unrelated to this secret AI key.

The gateway validates message shape and lengths, accepts same-origin requests, bounds response size and timeouts, rejects upstream redirects, limits concurrent AI requests, and applies an in-memory rate limit (12 per minute per peer IP, at least 1.5 seconds apart). It does not log conversation bodies or secrets and returns generic upstream errors. Static directory listings and private/source paths are blocked. For a public production deployment, add a trusted reverse proxy with TLS, stronger abuse protection or authentication, provider spend caps, and monitoring. The built-in server is intended for this preview or lightweight personal use, not a substitute for production infrastructure. Behind a proxy, peer-based limits may be shared by visitors; enforce visitor limits at the trusted proxy rather than trusting arbitrary forwarded headers.

**Privacy:** AI-mode messages are sent to the configured provider, whose retention/privacy policy applies. Clearing the guide removes the on-page conversation only, not provider records. Never share sensitive information. The guide and public Firebase room are separate features.

### Voice controls

The header's speaker button enables read-aloud using browser speech synthesis. Voices may be local or online, depending on the browser, and its privacy policy applies. The microphone, where supported, uses the browser's speech-recognition service and its permission flow; audio may be processed by that browser service. Dictation fills the input; the visitor still chooses when to send. Both features are opt-in, availability varies by browser, and typing always works. Read-aloud stops when the guide closes.

## The six-game Math Arcade

Choose a card to open the game room. Switch games with the keyboard-accessible tabs; close with Escape or the close button. Sound can be toggled in both the lobby and the game room.

| Game | How to play |
| --- | --- |
| **Speed Sprint** | Solve four-operation arithmetic against a 60-second deadline. Correct answers add to your score and streak; a wrong answer resets only the streak. Your best is saved locally. |
| **Brain Quiz** | Ten questions per round. Choose Easy, Medium, or Hard, covering arithmetic, geometry, algebra, percentages, and reasoning. Every answer includes an explanation; progression requires an answer. |
| **Memory Matrix** | Match six hidden equation/answer pairs in as few moves as possible. Answers are unique within a round. |
| **Sequence Hacker** | Decode five generated number patterns: arithmetic, geometric, square, Fibonacci-style, and increasing differences. Optional hints explain the rule. Wrong attempts and hints reduce points, but don't stop you learning. |
| **Target 24** | Select two number tiles in order, choose +, −, ×, or ÷, and combine them. Use all four numbers exactly once to reach 24. Undo, reset, or view a solution. Every included puzzle has a solution. |
| **Number Detective** | Identify a two-digit number from its range, parity, digit sum, and division remainder. Every generated clue set has exactly one solution. Five guesses; incorrect guesses provide higher/lower feedback. |

Completed rounds and brain points are saved only in the visitor's browser. Storage access is guarded; disabled storage does not break games. Closing a game cancels active timers. There are no remote leaderboards, accounts, or analytics.

## Personal assets

The supplied **`IMG-20261019-WA0003.jpg`** is now the profile photograph. `assets/profile.jpg` retains the full, orientation-corrected photograph (1200 × 1600); `assets/profile-avatar.jpg` is a 384 × 384 head-and-shoulders crop for the profile button. JPEGs are saved without original EXIF metadata. No face generation, face alteration, or fabricated portrait is used.

Both versions are embedded into `index.html` by the maintainer script. The avatar appears beside the name below the robot photograph; clicking it opens the full photo. The same full image is the first Photos-gallery item. No missing `photo.jpg` request is needed. AP initials remain only as an image-error fallback.

- **`cv.pdf`** may be placed next to `index.html` for the optional CV download. A missing CV gets a friendly notice on HTTP(S) hosts, not a fabricated document.
- Intro/background videos remain linked to the supplied external MP4 URLs, not embedded or copied. Their actual host delivery is not verified.

The Photos gallery starts with the portrait and five intentional placeholder frames. Edit the commented `photos` array to replace placeholders or add image URLs. Click a tile to enlarge it; use arrows or arrow keys to browse.

## Enable public chat

The supplied web app configuration for **`anuj-portfolio-4b202`** is now installed in the marked `firebaseConfig` block in `index.html`. Initialization is handled once by the existing lazy-loaded modular Firestore integration; do not paste a second initialization script into the page. Both SDK imports retain the same pinned version for compatibility.

1. In this project's Firebase console, enable **Cloud Firestore** and create its default database if it does not exist yet.
2. Keep the client configuration in the marked block. This is public client configuration, not an Admin SDK credential. Never place a service-account key in the page.
3. Publish appropriate Firestore Security Rules. The following baseline restricts document shape and disallows edits and deletes:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /messages/{messageId} {
      allow get: if false;
      allow list: if request.query.limit != null && request.query.limit <= 30;
      allow create: if
        request.resource.data.keys().hasAll(['name', 'text', 'createdAt']) &&
        request.resource.data.keys().hasOnly(['name', 'text', 'createdAt']) &&
        request.resource.data.name is string &&
        request.resource.data.name.size() > 0 &&
        request.resource.data.name.size() <= 20 &&
        request.resource.data.name.matches('\\S(.*\\S)?') &&
        !(request.resource.data.name.lower() in ['owner', 'admin']) &&
        request.resource.data.text is string &&
        request.resource.data.text.size() > 0 &&
        request.resource.data.text.size() <= 300 &&
        request.resource.data.text.matches('.*\\S.*') &&
        request.resource.data.createdAt == request.time;
      allow update, delete: if false;
    }
  }
}
```

**Important:** this is an intentionally public, unauthenticated room. Client-side cooldowns and nickname checks are not server-side abuse prevention. Before enabling writes on a public deployment, add Firebase App Check, moderation, usage alerts and an appropriate server-enforced abuse-control strategy. Validate all rules in the Firebase Rules Playground/emulator for your project before deploying. With an empty configuration or an unavailable Firebase service, the portfolio and games continue to work and the chat displays “Chat is offline.”

## Accessibility and resilience

- Responsive layouts checked from 320px to 1440px, including the game room at 320px.
- Keyboard-friendly navigation, dialog focus, game tabs, and gallery controls.
- Reduced-motion preference respected; confetti and sound are optional effects.
- Portfolio content remains readable without JavaScript or IntersectionObserver.
- Missing media and unavailable Firebase don't block the site.
- Chat preserves a new draft while a previous message saves, disconnects off-screen, and reconnects on return.
- No contact number is displayed.

## Verification

The refreshed design and guide are checked in browser tests, including local answers, explicit mode labels, conversation clearing, privacy-sensitive fallbacks, section navigation, mocked AI responses, and server validation. No live AI provider has been configured or queried in this workspace.

Browser checks cover all six games, complete quiz/sequence/memory rounds, Target 24 solution validity and real tile combinations, detective clues, timer expiry, local score persistence, sound controls, mobile overflow, gallery controls, missing CV behavior, blocked-storage fallbacks, and mocked Firebase chat safety. The supplied Firebase configuration is installed, but live backend connectivity has not been verified. Chat still requires an enabled Firestore database and deployed security rules in the Firebase console. The optional production build also passes.

## Server regression tests

```sh
python3 -m unittest discover -s tests -v
```

These tests use a local test server and a stubbed upstream response. They never contact a live AI service or use a real API credential.

## Cinematic browser regression tests

Start the Python server, then in another terminal:

```sh
npm install
npx playwright install chromium
npm run test:cinematic
```

The 83-check suite in `tests/test_cinematic.mjs` tests actual browser video playback with a tiny local VP8 clip generated by `tests/media_fixture.mjs`. It intercepts both external video URLs; **it does not verify or contact Catbox**. Checks cover continuous entry motion, background looping/muting/pause/resume/visibility/replay/reduced-motion behavior, background autoplay-blocked recovery and host retry, play/pause/end, media sound synchronization, autoplay blocking, network error, retry, non-destructive loading/buffering delays, reduced-motion explicit playback, source release, replay/fresh-entry/focus behavior, all six game launchers, the local guide, and layout overflow. No live AI service is used. Screenshots stay in ignored `.arena/` and test imagery is never part of the website. `PORTFOLIO_TEST_URL` and `CHROMIUM_EXECUTABLE_PATH` override the local URL/browser.

## Robot/audio browser regression tests

With the server running and Playwright Chromium installed:

```sh
npm run test:robot
npm run test:robot3d
```

The 46-check suite verifies the uploaded robot, removal of the ring, real camera-transform updates, pause, touch/keyboard sensor feedback, explicit sound enablement, UI synchronization, engine synthesis, master mute, the shared arcade context, persisted volume without persisted enablement, replay behavior, and mobile/reduced-motion layouts. It instruments Web Audio nodes and stubs browser speech synthesis; no live voice service is contacted. Screenshots stay in ignored `.arena/`.

The 44-check `tests/test_robot_3d.mjs` suite verifies hero-photo restoration, a separate accessible slide, lazy WebGL companion preview/fallback, absence of corner shapes and controls, typed local answers, entry-enabled voice, speech-driven mouth state, microphone start/one-shot/error/mute handling, safe text rendering, reduced motion, and responsive widths. Configured-AI responses, provider failures and request cancellation are tested with intercepted same-origin requests. Browser speech recognition/synthesis are mocked; no real microphone, AI provider or external speech service is used.

## Site-health audit

```sh
npm run test:health
```

The 32-check audit covers entry for new visitors/reloads, top-of-page landing after refresh, portrait/full-photo decoding and focus, duplicate IDs, internal anchors, no phone links, mobile navigation/slide sizing, responsive widths, blocked storage, and readable no-JavaScript fallback. Existing suites also cover all six game launchers, guide and audio interactions. These checks do not establish live Catbox/Firebase/AI availability or physical-device microphone behavior.

## Entry/display regression checks

```sh
npm run test:entry
```

The 37-check suite covers an always-first viewport gate, hidden homepage, no media/audio before a gesture, standard/prefixed/unsupported/rejected fullscreen handling, audible entry playback, shared effects/voice, removed visible sound-off controls, volume access, fullscreen persistence across entry, refresh, portrait/landscape sizes and video-host failure without automatic homepage navigation. Native fullscreen and media-host responses are mocked; real hardware/OS permission behavior is not guaranteed.
