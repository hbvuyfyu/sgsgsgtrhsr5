import { Link, useLocation } from "wouter";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Home, ShoppingBag, Wallet, ClipboardList, LogIn, LogOut,
  Menu, Shield, Phone
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  adminOnly?: boolean;
  authOnly?: boolean;
}

const navItems: NavItem[] = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/services", label: "الخدمات", icon: ShoppingBag },
  { href: "/orders", label: "طلباتي", icon: ClipboardList, authOnly: true },
  { href: "/wallet", label: "المحفظة", icon: Wallet, authOnly: true },
  { href: "/admin", label: "الإدارة", icon: Shield, adminOnly: true },
];

function NavLinks({ onClick }: { onClick?: () => void }) {
  const [location] = useLocation();
  const { user } = useAuth();

  return (
    <nav className="flex flex-col gap-1 md:flex-row md:items-center md:gap-1">
      {navItems.map((item) => {
        if (item.adminOnly && user?.role !== "super_admin" && user?.role !== "admin") return null;
        if (item.authOnly && !user) return null;
        const Icon = item.icon;
        const active = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            data-testid={`nav-${item.href.replace("/", "") || "home"}`}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-foreground/80 hover:bg-secondary hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logoutUser, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logoutUser();
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary" data-testid="logo">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-primary-foreground text-sm font-black">H</div>
            <span className="hidden sm:inline">HASN</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-2 flex-1 justify-center">
            <NavLinks />
          </div>

          {/* Auth actions */}
          <div className="flex items-center gap-2">
            {!isLoading && (
              <>
                {user ? (
                  <div className="flex items-center gap-2">
                    <div className="hidden sm:flex flex-col text-right">
                      <span className="text-xs font-semibold text-foreground">{user.name}</span>
                      <span className="text-xs text-muted-foreground">{user.walletBalance?.toFixed(2)} ر.س</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="btn-logout" className="text-muted-foreground hover:text-destructive">
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <Link href="/login">
                    <Button size="sm" data-testid="btn-login">
                      <LogIn className="h-4 w-4 ml-1" />
                      دخول
                    </Button>
                  </Link>
                )}
              </>
            )}

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" data-testid="btn-mobile-menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72" dir="rtl">
                <div className="flex flex-col gap-4 mt-4">
                  {user && (
                    <div className="p-3 bg-secondary rounded-lg">
                      <div className="font-semibold text-foreground">{user.name}</div>
                      <div className="text-sm text-muted-foreground">{user.phone}</div>
                      <div className="text-sm font-medium text-primary mt-1">الرصيد: {user.walletBalance?.toFixed(2)} ر.س</div>
                    </div>
                  )}
                  <NavLinks onClick={() => setMobileOpen(false)} />
                  <Separator />
                  {user ? (
                    <Button variant="ghost" className="justify-start text-destructive" onClick={() => { handleLogout(); setMobileOpen(false); }}>
                      <LogOut className="h-4 w-4 ml-2" />
                      تسجيل الخروج
                    </Button>
                  ) : (
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full">
                        <LogIn className="h-4 w-4 ml-2" />
                        تسجيل الدخول
                      </Button>
                    </Link>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card mt-auto">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-right">
            <div>
              <div className="flex items-center gap-2 font-bold text-lg text-primary mb-3">
                <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center text-primary-foreground text-xs font-black">H</div>
                HASN
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                منصة متكاملة لشراء الخدمات الرقمية وشحن الألعاب والتطبيقات بسهولة وأمان.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3">روابط سريعة</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/" className="hover:text-primary transition-colors">الرئيسية</Link></li>
                <li><Link href="/services" className="hover:text-primary transition-colors">الخدمات</Link></li>
                <li><Link href="/wallet" className="hover:text-primary transition-colors">المحفظة</Link></li>
                <li><Link href="/orders" className="hover:text-primary transition-colors">طلباتي</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-3">تواصل معنا</h3>
              <div className="flex gap-3 flex-wrap">
                <a href="https://wa.me/0997821765" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-green-600 transition-colors">
                  <Phone className="h-4 w-4" />
                  واتساب
                </a>
              </div>
            </div>
          </div>
          <Separator className="my-6" />
          <div className="text-center text-xs text-muted-foreground">
            جميع الحقوق محفوظة &copy; {new Date().getFullYear()} HASN
          </div>
        </div>
      </footer>

      {/* WhatsApp FAB */}
      <a
        href="https://wa.me/0997821765"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="fab-whatsapp"
        className="fixed bottom-6 left-6 z-50 w-14 h-14 bg-green-500 hover:bg-green-600 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110"
        title="تواصل عبر واتساب"
      >
        <svg viewBox="0 0 24 24" className="w-7 h-7 fill-current">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </div>
  );
}
