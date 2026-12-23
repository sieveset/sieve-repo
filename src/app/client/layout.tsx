'use client';

import * as React from 'react';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import {
  LayoutDashboard,
  CreditCard,
  Briefcase,
  BarChart,
  Settings,
  User as UserIcon,
  LogOut,
  ChevronDown,
  Menu
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { signOutEverywhere } from '@/lib/session-client';
import { doc, getDoc } from 'firebase/firestore';
import { usePathname, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { JobPostingProvider } from '@/context/JobPostingContext';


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

export default function ClientDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [userName, setUserName] = React.useState('User');
  const [userInitial, setUserInitial] = React.useState('U');
  const [userPhoto, setUserPhoto] = React.useState<string | null>(null);
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  const router = useRouter();
  const { toast } = useToast();

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setUserName(userData.name || 'User');
          setUserInitial(userData.name?.[0]?.toUpperCase() || 'U');
          setUserPhoto(userData.personalDetails?.photoUrl || null);
        }
      } else {
        setUserName('User');
        setUserInitial('U');
        setUserPhoto(null);
        router.push('/login');
      }
    });

    return () => unsubscribe();
  }, [router]);
  
  const handleLogout = async () => {
    try {
      await signOutEverywhere();
      toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to log out. Please try again.' });
    }
  };

  const navItems = (
    <>
      <NavLink href="/client/dashboard" icon={LayoutDashboard} onClick={() => setIsSheetOpen(false)}>Dashboard</NavLink>
      <NavLink href="/client/manage-jobs" icon={Briefcase} onClick={() => setIsSheetOpen(false)}>Manage Jobs</NavLink>
      <NavLink href="/client/payments" icon={CreditCard} onClick={() => setIsSheetOpen(false)}>Payments</NavLink>
      <NavLink href="/client/analytics" icon={BarChart} onClick={() => setIsSheetOpen(false)}>Analytics</NavLink>
      <NavLink href="/client/settings" icon={Settings} onClick={() => setIsSheetOpen(false)}>Settings</NavLink>
    </>
  );

  return (
    <JobPostingProvider>
      <div className="min-h-screen w-full">
        <div className="hidden md:flex h-full w-[220px] lg:w-[280px] flex-col fixed inset-y-0 z-50 border-r bg-muted/40">
          <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
              <Link href="/client/dashboard" className="flex items-center gap-2 font-semibold">
                <SieveLogo />
                <span className="sr-only">Sieve</span>
              </Link>
            </div>
            <div className="flex-1 overflow-auto py-2">
              <nav className="grid items-start px-2 text-base font-medium lg:px-4">
                {navItems}
              </nav>
            </div>
            <div className="mt-auto p-4">
              <nav className="grid items-start px-2 text-base font-medium lg:px-4">
                  <NavLink href="/client/profile" icon={UserIcon}>My Profile</NavLink>
                  <NavLink icon={LogOut} onClick={handleLogout}>Logout</NavLink>
              </nav>
            </div>
          </div>
        </div>
        <div className="md:pl-[220px] lg:pl-[280px] flex flex-col">
        <header className="sticky top-0 z-50 flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6 justify-between md:justify-end">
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
                              href="/client/dashboard"
                              className="flex items-center gap-2 text-lg font-semibold mb-4"
                              onClick={() => setIsSheetOpen(false)}
                          >
                              <SieveLogo />
                              <span className="sr-only">Sieve</span>
                          </Link>
                          {navItems}
                      </nav>
                      <div className="mt-auto">
                          <nav className="grid gap-2 text-lg font-medium">
                              <NavLink href="/client/profile" icon={UserIcon} onClick={() => setIsSheetOpen(false)}>My Profile</NavLink>
                              <NavLink icon={LogOut} onClick={() => { handleLogout(); setIsSheetOpen(false); }}>Logout</NavLink>
                          </nav>
                      </div>
                  </SheetContent>
              </Sheet>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="icon" className="rounded-full">
                    <Avatar className="w-8 h-8">
                        <AvatarImage src={userPhoto || undefined} alt="User" />
                        <AvatarFallback>{userInitial}</AvatarFallback>
                      </Avatar>
                    <span className="sr-only">Toggle user menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{userName}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/client/profile')}>Profile</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/client/settings')}>Settings</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>Logout</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
            {children}
              <Toaster />
          </main>
        </div>
      </div>
    </JobPostingProvider>
  );
}
