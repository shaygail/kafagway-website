import { Suspense } from "react";
import { EditorGate } from "@/app/admin/gate";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="shell py-16 text-brown">Opening the editor…</p>}>
      <EditorGate />
    </Suspense>
  );
}
