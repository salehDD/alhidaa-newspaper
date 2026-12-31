/* ALHIDAA audio library — editor-managed, no fictitious episodes.
   Add an episode only after editorial review and verification of audio rights.
   Schema:
   { id:"unique-id", kind:"original"|"selected",
     program:"behind"|"talk"|"here"|"minute"|"selection",
     title:{ar:"...",fr:"..."}, description:{ar:"...",fr:"..."},
     publisher:"...", language:"ar"|"fr", publishedAt:"ISO-8601",
     duration:seconds, cover:"./licensed-cover.webp", audio:"./authorized-episode.mp3",
     source:"https://publisher.example/episode", embed:"https://open.spotify.com/embed/episode/..." }
   audio: only owned or explicitly licensed audio. For selections source is mandatory.
   embed: only an official supported embed; loaded on deliberate listener interaction.
   source alone creates a link to the original episode. No third-party media is copied.
*/
window.AlhidaaPodcastEpisodes=Object.freeze([]);
