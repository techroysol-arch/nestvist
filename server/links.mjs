import https from "node:https";
import { lookup } from "node:dns";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
])
  blocked.addSubnet(ip, bits, "ipv4");
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
// Transition ranges that can embed a private IPv4 address.
const tunnels = new BlockList();
tunnels.addSubnet("2001::", 32, "ipv6");
tunnels.addSubnet("2002::", 16, "ipv6");

export const isPublic = (address) =>
  isIP(address) === 4
    ? !blocked.check(address, "ipv4")
    : isIP(address) === 6 &&
      publicV6.check(address, "ipv6") &&
      !tunnels.check(address, "ipv6");

// Checked at connection time, so DNS cannot change between check and use.
function publicLookup(host, options, done) {
  lookup(host, { ...options, all: true }, (error, found) => {
    if (error) return done(error);
    if (!found.length || !found.every((a) => isPublic(a.address)))
      return done(Error("Address is not public"));
    if (options.all) done(null, found);
    else done(null, found[0].address, found[0].family);
  });
}

// Returns a comparable link, or null if it is not a plain public https URL.
export function canonical(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      isIP(url.hostname.replace(/[[\]]/g, "")) ||
      !url.hostname.includes(".")
    )
      return null;
    url.hash = "";
    for (const k of [...url.searchParams.keys()])
      if (/^(utm_|fbclid|gclid|ref$)/.test(k)) url.searchParams.delete(k);
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.href;
  } catch {
    return null;
  }
}

function get(url) {
  return new Promise((resolve, reject) => {
    const request = https.get(
      url,
      {
        lookup: publicLookup,
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "NesvistBot/1.0", Accept: "text/html,*/*" },
      },
      (response) => {
        const { statusCode: status, headers } = response;
        let body = "";
        const finish = () =>
          resolve({ status, location: headers.location, body });
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
          if (body.length > 1000000) {
            finish();
            response.destroy();
          }
        });
        response.on("end", finish);
        response.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}

// Reads a link, following up to five redirects. Status 0 means unreachable.
export async function visit(value) {
  try {
    let url = canonical(value);
    for (let hop = 0; url && hop < 6; hop++) {
      const page = await get(url);
      if (page.status < 300 || page.status > 399 || !page.location)
        return { status: page.status, body: page.body };
      url = canonical(new URL(page.location, url));
    }
  } catch {
    // Unreachable, private or timed out.
  }
  return { status: 0, body: "" };
}
