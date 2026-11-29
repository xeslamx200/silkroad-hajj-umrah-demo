"use client";
import { PackageEditor } from "@/components/admin/package-editor";
import { RequirePerm } from "@/components/admin/common";

export default function NewPackagePage() {
  return (
    <RequirePerm perm="packages.manage">
      <PackageEditor />
    </RequirePerm>
  );
}
