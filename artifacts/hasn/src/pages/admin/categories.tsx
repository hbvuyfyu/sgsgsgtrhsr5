import { useState } from "react";
import { useListCategories, useCreateCategory, useUpdateCategory, useDeleteCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Loader2, Upload, ChevronDown, ChevronRight } from "lucide-react";

interface CatForm { name: string; imageUrl: string; active: boolean; featured: boolean; sortOrder: string; parentId: string; }
const emptyForm: CatForm = { name: "", imageUrl: "", active: true, featured: false, sortOrder: "0", parentId: "" };

export default function AdminCategories() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ mode: "create" | "edit"; id?: number } | null>(null);
  const [form, setForm] = useState<CatForm>(emptyForm);
  const [uploading, setUploading] = useState(false);

  const { data: catsData, isLoading } = useListCategories({}, { query: { queryKey: getListCategoriesQueryKey() } });
  const categories = Array.isArray(catsData) ? catsData : [];

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
  const create = useCreateCategory({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم الإنشاء" }); } } });
  const update = useUpdateCategory({ mutation: { onSuccess: () => { invalidate(); setDialog(null); toast({ title: "تم التحديث" }); } } });
  const del = useDeleteCategory({ mutation: { onSuccess: () => { invalidate(); toast({ title: "تم الحذف" }); } } });

  const roots = categories.filter((c: any) => !c.parentId);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "categories");
      const tok = localStorage.getItem("hasn_token");
      const res = await fetch("/api/uploads/image", { method: "POST", headers: tok ? { Authorization: `Bearer ${tok}` } : {}, body: fd });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setForm(f => ({ ...f, imageUrl: data.url }));
      toast({ title: "تم رفع الصورة" });
    } catch { toast({ title: "فشل رفع الصورة", variant: "destructive" }); }
    finally { setUploading(false); }
  };

  const openCreate = (parentId?: number) => { setForm({ ...emptyForm, parentId: parentId ? String(parentId) : "" }); setDialog({ mode: "create" }); };
  const openEdit = (c: any) => { setForm({ name: c.name, imageUrl: c.imageUrl ?? "", active: c.active, featured: c.featured, sortOrder: String(c.sortOrder), parentId: c.parentId ? String(c.parentId) : "" }); setDialog({ mode: "edit", id: c.id }); };

  const handleSubmit = () => {
    const payload = { name: form.name, imageUrl: form.imageUrl || undefined, active: form.active, featured: form.featured, sortOrder: parseInt(form.sortOrder) || 0, parentId: form.parentId ? parseInt(form.parentId) : undefined };
    if (dialog?.mode === "create") create.mutate({ data: payload });
    else if (dialog?.id) update.mutate({ id: dialog.id, data: payload });
  };

  const CategoryRow = ({ cat }: { cat: any }) => {
    const [expanded, setExpanded] = useState(true);
    const children = (cat as any).children ?? [];
    return (
      <div>
        <Card className="mb-2">
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              {children.length > 0 && (
                <button onClick={() => setExpanded(!expanded)} className="text-muted-foreground">
                  {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
              )}
              {cat.imageUrl && <img src={cat.imageUrl} alt="" className="w-10 h-10 rounded-lg object-cover" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm">{cat.name}</p>
                  {cat.featured && <Badge variant="outline" className="text-xs text-yellow-600">مميز</Badge>}
                  <Badge variant={cat.active ? "default" : "secondary"} className="text-xs">{cat.active ? "نشط" : "غير نشط"}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{cat.servicesCount ?? 0} خدمة</p>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openCreate(cat.id)} title="إضافة فرعي"><Plus className="h-3 w-3" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(cat)}><Pencil className="h-3 w-3" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => del.mutate({ id: cat.id })}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </div>
          </CardContent>
        </Card>
        {expanded && children.length > 0 && (
          <div className="pr-6">
            {children.map((child: any) => <CategoryRow key={child.id} cat={child} />)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-3xl" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة التصنيفات</h1>
        <Button onClick={() => openCreate()}><Plus className="h-4 w-4 ml-2" />إضافة تصنيف</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : roots.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground"><p>لا توجد تصنيفات</p><Button onClick={() => openCreate()} className="mt-3" variant="outline">إضافة أول تصنيف</Button></div>
      ) : (
        <div>{roots.map((cat: any) => <CategoryRow key={cat.id} cat={cat} />)}</div>
      )}

      <Dialog open={!!dialog} onOpenChange={() => setDialog(null)}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader><DialogTitle>{dialog?.mode === "create" ? "إضافة تصنيف" : "تعديل التصنيف"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2"><Label>الاسم</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} data-testid="input-name" /></div>
            <div className="space-y-2">
              <Label>الصورة</Label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-dashed rounded-lg text-sm text-muted-foreground hover:border-primary/40">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "جاري الرفع..." : "رفع صورة"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                {form.imageUrl && <img src={form.imageUrl} alt="" className="h-12 w-12 object-cover rounded-lg border" />}
              </div>
            </div>
            <div className="space-y-2">
              <Label>التصنيف الأب</Label>
              <Select value={form.parentId || "none"} onValueChange={(v) => setForm(f => ({ ...f, parentId: v === "none" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="بدون أب (رئيسي)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون (رئيسي)</SelectItem>
                  {roots.map((c: any) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>الترتيب</Label><Input type="number" value={form.sortOrder} onChange={(e) => setForm(f => ({ ...f, sortOrder: e.target.value }))} /></div>
            <div className="flex gap-6">
              <div className="flex items-center gap-2"><Switch checked={form.active} onCheckedChange={(v) => setForm(f => ({ ...f, active: v }))} /><Label>نشط</Label></div>
              <div className="flex items-center gap-2"><Switch checked={form.featured} onCheckedChange={(v) => setForm(f => ({ ...f, featured: v }))} /><Label>مميز</Label></div>
            </div>
            <Button className="w-full" onClick={handleSubmit} disabled={create.isPending || update.isPending || !form.name} data-testid="btn-save">حفظ</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
