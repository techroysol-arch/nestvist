const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const list = (v, max, ok) =>
  v === undefined || (Array.isArray(v) && v.length <= max && v.every(ok));

// Returns what is wrong with a user's saved data, or null when it is fine.
export function problem(data) {
  if (!isObject(data)) return "Invalid profile";
  const { profile, goals, preferences, saved, apps, docs, avatar } = data;
  if (profile !== undefined) {
    if (!isObject(profile) || Object.keys(profile).length > 60)
      return "Invalid profile";
    for (const v of Object.values(profile))
      if (typeof v !== "string" || v.length > 2000)
        return "Keep each profile field under 2,000 characters";
  }
  if (
    !list(goals, 5, (g) => Number.isInteger(g) && g >= 0 && g <= 4) ||
    !list(preferences, 20, (p) => typeof p === "string" && p.length <= 60) ||
    !list(saved, 5000, Number.isInteger) ||
    !list(docs, 200, isObject) ||
    (apps !== undefined && !isObject(apps))
  )
    return "Invalid profile";
  // SVG is left out because it can carry scripts.
  if (
    avatar &&
    (typeof avatar !== "string" ||
      avatar.length > 200000 ||
      !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(avatar))
  )
    return "Use a JPEG, PNG or WebP profile picture under 150 KB";
  return null;
}
