const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function resolvePath(urlPath) {
  const requestPath = String(urlPath || "").split("?")[0];

  if (requestPath === "/" || requestPath === "") {
    return path.join(root, "public", "index.html");
  }

  const sanitizedPath = path
    .normalize(requestPath)
    .replace(/^[/\\]+/, "")
    .replace(/^(\.\.[/\\])+/, "");
  return path.join(root, sanitizedPath);
}

const server = http.createServer((request, response) => {
  const filePath = resolvePath(request.url);

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500, {
        "Content-Type": "text/plain; charset=utf-8",
      });
      response.end(error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream",
    });
    response.end(content);
  });
});

const port = 3000;
server.listen(port, () => {
  console.log(`AI Tutoring Center dashboard: http://localhost:${port}`);
});
