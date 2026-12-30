import { statSync } from "node:fs";
import path from "node:path";
import { isEmbeddedDatabase } from "@/db";
import { getWorkspace } from "@/lib/workspace";
import { WorkspaceApp } from "@/components/workspace-app";

export const dynamic = "force-dynamic";

const ARCHIVE = "downloads/sever-windows.zip";

/** Архив для ПК есть только на сервере разработки — в самой локальной версии его нет. */
function archiveSize() {
  try {
    return `${Math.round(statSync(path.join(process.cwd(), "public", ARCHIVE)).size / 1024 / 1024)} МБ`;
  } catch {
    return "";
  }
}

export default async function HomePage() {
  const data = await getWorkspace();
  const size = archiveSize();
  return <WorkspaceApp initialData={data} install={{ downloadUrl: size ? `/${ARCHIVE}` : null, downloadSize: size, embedded: isEmbeddedDatabase() }} />;
}
