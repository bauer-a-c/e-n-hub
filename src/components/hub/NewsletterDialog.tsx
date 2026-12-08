import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { emptyNewsletter, newsletterCategories, newsletterStatusOptions, newsletterStatusSelectOptions, validateNewsletter, wordCount, type NewsletterDraft, type NewsletterItem } from "@/lib/newsletter";
import { Field, OptionSelect } from "@/components/hub/Fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function NewsletterDialog({ item, issueId, responsible, readOnly = false, admin = false, onClose }: { item: NewsletterItem | null; issueId: string; responsible: string; readOnly?: boolean; admin?: boolean; onClose: () => void }) {
  const [form, setForm] = useState<NewsletterDraft>(item ? Object.fromEntries(Object.keys(emptyNewsletter).map((key) => [key, item[key as keyof NewsletterDraft]])) as NewsletterDraft : { ...emptyNewsletter });
  const [busy, setBusy] = useState(false); const qc = useQueryClient();
  const set = (key: keyof NewsletterDraft, value: string | null) => setForm((f) => ({ ...f, [key]: value }));
  const text = (key: keyof NewsletterDraft, label: string, type = "text") => <Input aria-label={label} type={type} value={form[key] ?? ""} onChange={(e) => set(key, e.target.value || (["date", "time"].includes(type) ? null : ""))} />;
  async function save() {
    const error = validateNewsletter(form); if (error) return void toast.error(error);
    setBusy(true);
    const payload = { ...form, title: form.title.trim(), comments: form.comments ?? "", location: form.location ?? "", additional_info: form.additional_info ?? "", teaser_text: form.teaser_text ?? "", target_url: form.target_url.trim(), graphic_path_or_note: form.graphic_status === "JA" ? form.graphic_path_or_note.trim() : "" };
    const result = item ? await supabase.from("newsletter_items").update(payload).eq("id", item.id).select("id").single() : await supabase.from("newsletter_items").insert({ ...payload, issue_id: issueId }).select("id").single();
    setBusy(false); if (result.error) return void toast.error("Der Beitrag konnte nicht gespeichert werden: " + result.error.message);
    await qc.invalidateQueries({ queryKey: ["newsletter"] }); toast.success("Newsletterbeitrag gespeichert."); onClose();
  }
  return <Dialog open onOpenChange={(open) => !open && onClose()}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto"><DialogHeader><DialogTitle>{readOnly ? "Newsletterbeitrag" : item ? "Newsletterbeitrag bearbeiten" : "Newsletter-Eintrag erstellen"}</DialogTitle><DialogDescription>Verantwortliche Person: {responsible || "–"}</DialogDescription></DialogHeader>
    <fieldset disabled={readOnly || busy} className="grid grid-cols-2 gap-4">
      <div className="col-span-2"><Field label="Status" required><OptionSelect value={form.status} options={newsletterStatusSelectOptions(newsletterStatusOptions(admin || form.status === "Angelegt"), admin)} onChange={(v) => set("status", v)} /></Field></div>
      <div className="col-span-2"><Field label="Titel / Veranstaltung" required>{text("title", "Titel / Veranstaltung")}</Field></div>
      <div className="col-span-2"><Field label="Kategorie" required><OptionSelect value={form.category} options={newsletterCategories} onChange={(v) => set("category", v)} /></Field></div>
      <Field label="Startdatum (optional)">{text("start_date", "Startdatum", "date")}</Field><Field label="Enddatum (optional)">{text("end_date", "Enddatum", "date")}</Field>
      <Field label="Startzeit">{text("start_time", "Startzeit", "time")}</Field><Field label="Endzeit (optional)">{text("end_time", "Endzeit", "time")}</Field>
      <div className="col-span-2"><Field label="Ort" hint="Einrichtung, Straße, Ort, PLZ">{text("location", "Ort")}</Field></div>
      <div className="col-span-2"><Field label="Zusatzinfo (optional)" hint="Anzahl der Workshoptage oder Name der Workshopreihe">{text("additional_info", "Zusatzinfo")}</Field></div>
      <div className="col-span-2"><Field label="Teasertext (30–60 Wörter)" required><Textarea aria-label="Teasertext" rows={5} value={form.teaser_text} onChange={(e) => set("teaser_text", e.target.value)} /><p className={wordCount(form.teaser_text) >= 30 && wordCount(form.teaser_text) <= 60 ? "text-xs text-muted-foreground" : "text-xs text-primary"}>{wordCount(form.teaser_text)} Wörter · Richtwert: 30–60</p></Field></div>
      <div className="col-span-2"><Field label="Ziellink" required>{text("target_url", "Ziellink", "url")}</Field></div>
      <Field label="Grafik vorhanden?" required><OptionSelect value={form.graphic_status} options={[{ value: "JA", label: "Ja" }, { value: "NEIN", label: "Nein" }, { value: "BEANTRAGT", label: "Beantragt" }]} onChange={(v) => setForm((f) => ({ ...f, graphic_status: v, graphic_path_or_note: v === "JA" ? f.graphic_path_or_note : "" }))} /></Field>
      {form.graphic_status === "JA" && <Field label="Pfad zur Grafik">{text("graphic_path_or_note", "Pfad zur Grafik", "url")}</Field>}
      <div className="col-span-2"><Field label="Kommentare"><Textarea aria-label="Kommentare" value={form.comments} onChange={(e) => set("comments", e.target.value)} /></Field></div>
    </fieldset><DialogFooter><Button variant="outline" onClick={onClose}>{readOnly ? "Schließen" : "Abbrechen"}</Button>{!readOnly && <Button disabled={busy} onClick={save}>{busy ? "Speichert …" : "Speichern"}</Button>}</DialogFooter>
  </DialogContent></Dialog>;
}