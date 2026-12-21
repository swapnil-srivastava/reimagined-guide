import React, { useEffect, useId, useState } from "react";
import { defineMessages, useIntl } from "react-intl";

import { supaClient } from "../../supa-client";
import { refreshLinksPage } from "../../lib/admin/refreshLinks";
import { Button, Field, Notice, inputClass } from "../booking/admin/ui";
import { MAX_FILE_BYTES, formatFileSize, safeFileName } from "../../lib/product/digital";

// On /admin/products (Figma A5): sell a product as a download, upload its
// file to the private bucket and set the licence text. A new upload becomes
// the file every existing link serves; older files are kept.

const BUCKET = "product-files";

const m = defineMessages({
  heading: { id: "products-admin-digital-heading", description: "Admin: section for download settings of a product", defaultMessage: "Download" },
  kindLabel: { id: "products-admin-digital-toggle", description: "Admin: checkbox that sells a product as a download", defaultMessage: "Sell as a download (no delivery, one per order; In stock is the number of copies left)" },
  file: { id: "products-admin-digital-file", description: "Admin: label for the uploaded file", defaultMessage: "File" },
  noFile: { id: "products-admin-digital-no-file", description: "Admin: no file uploaded yet", defaultMessage: "No file yet. Buyers can't download until you upload one." },
  current: { id: "products-admin-digital-current", description: "Admin: the file buyers get now", defaultMessage: "{name} · {size} · uploaded {date}" },
  upload: { id: "products-admin-digital-upload", description: "Admin: file input hint", defaultMessage: "Up to 50 MB. A new file replaces the old one for every buyer, also on links already sent." },
  uploading: { id: "products-admin-digital-uploading", description: "Admin: while a file uploads", defaultMessage: "Uploading…" },
  tooBig: { id: "products-admin-digital-too-big", description: "Admin: file over the limit", defaultMessage: "This file is {size}. The limit is 50 MB." },
  licence: { id: "products-admin-digital-licence", description: "Admin: licence text label", defaultMessage: "Licence (shown on the product page)" },
  licenceHint: { id: "products-admin-digital-licence-hint", description: "Admin: licence text hint", defaultMessage: "For example: personal use only, no resale." },
  save: { id: "products-admin-digital-save", description: "Admin: save download settings", defaultMessage: "Save download settings" },
  saved: { id: "products-admin-digital-saved", description: "Admin: download settings saved", defaultMessage: "Saved." },
  failed: { id: "products-admin-digital-failed", description: "Admin: saving download settings failed", defaultMessage: "That didn't work ({error})." },
});

interface FileRow {
  file_name: string;
  size_bytes: number;
  created_at: string;
}

export default function DigitalFilePanel({ productId }: { productId: string }) {
  const intl = useIntl();
  const ids = { kind: useId(), file: useId(), licence: useId() };
  const [digital, setDigital] = useState(false);
  const [licence, setLicence] = useState("");
  const [file, setFile] = useState<FileRow | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<"upload" | "save" | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: product }, { data: files }] = await Promise.all([
        supaClient.from("products").select("kind, licence_text").eq("id", productId).maybeSingle(),
        supaClient.from("product_files").select("file_name, size_bytes, created_at").eq("product_id", productId).order("created_at", { ascending: false }).limit(1),
      ]);
      setDigital(product?.kind === "digital");
      setLicence(product?.licence_text ?? "");
      setFile(files?.[0] ?? null);
      setLoaded(true);
    })();
  }, [productId]);

  const fail = (error: string) => setNotice({ tone: "danger", text: intl.formatMessage(m.failed, { error }) });

  const save = async () => {
    setBusy("save");
    setNotice(null);
    const { error } = await supaClient
      .from("products")
      .update({ kind: digital ? "digital" : "physical", licence_text: licence.trim() || null })
      .eq("id", productId);
    setBusy(null);
    if (error) fail(error.message);
    else {
      setNotice({ tone: "success", text: intl.formatMessage(m.saved) });
      refreshLinksPage();
    }
  };

  const upload = async (picked: File | undefined) => {
    if (!picked) return;
    setNotice(null);
    if (picked.size > MAX_FILE_BYTES) {
      setNotice({ tone: "danger", text: intl.formatMessage(m.tooBig, { size: formatFileSize(picked.size) }) });
      return;
    }
    setBusy("upload");
    const path = `${productId}/${Date.now()}-${safeFileName(picked.name)}`;
    const { error: uploadError } = await supaClient.storage.from(BUCKET).upload(path, picked, {
      contentType: picked.type || "application/octet-stream",
      upsert: false,
    });
    if (uploadError) {
      setBusy(null);
      return fail(uploadError.message);
    }
    const row = { product_id: productId, storage_path: path, file_name: picked.name, size_bytes: picked.size, content_type: picked.type || null };
    const { data, error } = await supaClient.from("product_files").insert(row).select("file_name, size_bytes, created_at").single();
    if (error) {
      setBusy(null);
      return fail(error.message);
    }
    const ext = picked.name.includes(".") ? picked.name.split(".").pop()!.toUpperCase().slice(0, 10) : null;
    await supaClient.from("products").update({ file_format: ext, file_size_bytes: picked.size }).eq("id", productId);
    setFile(data);
    setBusy(null);
    refreshLinksPage();
    setNotice({ tone: "success", text: intl.formatMessage(m.saved) });
  };

  if (!loaded) return null;

  return (
    <fieldset className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-col gap-4">
      <legend className="text-sm font-semibold">{intl.formatMessage(m.heading)}</legend>
      <label htmlFor={ids.kind} className="flex items-start gap-3 cursor-pointer">
        <input id={ids.kind} type="checkbox" checked={digital} onChange={(e) => setDigital(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--accent-ink)]" />
        <span>{intl.formatMessage(m.kindLabel)}</span>
      </label>

      {digital && (
        <>
          <Field label={intl.formatMessage(m.file)} htmlFor={ids.file} hint={intl.formatMessage(m.upload)}>
            <p className="text-sm text-[var(--text-muted)]">
              {file
                ? intl.formatMessage(m.current, {
                    name: file.file_name,
                    size: formatFileSize(file.size_bytes),
                    date: new Date(file.created_at).toLocaleDateString(intl.locale),
                  })
                : intl.formatMessage(m.noFile)}
            </p>
            <input
              id={ids.file}
              type="file"
              disabled={busy !== null}
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
              className={inputClass}
            />
            {busy === "upload" && <p role="status" className="text-sm">{intl.formatMessage(m.uploading)}</p>}
          </Field>
          <Field label={intl.formatMessage(m.licence)} htmlFor={ids.licence} hint={intl.formatMessage(m.licenceHint)}>
            <textarea id={ids.licence} value={licence} maxLength={1000} rows={3} onChange={(e) => setLicence(e.target.value)} className={inputClass} />
          </Field>
        </>
      )}

      <div>
        <Button variant="primary" onClick={save} disabled={busy !== null}>
          {intl.formatMessage(m.save)}
        </Button>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
    </fieldset>
  );
}
