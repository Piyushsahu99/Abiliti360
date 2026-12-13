import { mkdirSync } from "node:fs";
import { preview } from "vite";
import { service } from "./service.mjs";
process.umask(0o077);
mkdirSync(".sandbox", { recursive: true });
const db = service(process.env.A360_TEST_DB || ".sandbox/demo.sqlite");
if (process.argv[2]) {
  const role = process.argv[2];
  if (!["admin", "organization"].includes(role))
    throw Error("Expected admin or organization");
  console.log("Private local sign-in key (do not share):", db.issue(role).key);
  db.close();
} else {
  const origin = "http://127.0.0.1:4200";
  const server = await preview({
    build: { outDir: process.env.TEST_DIST || "dist" },
    preview: { host: "127.0.0.1", port: 4200, strictPort: true, cors: false },
    plugins: [
      {
        name: "local-demo",
        configurePreviewServer(server) {
          server.middlewares.use("/api/demo", async (req, res) => {
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            if (
              req.headers.host !== "127.0.0.1:4200" ||
              req.method !== "POST" ||
              req.headers.origin !== origin ||
              req.headers["content-type"] !== "application/json"
            ) {
              res.writeHead(403).end("{}");
              return;
            }
            try {
              let raw = "";
              for await (const chunk of req) {
                raw += chunk;
                if (raw.length > 2048) {
                  res.writeHead(413).end("{}");
                  return;
                }
              }
              const cookie =
                req.headers.cookie?.match(/(?:^|; *)a360=([a-f0-9]+)/)?.[1] ||
                "";
              const { session, data } = db.act(JSON.parse(raw), cookie);
              if (session !== undefined)
                res.setHeader(
                  "Set-Cookie",
                  "a360=" +
                    session +
                    "; HttpOnly; SameSite=Strict; Path=/api/demo; Max-Age=" +
                    (session ? 3600 : 0),
                );
              res.end(JSON.stringify(data));
            } catch (err) {
              res.writeHead(err.status || 400).end(
                JSON.stringify({
                  error: err.status
                    ? err.message
                    : "Check the request and retry.",
                }),
              );
            }
          });
        },
      },
    ],
  });
  console.log("Local test accounts only:", origin);
  server.httpServer.once("close", db.close);
  process.send?.("ready");
}
