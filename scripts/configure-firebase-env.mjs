import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
const rl = readline.createInterface({ input: stdin, output: stdout });

function parseEnv(contents) {
  const values = new Map();
  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      try {
        value = JSON.parse(value);
      } catch {
        value = value.slice(1, -1);
      }
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    values.set(match[1], value);
  }
  return values;
}

async function ask(label, defaultValue = "") {
  const suffix = defaultValue ? ` [${defaultValue}]` : "";
  const answer = (await rl.question(`${label}${suffix}: `)).trim();
  return answer || defaultValue;
}

function writeEnv(values) {
  const managedKeys = new Set([
    "NEXT_PUBLIC_FIREBASE_API_KEY",
    "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_FIREBASE_APP_ID",
    "FIREBASE_PROJECT_ID",
    "GOOGLE_APPLICATION_CREDENTIALS",
    "NEXT_PUBLIC_SITE_URL",
    "NEXT_PUBLIC_DEMO_CATALOG",
    "ALLOW_DEMO_TOOLS",
    "SESSION_SECRET",
    "PLATFORM_ADMIN_EMAILS",
    "PLATFORM_ORGANIZER_EMAILS",
  ]);
  const obsoleteKeys =
    /^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_ANON_KEY|SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|RESEND_FROM_EMAIL)$/;
  const existing = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, "utf8")
    : "";
  const preserved = existing
    .split(/\r?\n/)
    .filter((line) => {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
      if (!match) return true;
      return !managedKeys.has(match[1]) && !obsoleteKeys.test(match[1]);
    })
    .filter((line, index, list) => line.length > 0 || index < list.length - 1);
  const managed = [...managedKeys].map(
    (key) => `${key}=${JSON.stringify(values.get(key) ?? "")}`
  );
  const content = [...preserved, ...(preserved.length ? [""] : []), ...managed, ""]
    .join("\n");
  const temporaryPath = `${envPath}.tmp`;
  fs.writeFileSync(temporaryPath, content, { encoding: "utf8", mode: 0o600 });
  fs.renameSync(temporaryPath, envPath);
}

try {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Hãy chạy npm run setup:firebase trực tiếp trong PowerShell.");
  }
  const values = fs.existsSync(envPath)
    ? parseEnv(fs.readFileSync(envPath, "utf8"))
    : new Map();
  stdout.write(
    "Lấy Firebase Web app config trong Project settings > General.\n" +
      "Service account JSON chỉ được chọn bằng đường dẫn; nội dung key không được in hoặc sao chép vào .env.local.\n\n"
  );

  const apiKey = await ask(
    "Firebase Web API key",
    values.get("NEXT_PUBLIC_FIREBASE_API_KEY") ?? ""
  );
  const authDomain = await ask(
    "Firebase Auth domain (ví dụ project-id.firebaseapp.com)",
    values.get("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN") ?? ""
  );
  const projectId = await ask(
    "Firebase Project ID",
    values.get("FIREBASE_PROJECT_ID") ??
      values.get("NEXT_PUBLIC_FIREBASE_PROJECT_ID") ??
      ""
  );
  const appId = await ask(
    "Firebase Web App ID",
    values.get("NEXT_PUBLIC_FIREBASE_APP_ID") ?? ""
  );
  const rawCredentialPathInput = await ask(
    "Đường dẫn file service-account JSON (Firebase Console > Service accounts)",
    values.get("GOOGLE_APPLICATION_CREDENTIALS") ?? ""
  );
  const credentialPathInput = rawCredentialPathInput
    .replace(/^(['"])(.*)\1$/, "$2")
    .trim();
  if (!credentialPathInput) {
    throw new Error("Cần nhập đường dẫn tới service-account JSON.");
  }
  const credentialPath = path.resolve(credentialPathInput);
  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error("Firebase Web app config không được để trống.");
  }
  if (!fs.existsSync(credentialPath)) {
    throw new Error("Không tìm thấy file service-account JSON tại đường dẫn đã nhập.");
  }
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(fs.readFileSync(credentialPath, "utf8"));
  } catch {
    throw new Error("File service-account không phải JSON hợp lệ.");
  }
  if (
    !serviceAccount.client_email ||
    !serviceAccount.private_key ||
    serviceAccount.project_id !== projectId
  ) {
    throw new Error(
      "Service account cần có client_email/private_key và thuộc đúng Firebase Project ID."
    );
  }

  const siteUrl = (
    await ask(
      "URL website local",
      values.get("NEXT_PUBLIC_SITE_URL") || "http://localhost:3001"
    )
  ).trim();
  try {
    const parsedUrl = new URL(siteUrl);
    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      (parsedUrl.protocol === "http:" &&
        !["localhost", "127.0.0.1"].includes(parsedUrl.hostname))
    ) {
      throw new Error();
    }
  } catch {
    throw new Error("URL website phải dùng HTTPS (ngoại trừ localhost).");
  }

  const adminEmails = (
    await ask(
      "Email Admin được cấp quyền",
      values.get("PLATFORM_ADMIN_EMAILS") ?? ""
    )
  ).toLowerCase();
  const normalizedAdminEmails = adminEmails
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (
    normalizedAdminEmails.length === 0 ||
    normalizedAdminEmails.some(
      (email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    )
  ) {
    throw new Error("Nhập ít nhất một email Admin hợp lệ.");
  }
  const organizerEmails = (
    await ask(
      "Email BTC được cấp quyền (có thể để trống)",
      values.get("PLATFORM_ORGANIZER_EMAILS") ?? ""
    )
  )
    .toLowerCase()
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
  if (organizerEmails.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    throw new Error("Danh sách email BTC có địa chỉ không hợp lệ.");
  }

  values.set("NEXT_PUBLIC_FIREBASE_API_KEY", apiKey);
  values.set("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", authDomain);
  values.set("NEXT_PUBLIC_FIREBASE_PROJECT_ID", projectId);
  values.set("NEXT_PUBLIC_FIREBASE_APP_ID", appId);
  values.set("FIREBASE_PROJECT_ID", projectId);
  values.set("GOOGLE_APPLICATION_CREDENTIALS", credentialPath.replace(/\\/g, "/"));
  values.set("NEXT_PUBLIC_SITE_URL", siteUrl.replace(/\/$/, ""));
  values.set("NEXT_PUBLIC_DEMO_CATALOG", "false");
  values.set("ALLOW_DEMO_TOOLS", "false");
  values.set(
    "SESSION_SECRET",
    values.get("SESSION_SECRET") || crypto.randomBytes(48).toString("base64url")
  );
  values.set("PLATFORM_ADMIN_EMAILS", normalizedAdminEmails.join(","));
  values.set("PLATFORM_ORGANIZER_EMAILS", organizerEmails.join(","));

  writeEnv(values);
  stdout.write(
    "\nĐã lưu cấu hình Firebase vào .env.local; private key vẫn nằm trong file service-account gốc.\n" +
      "Không commit hoặc tải file service-account lên website. Khởi động lại ứng dụng để nạp cấu hình.\n"
  );
} finally {
  rl.close();
}
