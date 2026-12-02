+++
title = "The Load-Bearing Spreadsheet"
date = 2023-09-13
path = "2023/09/13/load-bearing-spreadsheet"

[taxonomies]
categories = ["Software", "Engineering Culture", "Data"]

[extra]
image = "content/images/load-bearing-brace.png"
image_alt = "The structural steel skeleton of a building under construction, with painted beams and diagonal braces bolted together at the joints."
+++
Daniel Holmes, a developer at [Bluesky](https://bsky.app) (my favorite of the emerging Twitter alternatives in the wake of the Musk-pocalypse) recently made [a post](https://bsky.app/profile/dholms.xyz/post/3k67i2ehemv2n) referencing the idea of a "load-bearing bug":

{{ <figure filename="load-bearing-bug-bluesky-post.png" alt="Dark-mode screenshot of a Bluesky post by @dholms.xyz reading 'OH / yeah known issue / haven't fixed it because that's a load-bearing bug / it stops a worse outcome'." description="Post from @dholms.xyz on Bluesky" /> }}

This made me think of a phenomenon I've witnessed many times over the course of my career, something I'd like to call a "load-bearing spreadsheet."

> Almost every enterprise software project begins with the words "so there's this spreadsheet..."

Some area of the business is using a Google Doc to coordinate data between multiple users/departments.

That system works fine when it's only one or two people who need to coordinate via the spreadsheet, but eventually the spreadsheet becomes a mission-critical part of the business, with many concurrent users.

At some point the business will want this data to integrate with some other system, and enforce some kind of business logic and data integrity into the process.

That's a load-bearing spreadsheet. Back when I was in higher-ed, sometimes it was a load-bearing Access database, though I haven't encountered one of those in a while.

I find that from the earliest days, the majority of my role has basically been taking these load-bearing spreadsheets, and turning them into full fledged software systems.

That's the job.
