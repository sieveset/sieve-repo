
'use client';

import * as React from 'react';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  CreditCard,
  LogOut,
  Menu,
  User as UserIcon,
  Tags,
  Database,
  Bot,
  TrendingUp,
  FileText,
  BookOpen,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { usePathname, useRouter } from 'next/navigation';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { signOutEverywhere } from '@/lib/session-client';

const NavLink = ({ href, icon: Icon, children, onClick }: { href?: string, icon: React.ElementType, children: React.ReactNode, onClick?: () => void }) => {
  const pathname = usePathname();
  const isActive = href && pathname.startsWith(href);
  
  const content = (
    <span
      onClick={onClick}
      className={cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary cursor-pointer",
          isActive && "bg-muted text-primary"
      )}
    >
      <Icon className="h-5 w-5" />
      {children}
    </span>
  );

  return href ? <Link href={href} onClick={onClick}>{content}</Link> : content;
}

/** The console's navigation and frame. The server layout has already checked that the user is an admin. */
export function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const [clientSignedIn, setClientSignedIn] = React.useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // Not a permission check. The legacy console pages read Firestore from the browser, so until issue
  // 28 they also need the client SDK signed in.
  React.useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setClientSignedIn(currentUser !== null);
        if (currentUser === null) router.push('/admin/login');
      }),
    [router],
  );

  if (!clientSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await signOutEverywhere();
      window.location.assign('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to log out. Please try again.' });
    }
  };


  const navItems = (
    <>
      <NavLink href="/admin/dashboard" icon={LayoutDashboard} onClick={() => setIsSheetOpen(false)}>Dashboard</NavLink>
      <NavLink href="/admin/users" icon={Users} onClick={() => setIsSheetOpen(false)}>Users</NavLink>
      <NavLink href="/admin/jobs" icon={Briefcase} onClick={() => setIsSheetOpen(false)}>Jobs</NavLink>
      <NavLink href="/admin/categories" icon={Tags} onClick={() => setIsSheetOpen(false)}>Categories</NavLink>
      <NavLink href="/admin/payments" icon={CreditCard} onClick={() => setIsSheetOpen(false)}>Payments</NavLink>
      <NavLink href="/admin/blog" icon={BookOpen} onClick={() => setIsSheetOpen(false)}>Market Insights</NavLink>
      <NavLink href="/admin/content" icon={FileText} onClick={() => setIsSheetOpen(false)}>Content</NavLink>
      <NavLink href="/admin/ai-reviewer" icon={Bot} onClick={() => setIsSheetOpen(false)}>AI Reviewer</NavLink>
      <NavLink href="/admin/reviewers-reliability" icon={TrendingUp} onClick={() => setIsSheetOpen(false)}>Reviewers' Reliability</NavLink>
    </>
  );

  return (
    <div className="min-h-screen w-full">
      <div className="hidden md:flex h-full w-[220px] lg:w-[280px] flex-col fixed inset-y-0 z-50 border-r bg-muted/40">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
            <Link href="/admin/dashboard" className="flex items-center gap-2 font-semibold">
              <SieveLogo />
              <span className="">Admin</span>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-2">
            <nav className="grid items-start px-2 text-base font-medium lg:px-4">
              {navItems}
            </nav>
          </div>
           <div className="mt-auto p-4">
             <nav className="grid items-start px-2 text-base font-medium lg:px-4">
                <NavLink icon={LogOut} onClick={handleLogout}>Logout</NavLink>
            </nav>
          </div>
        </div>
      </div>
      <div className="md:pl-[220px] lg:pl-[280px] flex flex-col">
       <header className="sticky top-0 flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6 justify-between md:justify-end">
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetTrigger asChild>
                    <Button
                    variant="outline"
                    size="icon"
                    className="shrink-0 md:hidden"
                    >
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Toggle navigation menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="flex flex-col">
                    <SheetTitle className="sr-only">Mobile Menu</SheetTitle>
                    <nav className="grid gap-2 text-lg font-medium">
                        <Link
                            href="/admin/dashboard"
                            className="flex items-center gap-2 text-lg font-semibold mb-4"
                            onClick={() => setIsSheetOpen(false)}
                        >
                            <SieveLogo />
                            <span className="">Admin</span>
                        </Link>
                        {navItems}
                    </nav>
                     <div className="mt-auto">
                        <nav className="grid gap-2 text-lg font-medium">
                             <NavLink icon={LogOut} onClick={() => { handleLogout(); setIsSheetOpen(false); }}>Logout</NavLink>
                        </nav>
                     </div>
                </SheetContent>
            </Sheet>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="icon" className="rounded-full">
                <div className="flex justify-center items-center h-full w-full">
                  <SieveLogo className="h-4" />
                </div>
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Admin Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          {children}
          <Toaster />
        </main>
      </div>
    </div>
  );
}
