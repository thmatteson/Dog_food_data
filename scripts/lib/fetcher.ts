// Fetch layer for manufacturer scraping. Routes requests through a scraping /
// unlocker API that rotates residential IPs and renders JS, so it works from any
// host (including Cloud Functions) despite manufacturer anti-bot protection.
//
// Provider + key come from env (see .env.example):
//   SCRAPER_PROVIDER = scraperapi | zyte | brightdata | direct
//   SCRAPER_API_KEY  = <your key>
//   BRIGHTDATA_ZONE  = <zone name>   (brightdata only)
//
// `direct` (no third party) is the default and is used for offline tests; it will
// be blocked by manufacturer anti-bot in production — set a provider + key there.

import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv();

export type Provider = "direct" | "scraperapi" | "zyte" | "brightdata";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface FetchOptions {
  render?: boolean; // execute JS (default true)
  country?: string; // geo (default "us")
}

export function provider(): Provider {
  return (process.env.SCRAPER_PROVIDER as Provider) || "direct";
}

/** True when a real unlocker provider + key are configured (vs. direct). */
export function scraperConfigured(): boolean {
  return provider() !== "direct" && Boolean(process.env.SCRAPER_API_KEY);
}

/** Fetch a URL's HTML through the configured unlocker provider. */
export async function fetchViaUnlocker(
  url: string,
  opts: FetchOptions = {}
): Promise<string> {
  const key = process.env.SCRAPER_API_KEY ?? "";
  const render = opts.render ?? true;
  const country = opts.country ?? "us";

  switch (provider()) {
    case "scraperapi": {
      const api = new URL("https://api.scraperapi.com/");
      api.searchParams.set("api_key", key);
      api.searchParams.set("url", url);
      api.searchParams.set("country_code", country);
      if (render) api.searchParams.set("render", "true");
      const r = await fetch(api, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error(`scraperapi ${r.status} for ${url}`);
      return r.text();
    }
    case "zyte": {
      const r = await fetch("https://api.zyte.com/v1/extract", {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(`${key}:`).toString("base64"),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
          browserHtml: render,
          httpResponseBody: !render,
          geolocation: country.toUpperCase(),
        }),
      });
      if (!r.ok) throw new Error(`zyte ${r.status} for ${url}`);
      const j = (await r.json()) as {
        browserHtml?: string;
        httpResponseBody?: string;
      };
      if (j.browserHtml) return j.browserHtml;
      if (j.httpResponseBody)
        return Buffer.from(j.httpResponseBody, "base64").toString("utf8");
      throw new Error(`zyte: empty body for ${url}`);
    }
    case "brightdata": {
      const r = await fetch("https://api.brightdata.com/request", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          zone: process.env.BRIGHTDATA_ZONE ?? "web_unlocker",
          url,
          format: "raw",
          country,
        }),
      });
      if (!r.ok) throw new Error(`brightdata ${r.status} for ${url}`);
      return r.text();
    }
    default: {
      // direct — no anti-bot handling; fine for offline/local tests only.
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error(`direct ${r.status} for ${url}`);
      return r.text();
    }
  }
}
