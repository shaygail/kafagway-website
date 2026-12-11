import { connection } from "next/server";
import { hasSession, passwordConfigured, savesWillLast } from "@/lib/admin";
import { hasSharedDatabase } from "@/lib/db";
import { loadEditor } from "@/lib/site-store";
import { Editor } from "@/app/admin/editor";
import { Login } from "@/app/admin/login";

export async function EditorGate() {
  await connection();
  if (!(await hasSession())) {
    return (
      <Login
        configured={passwordConfigured()}
        development={process.env.NODE_ENV !== "production"}
        database={hasSharedDatabase()}
      />
    );
  }
  let data: Awaited<ReturnType<typeof loadEditor>> | null = null;
  try {
    data = await loadEditor();
  } catch {
    data = null;
  }
  if (!data) {
    return (
      <p className="shell py-16 text-brown">
        The clinic database could not be opened. The public site is still using its published pages.
      </p>
    );
  }
  return (
    <Editor
      initial={data.document}
      hoursShared={data.hoursShared}
      photos={data.photos}
      videos={data.videos}
      durable={savesWillLast()}
    />
  );
}
