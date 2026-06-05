import { Link, useLocation } from "wouter";
import { useGetMyWallet, useListMyTransactions, getGetMyWalletQueryKey, getListMyTransactionsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, ArrowUpCircle, ArrowDownCircle, PlusCircle } from "lucide-react";

export default function WalletPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data: wallet, isLoading: walletLoading } = useGetMyWallet({
    query: { queryKey: getGetMyWalletQueryKey() },
  });

  const { data: txData, isLoading: txLoading } = useListMyTransactions(
    { page: 1, limit: 20 },
    { query: { queryKey: getListMyTransactionsQueryKey({ page: 1, limit: 20 }) } }
  );

  const transactions = (txData as any)?.transactions ?? [];
  const w = wallet as any;

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl" dir="rtl">
      <h1 className="text-2xl font-bold text-foreground mb-6">محفظتي</h1>

      {/* Balance card */}
      <Card className="mb-6 bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-foreground/80 text-sm mb-1">الرصيد الحالي</p>
              {walletLoading ? (
                <Skeleton className="h-10 w-32 bg-white/20" />
              ) : (
                <p className="text-4xl font-black" data-testid="text-balance">
                  {w?.balance?.toFixed(2) ?? "0.00"} <span className="text-2xl font-bold">ر.س</span>
                </p>
              )}
            </div>
            <Wallet className="h-12 w-12 text-primary-foreground/30" />
          </div>
          <div className="mt-4">
            <Link href="/wallet/recharge">
              <Button variant="secondary" className="w-full sm:w-auto bg-white text-primary hover:bg-white/90" data-testid="btn-recharge">
                <PlusCircle className="h-4 w-4 ml-2" />
                شحن المحفظة
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">سجل المعاملات</CardTitle>
        </CardHeader>
        <CardContent>
          {txLoading ? (
            <div className="space-y-3">
              {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Wallet className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">لا توجد معاملات بعد</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx: any) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  data-testid={`row-tx-${tx.id}`}
                >
                  <div className="flex items-center gap-3">
                    {tx.type === "credit" ? (
                      <ArrowUpCircle className="h-8 w-8 text-green-500 shrink-0" />
                    ) : (
                      <ArrowDownCircle className="h-8 w-8 text-red-500 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </div>
                  <div className={`font-bold text-base ${tx.type === "credit" ? "text-green-600" : "text-red-600"}`}>
                    {tx.type === "credit" ? "+" : "-"}{tx.amount?.toFixed(2)} ر.س
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
