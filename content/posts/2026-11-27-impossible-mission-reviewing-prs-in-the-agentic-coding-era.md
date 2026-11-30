+++
title = "Impossible Mission: Reviewing PRs in the Agentic Coding Era"
date = 2026-11-27
path = "2026/11/27/impossible-mission-reviewing-prs-in-the-agentic-coding-era"
description = "Nobody reads every line of every pull request anymore, so I've been interviewing agents and making narrated explainers, which led me to the Mission: Impossible III voice-capture poem and to cloning my own voice with Kokoro and KokoClone."

[taxonomies]
categories = ["Software", "AI", "Home Lab", "Film & TV"]

[extra]
image = "content/images/impossible-mission-reviewing-prs.jpg"
image_alt = "Owen Davian, in a white dress shirt and black bow tie, looks down at the small card he is holding up to read, in a still from Mission Impossible III."
+++
I think the era of having a human read every line of every pull request is over.

A single agentic PR can touch hundreds of files and run to thousands of lines, and there are more of them every week. Nobody can read all of that, and if we pretend they can, the approval turns into a rubber stamp. The question I keep coming back to is how an organization keeps moving at this pace and still has a coherent mental model of what it's shipping.

The obvious answer is smaller PRs, or just going slower. Where a team can do that, it should. Most can't, because organizations expect velocity to go up with AI adoption, and telling teams to ship less per PR and take more time is mostly sticking your head in the sand. The volume goes up whether or not any single PR shrinks.

## Decoherence

Kristen Maevyn's essay [The Decoherence Trap](https://maevyn.codes/decoherence) gave me a name for what I was worried about. She defines decoherence as "the accumulation of locally valid but mutually incompatible or redundant models within a system," and she calls the end state, where change grinds to a halt no matter how much effort goes in, Decoherence Collapse. Every change looks fine in its own diff. The trouble is in how the changes add up.

Her essay cites a Harvard working paper that found companies adopting coding agents wrote about 30% more code, and their pull requests took 49% longer to review. She's more skeptical about AI than I am, so I'm borrowing her diagnosis and not her prescription.

Agents make decoherence worse. They're very good at producing locally valid code, but they don't keep the people around them in sync about how the system fits together. The old way of staying in sync was reading the code, and that doesn't scale to the volume agents produce.

It's the same shift I wrote about in [Rethinking Build vs. Rent](/2026/08/28/rethinking-build-vs-rent-in-the-era-of-coding-agents/): we spend less time reasoning about each line and more time reasoning about the system those lines create. [Donella Meadows' _Thinking in Systems_](https://www.penguinrandomhouse.com/books/801035/thinking-in-systems-by-donella-meadows/) is still the book I recommend most for that. Stocks, flows, feedback loops and delays are a better vocabulary for what a change does than a diff is.

## Drinking From the Firehose

The tools we review code in weren't built for this either. GitHub and Azure DevOps both show a pull request as an alphabetical list of changed files with a diff for each one. That works at 200 lines, when somebody really is going to read it top to bottom. At 3,000 lines across a hundred files it's a very long scroll, and nothing tells you which files carry the decision and which are generated code or a rename that touched forty call sites.

{{ <figure filename="openwebide-pr-2-header.png" link="/2026/10/13/introducing-open-webide/" alt="The header of a draft pull request on GitHub titled 'Improve editor startup and input reliability', merging the editor-performance branch into main. It shows 9 commits, 96 files changed, and +38,859 and -269 lines." description="A single Open WebIDE pull request: 96 files changed, +38,859 −269." /> }}

The notifications have the same problem. Every PR generates an email from the host, a Slack post in the team's review channel, a Copilot pass and a CI status. Multiply that by however many PRs the team's agents are opening and the channel turns into a firehose, where you can't tell the PR that needs your judgment from the one that's a version bump. The announcement tells you a PR exists, and nothing about what changed in the system.

So reviewers skim and approve. I wouldn't call that laziness when the tools hand you more text than you can get through and then keep sending more. What I want is a PR that arrives with a model of itself: what it changes in the system, and where there's a decision a human needs to make.

## Agent-Assisted Reviews

The first thing I've been trying is interviewing an agent about a PR instead of reading it. The reviewer is an independent agent I talk to in Slack, separate from the one that wrote the code, because an agent grading its own work has every reason to defend it. It's built from a skill that sends a team of agents through the change, checks what the PR description claims against the real code, and pulls the findings into one review.

That analysis has to be done before the human shows up. Nobody wants to sit down to review a teammate's change and then wait ten minutes while an agent reads it, so the context should already be warm when you open the PR. Then I press on whatever I care about: what happens to messages already in flight, why this lives here instead of there, what the tests don't cover. I come out with a mental model of the change, and my questions go back as review comments.

In a recent review, the agent came back with a long list of findings. I threw out most of them and kept four as questions for the author, plus two things worth praising. One of the questions was whether a rule from the story was handled anywhere, because the code seemed to miss a case. That's a review I can stand behind, and I didn't have to read every line to write it.

The human in the loop matters as much as the agent. A peer who interviews the review agent is vetting the change and building their own picture of how the system fits together, and that shared picture is what a team loses when nobody reads the code. They're also triaging. A review agent will flag something as unvalidated when it just can't see it, like a database script that already ran in prod, and a human with that context can dismiss it in seconds. Without that step, review turns into a slop cannon: a headless agent spraying a million nits across a PR that has almost certainly been through several rounds of agentic review already.

GitHub already has Copilot reviews, but in my experience they leave a lot to be desired. They're noisy with false positives, and they'll claim something won't compile when CI has already built it and run the tests. I've been trying to get the interview approach adopted where I work. I also expect GitHub and the other hosts to ship something like it soon: an independent review instance on every PR that you can question. A review you can push back on is more useful than one that posts and walks away, and I think that's closer to how review will look from here on than reading every line.

Right now everyone is doing some version of this on their own, in their own agent instances with their own rules and skills. Over the long run I think a shared, persistent review agent that the whole team talks to is worth more. Then there's one set of rules, and whatever it learns about the codebase and the team's decisions sticks around instead of dying with one person's session.

## Tests Are a Different Problem

Interviewing an agent is about coherence. Tests are about confidence, and about keeping quality engineering up while velocity climbs. Containerized integration tests, with something like [Aspire](https://aspire.dev) spinning up the real database, broker and cache, let you check what a change does against real dependencies, however big the diff is.

Before agents, plenty of teams skipped suites like that because they took too long to write and maintain. Agents will write them, so now it's realistic to ask for them on every change. A green suite still doesn't tell anyone on the team how the system fits together, which is why I want both.

## Thirty Seconds of Systems Thinking

The other thing I've been trying for coherence is short explainer videos: thirty seconds or so, narrated, and conceptual. They use graphics and flowcharts to show what behaves differently as of the PR and which parts of the system it touches. They aren't a rundown of the code that got written. People will watch thirty seconds of narration, but they won't read a 3,000-line PR. I make them with agent skills and [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), a small open-weight text-to-speech model.

The skill interviews me first about which scenario to highlight, and nothing goes to anyone until I've watched it and approved it. Otherwise I'd be sending people unvetted AI output.

The narration has been the weak spot. Kokoro's stock voices are good, but they sound like stock voices, and that makes the whole video feel machine-generated when the point is that a person on the team made it to explain the change. I work remotely, so what I put out is a big part of how my team knows me, and I want to keep a personal profile on it instead of having it feel zero-shotted by an AI. I also don't want to be what Cory Doctorow calls a [reverse centaur](https://pluralistic.net/2025/12/05/pop-that-bubble/), a Claude puppet clicking whatever the LLM tells me to click. I don't have time to record a narrated demo for every PR, but I still want the video to give a sense that a human was involved. If it's showing something I built or a system I helped design, it should sound like me.

That got me thinking about a scene from _Mission: Impossible III_, which sent me down a rabbit hole that ended with my home lab learning to talk like me.

## The Pleasure of Buzby's Company

I saw _Mission: Impossible III_ in the theater. I'm a big fan of the TV series and the movies, and seeing each new one with my brothers is a longstanding tradition.

The scene that stuck with me wasn't a stunt. Ethan Hunt corners Owen Davian (Philip Seymour Hoffman) in a bathroom at the Vatican and makes him read a card into a hidden microphone, so that Luther can capture his voice and Ethan can use it through a device taped to his throat. The card reads, more or less:

> The pleasure of Buzby's company is what I most enjoy. He put a tack on Miss Yancy's chair when she called him a horrible boy. At the end of the month he was flinging two kittens across the width of the room. I count on his schemes to reveal the way to escape my gloom.

{{ <figure filename="mi3-ethan-voice-changer.jpg" alt="A still from Mission: Impossible III. Ethan Hunt, a dark-haired man in a white dress shirt with an open collar, grimaces with both hands at his throat while testing the voice changer, as the blond head of the Davian mask sits at the edge of the frame." description="Ethan Hunt (Tom Cruise) tests the voice changer on his throat. Still from Mission: Impossible III (Paramount Pictures, 2006)." /> }}

I remembered it because it was so odd. It reminded me of the pangrams you see in a word processor's font picker, "The quick brown fox jumps over the lazy dog" or "Sphinx of black quartz, judge my vow," except I'd never seen this one anywhere else. The movie only gives it to you in pieces, too: it's cut across three scenes, and Davian breaks off partway through to ask "what the hell is this?" before Ethan tells him to finish. I always wondered whether it was actually phonetically useful or just movie nonsense.

It turns out a linguist wrote it for the job. Neal Whitman told the story in 2006 in [A Panphonic Poem for _Mission: Impossible 3_](https://literalminded.wordpress.com/2006/05/05/a-panphonic-poem-for-mission-impossible-3/). In December 2004, the film's co-writer Bob Orci emailed him with a request:

> This poem should contain all the (what did you call them?) all the bits of phrases and vowels that you would need to digitally recrate someone's voice.
> 
> — Bob Orci, email to Neal Whitman, December 2004, quoted in [A Panphonic Poem for _Mission: Impossible 3_](https://literalminded.wordpress.com/2006/05/05/a-panphonic-poem-for-mission-impossible-3/)

Neal wrote the poem himself after checking whether any existing poems would work ("There once was a man from Nantucket" didn't). His version started "The pleasure of Shawn's company," and the movie changed a few words: Shawn became Buzby, "show me" became "reveal the," and "of getting away from" became "to escape my." Neal worried about those edits, since some sounds appear in only one word. He also suggested a name for this kind of text: a panphone, by analogy with pangram. A pangram uses every letter, and a panphone uses every sound.

My favorite detail, as a midwesterner, is this line from his reply to Orci:

> I'm assuming the speaker has a typical midwestern American accent.
> 
> — Neal Whitman, reply to Bob Orci, in [A Panphonic Poem for _Mission: Impossible 3_](https://literalminded.wordpress.com/2006/05/05/a-panphonic-poem-for-mission-impossible-3/)

That left the thing I'd always wondered, so I checked. The [CMU Pronouncing Dictionary](http://www.speech.cs.cmu.edu/cgi-bin/cmudict) describes General American with 39 phonemes, and both Neal's original and the movie's version cover all 39 in under 60 words, so the movie's edits didn't break it. The odd word choices are doing the work: "pleasure" is there for the "zh" sound, "enjoy" for the "j" and the "oy," "Yancy" for the "y," "put" for the vowel in "book," "count" for the "ow" in "cow." For comparison, one of the standard passages dialect researchers use, the [Speech Accent Archive](https://accent.gmu.edu/)'s ["Please call Stella"](https://accent.gmu.edu/howto/), is 69 words and misses five of those phonemes.

{{ <figure filename="buzby-phoneme-coverage.png" alt="A grid of the 39 General American phonemes in two rows, one for the Buzby poem and one for Please call Stella. Every phoneme is filled in for the Buzby poem, which has 55 words. The Stella row, at 69 words, leaves AW, JH, UH, Y, and ZH unfilled." description="Phoneme coverage by passage, checked against the CMU Pronouncing Dictionary." /> }}

> Neal's own caveat is fair: phonemes aren't the whole story. He didn't try to get both the long and short versions of each vowel, or released and unreleased stops, and he wrote that "if someone wanted to generate a phony voice recording, this probably isn't how they'd do it, anyway. Or maybe it is."

## Impossible in 2006

In 2006 it wasn't how they'd do it. A linguist named Jay, who worked on text-to-speech at Microsoft, wrote [a dissection of the scene](https://learn.microsoft.com/en-us/archive/blogs/texttospeech/text-to-speech-in-mission-impossible-3-a-dissection) the week after it came out. His main complaint was the amount of audio:

> The TTS engine was generated from several sentences. Today, takes many many hours of recordings to generate a naturally sounding engine.
> 
> — Jay, [Text to Speech in Mission Impossible 3: A Dissection](https://learn.microsoft.com/en-us/archive/blogs/texttospeech/text-to-speech-in-mission-impossible-3-a-dissection), Microsoft text-to-speech blog, 2006

He added that even the best concatenative engines of the day, built from 40 or more hours of one person's recordings, wouldn't sound just like that person. A commenter pointed out that the movie's gadget is closer to voice conversion than text-to-speech, since Ethan does the talking and the device makes him sound like Davian. Jay agreed, but the data problem was the same either way. A few sentences recorded next to a loud party weren't getting anyone anywhere in 2006.

Twenty years later, a few sentences get you a lot further.

## A Voice From 20 Seconds

[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) is the open source text-to-speech model I use to narrate the explainer videos. It's small, Apache licensed and runs fine on a laptop, and it ships with a set of stock voices. It has no built-in voice cloning, but each of its voices is just a small set of numbers that controls timbre and delivery, so you can search for a new set.

That's what [KVoiceWalk](https://github.com/RobViren/kvoicewalk) does. You give it a recording of the target voice and a transcript of exactly what was said. It starts from the stock voices that sound closest, then makes small random tweaks to the numbers and keeps each one only if the result sounds more like the recording. The author's notes are worth a read. Scoring on similarity alone gave him "overfitted garbage," so it also checks that the voice stays stable and the audio stays clean.

KVoiceWalk wants 20 to 30 seconds of clean, single-speaker audio. "Please call Stella" is about 20 seconds, which fits, and its transcript is fixed, so there's nothing to transcribe. The Buzby poem is only about 15 seconds read aloud, so Davian's card would have been too short.

I recorded "Please call Stella" three times, plus the first paragraph of the [Rainbow Passage](https://www.dialectsarchive.com/the-rainbow-passage) once. The Rainbow recording never goes into training. It's held out to check whether the finished voice sounds like me on text it never saw. The recordings came out clean, so all the prep was trimming the silence and converting them to the format KVoiceWalk expects.

Then I ran a walk for each take, which is where the [two-GPU machine](/2026/09/07/two-gpus-and-a-bigger-context-window/) earned its keep. Each run saves a checkpoint whenever its score improves, and I scored all of them against the held-out Rainbow recording. The later checkpoints sounded more like me on the Stella recordings and less like me on new text, which is overfitting, so I kept an early one.

## Me vs. Me

Here is the Buzby poem three ways. The poem was never part of the training audio, so this is a fair test.

Me, reading it myself:

<audio controls preload="none" src="/content/audio/buzby-brad-real.mp3"></audio>

The stock Kokoro voice the walk started from, `am_michael`:

<audio controls preload="none" src="/content/audio/buzby-kokoro-stock.mp3"></audio>

My KVoiceWalk voice in Kokoro:

<audio controls preload="none" src="/content/audio/buzby-brad-kokoro.mp3"></audio>

I was a bit surprised the walk picked `am_michael` as its starting point, because I think some of the other Kokoro voices sound more like me. The KVoiceWalk version sounds like a tweaked `am_michael`. The timing and pacing are a little closer to mine than the stock voice's, but nobody would mistake it for my real voice. I wasn't satisfied with that.

## Adding KokoClone

So I added one more step. [KokoClone](https://github.com/Ashish-Patnaik/kokoclone) is a community project that adds zero-shot voice conversion on top of Kokoro. It takes the audio Kokoro produces and converts it to match a short reference recording of the target speaker, with no search step. I kept my KVoiceWalk voice for the pacing and delivery, then ran its output through KokoClone with one of my Stella recordings as the reference. Against the Rainbow recording, similarity jumped from about 0.68 to about 0.89. I'd already used that recording to pick the checkpoint, though, so I trust my ears more than the number.

My first attempt had a faint background hiss, because the conversion copies the room along with the voice, and my reference recording had a little noise in it. Cleaning the reference with DeepFilterNet3, a neural noise remover, and normalizing its loudness got rid of the hiss.

Here's the same poem again, with my KVoiceWalk voice run through KokoClone:

<audio controls preload="none" src="/content/audio/buzby-brad-kokoclone.mp3"></audio>

That's a vastly improved clone. It's also close enough to me that the small flaws stand out, like an early AI image with one finger too many.

One thing neither step changes is pronunciation. Kokoro turns text into phonemes with its own American English pronunciation lexicon before the voice ever gets involved. The voice's numbers control what it sounds like and how it paces itself, and KokoClone only converts audio Kokoro has already pronounced, so neither one picks the vowels. That works out fine for me, since I don't have much of a regional accent to lose. Neal assumed a typical midwestern speaker, and that's more or less what Kokoro assumes too. Someone with a strong accent would get their own timbre with Kokoro's vowels, unless they wrote out the phonemes by hand.

## Twenty Years Later

The movie is a lot closer to possible than it was in 2006. Twenty seconds of my audio, Kokoro, two open source projects built on it and a home lab got me a voice that's recognizably mine. It's a little unsettling how little audio that takes, which is a good reason to only ever do this with your own voice. The movie version, a sticker on Ethan's neck swapping voices in real time, is still firmly Hollywood territory.

I'm not sure I'll actually use it, though. I wanted the videos to sound less machine-generated, but the uncanny valley effect is real, and I wonder if an intentionally robotic voice would be the better choice, one that makes it obvious the content is AI generated. That's one piece of a bigger question: when and how should we disclose AI involvement in the things we make internally, like PRs, videos and presentations?

Linus Torvalds weighed in on it recently. Kernel maintainers dropped their `Assisted-by` tag for AI tool use, a developer objected, and [The Register reported](https://www.theregister.com/a/5303140) his reply:

> The kind of expectations I have is that people do their best and I expect people to understand what they are doing. But that understanding has very little to do with what tools they use.
> 
> — Linus Torvalds, on the [kernel mailing list](https://lore.kernel.org/lkml/CAHk-=whTs09_ozN+e09GU68N1wPP56MUzDjrg9rnKxQUa0A_4Q@mail.gmail.com/), October 2026

I agree that the goal is for people to understand the changes being shipped, and I agree that an `Assisted-by` tag is mostly redundant if every single PR is going to have it. The explainer videos, the agent interviews and the containerized tests are all exploratory attempts toward the goal of keeping a team's mental model intact and its confidence in the changes up while code gets written faster than anyone can read it.

It was a fun experiment, and it's cool to see how far you can get with only open source tools. None of this is a perfect answer. I plan to keep trying different things, and I'm curious to see what comes next.
