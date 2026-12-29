// The YouTube film on the landing page. Leave empty to hide the section.
export const FILM_LINK = "https://youtu.be/ZkgntvY-9CQ";

export function youtubeId(link) {
  return (
    link.match(
      /(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})(?![\w-])/,
    )?.[1] || ""
  );
}
export const FILM_ID = youtubeId(FILM_LINK);
