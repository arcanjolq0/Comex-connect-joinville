import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const projectRoot = process.cwd();
const standaloneRoot = resolve(projectRoot, ".next", "standalone");

if (!existsSync(standaloneRoot)) {
  throw new Error("O build standalone nao foi encontrado.");
}

function removeEnvironmentFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = join(directory, entry.name);

    if (entry.isDirectory()) {
      removeEnvironmentFiles(target);
    } else if (entry.name === ".env" || entry.name.startsWith(".env.")) {
      rmSync(target, { force: true });
    }
  }
}

removeEnvironmentFiles(standaloneRoot);

const staticSource = resolve(projectRoot, ".next", "static");
const staticTarget = resolve(standaloneRoot, ".next", "static");
cpSync(staticSource, staticTarget, { recursive: true, force: true });

const publicSource = resolve(projectRoot, "public");
if (existsSync(publicSource)) {
  cpSync(publicSource, resolve(standaloneRoot, "public"), {
    recursive: true,
    force: true,
  });
}

console.log("Standalone preparado sem arquivos .env e com assets estaticos.");
