import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListPaymentMethods, useRequestRecharge, getListPaymentMethodsQueryKey, getGetMyWalletQueryKey, getListMyTransactionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowRight, Upload, Wallet } from "lucide-react";

export default function WalletRechargePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedMethod, setSelectedMethod] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [proofImageUrl, setProofImageUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data: methodsData } = useListPaymentMethods({
    query: { queryKey: getListPaymentMethodsQueryKey() },
  });
  const methods = Array.isArray(methodsData) ? methodsData : [];

  const requestRecharge = useRequestRecharge({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMyWalletQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMyTransactionsQueryKey() });
        toast({ title: "تم إرسال طلب الشحن", description: "سيتم مراجعة طلبك وإضافة الرصيد قريباً" });
        setLocation("/wallet");
      },
      onError: (err: any) => {
        toast({ title: "خطأ", description: err?.data?.error || "فشل إرسال الطلب", variant: "destructive" });
      },
    },
  });

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "proofs");
      const tok = localStorage.getItem("hasn_token");
      const res = await fetch("/api/uploads/image", {
        method: "POST",
        headers: tok ? { Authorization: `Bearer ${tok}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setProofImageUrl(data.url);
      toast({ title: "تم رفع الصورة" });
    } catch {
      toast({ title: "فشل رفع الصورة", variant: "destructive" });
    } finally {
      setUploadingProof(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) {
      toast({ title: "خطأ", description: "يرجى اختيار طريقة الدفع", variant: "destructive" });
      return;
    }
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      toast({ title: "خطأ", description: "يرجى إدخال مبلغ صحيح", variant: "destructive" });
      return;
    }
    requestRecharge.mutate({
      data: { paymentMethodId: selectedMethod, amount: numAmount, transactionRef: transactionRef || undefined, proofImageUrl: proofImageUrl || undefined },
    });
  };

  const selectedMethodData = methods.find((m: any) => m.id === selectedMethod) as any;

  return (
    <div className="container mx-auto px-4 py-6 max-w-xl" dir="rtl">
      <div className="flex items-center gap-2 mb-6">
        <Link href="/wallet">
          <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-sm">
            <ArrowRight className="h-4 w-4" />
            المحفظة
          </button>
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium">شحن الرصيد</span>
      </div>

      <h1 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Wallet className="h-6 w-6 text-primary" />
        شحن المحفظة
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Payment method selection */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">اختر طريقة الدفع</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {methods.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">لا توجد طرق دفع متاحة حالياً</p>
            ) : (
              methods.map((method: any) => (
                <div
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedMethod === method.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                  data-testid={`card-method-${method.id}`}
                >
                  <div className="font-semibold text-sm text-foreground">{method.name}</div>
                  {method.description && <div className="text-xs text-muted-foreground mt-1">{method.description}</div>}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Payment instructions */}
        {selectedMethodData && (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-sm text-primary">تعليمات الدفع</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {selectedMethodData.accountDetails && (
                <div>
                  <Label className="text-xs text-muted-foreground">بيانات الحساب</Label>
                  <p className="text-sm font-mono font-semibold text-foreground bg-background p-2 rounded mt-1">{selectedMethodData.accountDetails}</p>
                </div>
              )}
              {selectedMethodData.instructions && (
                <div>
                  <Label className="text-xs text-muted-foreground">التعليمات</Label>
                  <p className="text-sm text-foreground mt-1 leading-relaxed">{selectedMethodData.instructions}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Separator />

        {/* Amount and proof */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">تفاصيل التحويل</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">المبلغ المحول (ر.س)</Label>
              <Input
                id="amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                data-testid="input-amount"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="ref">رقم العملية (اختياري)</Label>
              <Input
                id="ref"
                placeholder="Transaction ID"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                dir="ltr"
                data-testid="input-transaction-ref"
              />
            </div>

            <div className="space-y-2">
              <Label>صورة إثبات الدفع (اختياري)</Label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer flex items-center gap-2 px-4 py-2 border border-dashed border-border rounded-lg hover:border-primary/40 transition-colors text-sm text-muted-foreground">
                  {uploadingProof ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploadingProof ? "جاري الرفع..." : "رفع صورة"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleProofUpload} data-testid="input-proof" />
                </label>
                {proofImageUrl && (
                  <img src={proofImageUrl} alt="proof" className="h-12 w-12 object-cover rounded-lg border" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          className="w-full"
          disabled={requestRecharge.isPending || !selectedMethod || !amount}
          data-testid="btn-submit-recharge"
        >
          {requestRecharge.isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin ml-2" />جاري الإرسال...</>
          ) : (
            "أرسل طلب الشحن"
          )}
        </Button>
      </form>
    </div>
  );
}
