const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const host = "127.0.0.1";
const port = 8000;
const projectRoot = path.resolve(__dirname, "..");
const dataDir = path.join(__dirname, "data");
const programsFile = path.join(dataDir, "programs.json");

const programTemplates = {
  notes: {
    title: "Нотатки",
    description: "Швидкі записи, ідеї та важлива інформація.",
    accent: "#21a66b",
    icon: "./assets/programs/notes.png",
    shortName: "Но",
  },
  files: {
    title: "Файли",
    description: "Матеріали, вкладення та робочі файли.",
    accent: "#22a6b3",
    icon: "./assets/programs/files.png",
    shortName: "Фа",
  },
  documents: {
    title: "Документи",
    description: "PDF, скани й важливі офіційні папери.",
    accent: "#2f80ed",
    icon: "./assets/programs/documents.png",
    shortName: "До",
  },
  links: {
    title: "Посилання",
    description: "Збережені сторінки та матеріали для читання.",
    accent: "#8b5cf6",
    icon: "./assets/programs/links.png",
    shortName: "По",
  },
  reminders: {
    title: "Нагадування",
    description: "Події, дедлайни й речі, які не можна забути.",
    accent: "#f97316",
    icon: "./assets/programs/reminders.png",
    shortName: "На",
  },
  calendar: {
    title: "Календар",
    description: "Дії, прив'язані до дат і збережених об'єктів.",
    accent: "#d9a300",
    icon: "./assets/programs/calendar.png",
    shortName: "Ка",
  },
};

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function ensureDataFile() {
  fs.mkdirSync(dataDir, { recursive: true });

  if (!fs.existsSync(programsFile)) {
    fs.writeFileSync(programsFile, "[]", "utf8");
  }
}

function readPrograms() {
  ensureDataFile();

  try {
    const programs = JSON.parse(fs.readFileSync(programsFile, "utf8"));
    return Array.isArray(programs) ? programs : [];
  } catch {
    return [];
  }
}

function writePrograms(programs) {
  ensureDataFile();
  fs.writeFileSync(programsFile, JSON.stringify(programs, null, 2), "utf8");
}

function normalizeProgram(rawProgram) {
  const programId = String(rawProgram?.id || "").trim();
  const template = programTemplates[programId];

  if (!template) {
    return null;
  }

  return {
    id: programId,
    ...template,
  };
}

function sendJson(response, statusCode, payload) {
  const body = JSON.stringify(payload);

  response.writeHead(statusCode, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  response.end(body);
}

function collectBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function serveStaticFile(request, response, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.resolve(projectRoot, `.${decodeURIComponent(safePath)}`);

  if (!filePath.startsWith(projectRoot)) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendJson(response, 404, { error: "Not found" });
      return;
    }

    const extension = path.extname(filePath);

    response.writeHead(200, {
      "Content-Type": mimeTypes[extension] || "application/octet-stream",
    });
    response.end(content);
  });
}

async function handleApi(request, response, pathname) {
  if (request.method === "OPTIONS") {
    sendJson(response, 204, {});
    return;
  }

  if (pathname === "/api/health" && request.method === "GET") {
    sendJson(response, 200, { status: "ok" });
    return;
  }

  if (pathname === "/api/programs" && request.method === "GET") {
    sendJson(response, 200, { programs: readPrograms() });
    return;
  }

  if (pathname === "/api/programs" && request.method === "POST") {
    try {
      const body = await collectBody(request);
      const program = normalizeProgram(JSON.parse(body || "{}"));

      if (!program) {
        sendJson(response, 400, { error: "Invalid program" });
        return;
      }

      const programs = readPrograms();
      const existingProgram = programs.find((item) => item.id === program.id);

      if (existingProgram) {
        sendJson(response, 200, existingProgram);
        return;
      }

      programs.push(program);
      writePrograms(programs);
      sendJson(response, 201, program);
    } catch {
      sendJson(response, 400, { error: "Invalid request" });
    }

    return;
  }

  sendJson(response, 404, { error: "Not found" });
}

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url, `http://${request.headers.host}`);

  if (pathname.startsWith("/api/")) {
    handleApi(request, response, pathname);
    return;
  }

  serveStaticFile(request, response, pathname);
});

ensureDataFile();

server.listen(port, host, () => {
  console.log(`Ordely is running at http://${host}:${port}/`);
});
