import { loadEnv } from "vite";

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });

const addExpressStyleHelpers = (res) => {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(body));
  };
};

// `vite dev` has no idea Vercel's /api directory is a set of serverless
// functions — it just serves api/*.js like any other file. A GET to
// /api/geocode "succeeds" with a 200 containing the handler's raw source
// text (matched as a static module), and a POST to /api/analyze-meal just
// 404s. Both failures were silently swallowed by the app's graceful
// fallbacks (blank form, "no matches found"), which is why photo analysis
// and location search looked broken with no visible error.
//
// This plugin runs the real handlers from api/ directly inside the Vite
// dev server, so local dev exercises the same code that runs on Vercel —
// no `vercel login`/`vercel link` required, unlike `vercel dev`.
export default function devApiPlugin() {
  return {
    name: "dev-api-routes",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const [pathname, queryString] = req.url.split("?");

        if (pathname === "/api/geocode") {
          req.query = Object.fromEntries(new URLSearchParams(queryString || ""));
          addExpressStyleHelpers(res);
          const { default: handler } = await import("./api/geocode.js");
          await handler(req, res);
          return;
        }

        if (pathname === "/api/analyze-meal") {
          addExpressStyleHelpers(res);
          try {
            req.body = await readJsonBody(req);
          } catch {
            res.status(400).json({ error: "Invalid JSON body." });
            return;
          }
          const { default: handler } = await import("./api/analyze-meal.js");
          await handler(req, res);
          return;
        }

        next();
      });
    },
  };
}
