'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, X, LogOut, Loader2, ArrowRight } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { onAuthStateChanged, User } from 'firebase/auth';
import { signOutEverywhere } from '@/lib/session-client';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import React from 'react';

const navLinks = [
  { href: '/why-sieve', label: 'Why Sieve?' },
  { href: '/clients', label: 'For Clients' },
  { href: '/professionals', label: 'For Professionals' },
  { href: '/reviewers', label: 'For Reviewers' },
  { href: '/blog', label: 'Market Insight' },
  { href: '/contact', label: 'Contact Us' },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserData(userDoc.data());
        }
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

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
  
  const dashboardPath = React.useMemo(() => {
      if (!userData) return '';
      return userData.userType === 'candidate' ? 'professional' : userData.userType;
  }, [userData]);

  const NavLink = ({ href, label }: { href: string, label: string }) => (
    <Link
      href={href}
      className={cn(
        "text-sm font-medium transition-colors rounded-md px-3 py-2 text-foreground/70 hover:text-primary",
        pathname === href && "text-primary font-bold"
      )}
      onClick={() => setIsMenuOpen(false)}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center">
          <SieveLogo width={112} height={26} />
        </Link>

        <nav className="hidden md:flex items-center gap-2 font-body">
          {navLinks.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-4">
            {loading ? (
                <div className="flex items-center gap-2">
                    <div className="h-8 w-20 bg-muted rounded-md animate-pulse" />
                </div>
            ) : user && userData ? (
                <>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="secondary" size="icon" className="rounded-full overflow-hidden border border-border shadow-sm">
                                <Avatar className="w-8 h-8">
                                    <AvatarImage src={userData?.personalDetails?.photoUrl || undefined} alt={userData.name} />
                                    <AvatarFallback className="bg-muted text-muted-foreground">{userData?.name?.[0] || 'U'}</AvatarFallback>
                                </Avatar>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel className="font-headline">{userData?.name}</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => router.push(`/${dashboardPath}/dashboard`)}>Dashboard</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => router.push(`/${dashboardPath}/profile`)}>Profile</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                                <LogOut className="mr-2 h-4 w-4" />
                                <span>Logout</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </>
            ) : (
                <>
                    <Button variant="ghost" asChild className="font-medium">
                        <Link href="/login">Log In</Link>
                    </Button>
                    <Button asChild className="shadow-lg shadow-primary/20 font-bold group">
                        <Link href="/signup?role=client">
                            Start Hiring <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                    </Button>
                </>
            )}
        </div>

        <div className="md:hidden">
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Open menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full bg-background">
              <div className="flex justify-between items-center mb-8 border-b pb-4">
                 <Link href="/" onClick={() => setIsMenuOpen(false)}>
                    <SieveLogo width={112} height={26} />
                </Link>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <X className="h-6 w-6" />
                    <span className="sr-only">Close menu</span>
                  </Button>
                </SheetTrigger>
              </div>
              <nav className="flex flex-col gap-4 text-lg font-body">
                {navLinks.map((link) => (
                  <NavLink key={link.href} {...link} />
                ))}
              </nav>
              <div className="mt-8 border-t pt-6">
                {loading ? (
                    <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : user && userData ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                       <Avatar>
                          <AvatarImage src={userData?.personalDetails?.photoUrl || undefined} alt={userData.name} />
                          <AvatarFallback>{userData?.name?.[0] || 'U'}</AvatarFallback>
                       </Avatar>
                       <div>
                         <p className="font-bold text-sm truncate max-w-[200px]">{userData.name}</p>
                         <p className="text-xs text-muted-foreground truncate max-w-[200px]">{user.email}</p>
                       </div>
                    </div>
                    <Button className="w-full" asChild onClick={() => setIsMenuOpen(false)}><Link href={`/${dashboardPath}/dashboard`}>Go to Dashboard</Link></Button>
                    <Button variant="outline" className="w-full" onClick={() => { handleLogout(); setIsMenuOpen(false); }}><LogOut className="mr-2 h-4 w-4"/> Logout</Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                      <Button variant="outline" asChild onClick={() => setIsMenuOpen(false)}><Link href="/login">Log In</Link></Button>
                      <Button asChild onClick={() => setIsMenuOpen(false)}><Link href="/signup?role=client">Start Hiring</Link></Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
