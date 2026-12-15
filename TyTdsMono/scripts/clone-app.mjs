import fs from "node:fs";
import path from "node:path";

const [, , sourceApp, targetApp] = process.argv;

if (!sourceApp || !targetApp) {
  console.log("用法: pnpm clone-app TrustSpaceWeb new-app-name");
  process.exit(1);
}

const root = process.cwd();

const sourceDir = path.join(root, "apps", sourceApp);
const targetDir = path.join(root, "apps", targetApp);

if (!fs.existsSync(sourceDir)) {
  throw new Error(`源项目不存在: ${sourceApp}`);
}

if (fs.existsSync(targetDir)) {
  throw new Error(`目标项目已存在: ${targetApp}`);
}

console.log("📦 开始复制...");

fs.cpSync(sourceDir, targetDir, {
  recursive: true,
});

function walk(dir) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);

    if (fs.statSync(fullPath).isDirectory()) {
      if (["node_modules", "dist", ".turbo"].includes(file)) {
        fs.rmSync(fullPath, {
          recursive: true,
          force: true,
        });
        continue;
      }

      walk(fullPath);
      continue;
    }

    if (/\.(json|ts|js|tsx|jsx|vue|md)$/.test(file)) {
      try {
        let content = fs.readFileSync(fullPath, "utf8");

        content = content.replaceAll(sourceApp, targetApp);

        fs.writeFileSync(fullPath, content);
      } catch {}
    }
  }
}

walk(targetDir);

const packageJsonPath = path.join(targetDir, "package.json");

if (fs.existsSync(packageJsonPath)) {
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));

  pkg.name = targetApp;

  fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2));
}

console.log("✅ 创建成功");
console.log(`📁 ${sourceApp}`);
console.log(`➡️ ${targetApp}`);
