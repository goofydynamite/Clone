// Downloads all discovered assets from the target site (primary-community-586131.framer.app)
// into public/images/. Run with: node scripts/download-assets.mjs
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const ASSETS = [
  "https://framerusercontent.com/images/2yGgv71rVd2JrxiQF4KRcEulU.png",
  "https://framerusercontent.com/images/1unviV3defPmI81PQUtSqRTQYY.svg",
  "https://framerusercontent.com/images/Os7ysPpNF81KXSwoiKe05fqaug.svg",
  "https://framerusercontent.com/images/IiHC7c0IrE5gCeVJ5uuD6MpFB4o.svg",
  "https://framerusercontent.com/images/xQD7ksKN1zo25trsYz1zfhQF3s.svg",
  "https://framerusercontent.com/images/PwEx7CMnmSjZlq05ledcnMg0nA.svg",
  "https://framerusercontent.com/images/gkkSyTiBsQ6NpzUiFeoxGL3mVwc.svg",
  "https://framerusercontent.com/images/roc1Lnucb8KlIGyyPztnzS37QY.png",
  "https://framerusercontent.com/images/kSNWwZnlXmObrxxkf8A0ATWAqUM.png",
  "https://framerusercontent.com/images/oPQWgRocD3jqCH2gmrM6yfyrg0.svg",
  "https://framerusercontent.com/images/9I7Qx7g7CBfFZ73OXVEkVFSQ.png",
  "https://framerusercontent.com/images/8k6Berw12UVQksnDsQX0hgMEs.png",
  "https://framerusercontent.com/images/zPbOW46xOX0IqHUqx1WsHTkDEeo.png",
  "https://framerusercontent.com/images/TGcveslLFOoJEhB079jeYPrB8A.png",
  "https://framerusercontent.com/images/BpfOumvX8P7lsL2wQSQv5LuVKg.svg",
  "https://framerusercontent.com/images/2atPLR2IqGGvLEIP5GYe8EnOOeo.png",
  "https://framerusercontent.com/images/6SP1oPVXHqs19LXZsgi8u7Q3yA.svg",
  "https://framerusercontent.com/images/ksY8c0VbV1WYU7hXMXut4NbTWHU.svg",
  "https://framerusercontent.com/images/NH3j2ImSbnpK9zkiaepQLR9qlY.png",
  "https://framerusercontent.com/images/i1M8Jv2eLyenDXYjYmMXoV0by4.png",
  "https://framerusercontent.com/images/uSHHVp64IbFCGv1iRvQ4mi47kU.png",
  "https://framerusercontent.com/images/xVgSCCsvizEBKn9olbCsvPejLbQ.png",
  "https://framerusercontent.com/images/dH3E745rPwqwvIEDowEWp3cpmC4.png",
  "https://framerusercontent.com/images/kMmJL8Lh388UlTu330n0AScPrbE.png",
  "https://framerusercontent.com/images/5oeaWFgXfxXfxP3JKNg5Xk6E.png",
  "https://framerusercontent.com/images/6tTbkXggWgQCAJ4DO2QEdXXmgM.svg",
  "https://framerusercontent.com/images/11KSGbIZoRSg4pjdnUoif6MKHI.svg",
  "https://framerusercontent.com/images/Wyx3vnXhu5GNGk97dfJ58QbuQ.png",
  "https://framerusercontent.com/images/Mgx0Qq7ew3h1frg8a3PNelTetM.svg",
  "https://framerusercontent.com/images/vt1yWVm705HU96sMIHFT2Gf0SZ0.png",
  "https://framerusercontent.com/images/R5C9E9dqFAvJrv0g9dLqaUvnNT0.png",
  "https://framerusercontent.com/images/L20k7SPWAbx9kHfan5W4WR514g.png",
  "https://framerusercontent.com/images/3cgQeJYcAexgICvg7JYOYiUt30E.png",
  "https://framerusercontent.com/images/8MseiF3JqiiEF1hCSU56AnC1Ow.png",
  "https://framerusercontent.com/images/lqo8ZRIavdu917iJA3Qe51RLPg.png",
  "https://framerusercontent.com/images/aR3TKcVMliXQPWIhQTclJhXcTMg.png",
  "https://framerusercontent.com/images/69auPD1YzLBCNcO5v9D5nks5aS4.png",
  "https://framerusercontent.com/images/YDnxl1a68JhgSkmG8E0skqnoFM.png",
  "https://framerusercontent.com/images/bUQhIsAv8wdGMuDZ6cBmNmLqJmc.png",
  "https://framerusercontent.com/images/2imGhJ8W7zz903r9rdhC0j26gE.png",
];

const SEO_ASSETS = {
  "public/seo/favicon.svg":
    "https://framerusercontent.com/images/Qhb4xei5DnVZ9m6uRivAb1fbNRU.svg",
  "public/seo/apple-touch-icon.png":
    "https://framerusercontent.com/images/IdQ7WKB4K0hiBXpJs46c8gK3TRU.png",
  "public/seo/og-image.png":
    "https://framerusercontent.com/images/UpZEZBg7Jqcsg2UGfjQZdAV62Ss.png",
};

async function download(url, destPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(path.dirname(destPath), { recursive: true });
  await writeFile(destPath, buf);
  return destPath;
}

async function runBatched(items, worker, batchSize = 4) {
  const results = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const settled = await Promise.allSettled(batch.map(worker));
    results.push(...settled);
  }
  return results;
}

async function main() {
  const imageJobs = ASSETS.map((url) => {
    const filename = url.split("/").pop();
    return { url, dest: path.join("public", "images", filename) };
  });

  const results = await runBatched(imageJobs, (job) =>
    download(job.url, job.dest).then(() => console.log("OK", job.dest))
  );

  for (const [dest, url] of Object.entries(SEO_ASSETS)) {
    try {
      await download(url, dest);
      console.log("OK", dest);
    } catch (e) {
      console.error("FAIL", dest, e.message);
    }
  }

  const failed = results.filter((r) => r.status === "rejected");
  console.log(
    `\nDone. ${results.length - failed.length}/${results.length} images downloaded.`
  );
  if (failed.length) {
    failed.forEach((f) => console.error("FAIL:", f.reason?.message));
  }
}

main();
