// Recipes stored in EBRAINS Data Proxy buckets have a location that is a folder listing
// in the Data Proxy API, e.g.
//   https://data-proxy.ebrains.eu/api/v1/buckets/my-bucket?prefix=path/to/folder/
// which returns JSON rather than something readable in a browser.

const DATA_PROXY_API = "https://data-proxy.ebrains.eu/api/v1/buckets/";

function parseBucketLocation(location) {
  // returns {bucket, prefix} for a Data Proxy folder location, otherwise null
  if (!location || !location.startsWith(DATA_PROXY_API)) {
    return null;
  }
  const url = new URL(location);
  const [bucket, ...rest] = url.pathname
    .slice(new URL(DATA_PROXY_API).pathname.length)
    .split("/");
  if (!bucket || rest.some((part) => part)) {
    return null; // not a folder listing (a single object, or something else)
  }
  return { bucket, prefix: url.searchParams.get("prefix") || "" };
}

function isBucketLocation(location) {
  return parseBucketLocation(location) !== null;
}

function objectUrl(bucket, name) {
  // the Data Proxy redirects this to the file itself
  return DATA_PROXY_API + bucket + "/" + name.split("/").map(encodeURIComponent).join("/");
}

// The Data Proxy uses HTTP/1.1, so at most a few requests can usefully run at once
// (browsers allow 6 per host); the recipe list asks for many files together.
const MAX_CONCURRENT = 6;
let running = 0;
const waiting = [];

async function limitedFetch(url, options) {
  if (running >= MAX_CONCURRENT) {
    await new Promise((resolve) => waiting.push(resolve));
  }
  running++;
  try {
    try {
      return await fetch(url, options);
    } catch (err) {
      return await fetch(url, options); // one retry, e.g. if the server closed the connection
    }
  } finally {
    running--;
    if (waiting.length) waiting.shift()();
  }
}

async function fetchWithOptionalAuth(url) {
  // public buckets need no token; for private ones, retry with the user's token
  let response = await limitedFetch(url);
  if (response.status === 401 || response.status === 403) {
    const token = sessionStorage.getItem("token");
    if (token) {
      response = await limitedFetch(url, { headers: { Authorization: "Bearer " + token } });
    }
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return response;
}

// fetched folders and files, shared by the recipe list and the recipe pages
const cache = new Map();

function cached(key, fetcher) {
  if (!cache.has(key)) {
    const promise = fetcher();
    promise.catch(() => cache.delete(key)); // allow a retry after a failure
    cache.set(key, promise);
  }
  return cache.get(key);
}

function listBucketFolder(location) {
  return cached("folder:" + location, () => fetchFolder(location));
}

async function fetchFolder(location) {
  // returns the files in the folder, each with `name` relative to the folder and `url`
  const { bucket, prefix } = parseBucketLocation(location);
  const response = await fetchWithOptionalAuth(location);
  const data = await response.json();
  return data.objects
    .filter((obj) => obj.name && !obj.name.endsWith("/"))
    .map((obj) => ({
      name: obj.name.slice(prefix.length),
      contentType: obj.content_type,
      bytes: obj.bytes,
      url: objectUrl(bucket, obj.name),
    }));
}

function fetchText(url) {
  return cached("text:" + url, async () => (await fetchWithOptionalAuth(url)).text());
}

function words(text) {
  // lower-case words, without version numbers, e.g. "morph-tool-diff-0.1" -> morph, tool, diff
  return (text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !/^v?\d+$/.test(w));
}

function defaultFile(files, alias) {
  // Several recipes may share a folder (e.g. a whole release), so prefer the CWL file
  // whose path best matches the recipe's alias, then the one nearest the top of the folder.
  // Without a CWL file, the first file.
  const aliasWords = words(alias);
  const score = (file) => {
    const fileWords = new Set(words(file.name));
    return aliasWords.filter((w) => fileWords.has(w)).length;
  };
  const depth = (file) => file.name.split("/").length;
  const cwlFiles = files
    .filter((f) => f.name.endsWith(".cwl"))
    .sort((a, b) => score(b) - score(a) || depth(a) - depth(b));
  return cwlFiles[0] || files[0] || null;
}

function dockerImages(cwlText) {
  // the distinct `dockerPull` images in a CWL document, without a trailing digest
  // (e.g. "registry/image@sha256:abc..." -> "registry/image")
  const images = [...cwlText.matchAll(/dockerPull:\s*["']?([^\s"'#,}]+)/g)].map((m) =>
    m[1].replace(/@sha256:[0-9a-f]+$/, "")
  );
  return [...new Set(images)];
}

async function recipeDockerImages(recipe) {
  // the images of a recipe stored in a bucket, from its CWL file; [] if none
  if (!isBucketLocation(recipe.location)) {
    return [];
  }
  const file = defaultFile(await listBucketFolder(recipe.location), recipe.alias);
  if (!file || !file.name.endsWith(".cwl")) {
    return [];
  }
  return dockerImages(await fetchText(file.url));
}

export {
  parseBucketLocation,
  isBucketLocation,
  listBucketFolder,
  fetchText,
  defaultFile,
  dockerImages,
  recipeDockerImages,
};
