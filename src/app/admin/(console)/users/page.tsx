'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, MoreHorizontal, User, Briefcase, Star, Users, Loader2, Check, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { collection, onSnapshot, doc, updateDoc, deleteDoc, writeBatch, query, where } from 'firebase/firestore';
import { TruncatedPagination } from '@/components/admin/truncated-pagination';
import { db, auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Link from 'next/link';
import type { ReviewerAdmissionDecision } from '@sieve/core/users';
import { decideReviewerAdmission } from '@/app/actions/users';
import { storedDate, storedText } from '../stored-values';

interface UserData {
  id: string;
  name: string;
  email: string;
  userType: 'client' | 'candidate' | 'reviewer';
  status: 'Active' | 'Suspended' | 'Pending';
  joined: string;
  photoUrl?: string;
  totalJoined?: number;
  totalCompleted?: number;
  consensusHits?: number;
}

const StatCard = ({ title, value, icon: Icon }: { title: string, value: string, icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-5 w-5 text-primary" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);


const ADMISSION_EMAIL_PROBLEMS = {
  'no-address': 'the account has no email address',
  'unverified-address': "their email address isn't verified",
  rejected: 'the email service refused it',
  'not-delivered': "the email service didn't deliver it (the address may be blocked)",
} as const;

/** How each action reads in a button or an error. */
const ACTION_VERBS = {
  suspend: 'suspend',
  activate: 'activate',
  delete: 'delete',
  approve: 'admit',
  reject: 'turn down',
} as const;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [userToAction, setUserToAction] = useState<UserData | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'activate' | 'delete' | 'approve' | 'reject' | null>(null);
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);

  // Bulk Selection State
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 20;

  useEffect(() => {
    const usersCollection = collection(db, 'users');
    const unsubscribe = onSnapshot(usersCollection, (snapshot) => {
      const usersData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: storedText(data.name, 'No name'),
          email: storedText(data.email, ''), // Shown only: Reviewer Admission emails go to the verified address in Firebase Auth
          userType: storedText(data.userType, ''),
          status: data.status || 'Active', // Default to active if status is not set
          joined: storedDate(data.createdAt)?.toLocaleDateString() ?? 'N/A',
          photoUrl: storedText(data.personalDetails?.photoUrl, ''),
          totalJoined: data.totalJoined || 0,
          totalCompleted: data.totalCompleted || 0,
          consensusHits: data.consensusHits || 0,
        } as UserData;
      });
      setUsers(usersData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to fetch users." });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleActionClick = (user: UserData, type: 'suspend' | 'activate' | 'delete' | 'approve' | 'reject') => {
    setUserToAction(user);
    setActionType(type);
    setIsAlertDialogOpen(true);
  };

  /** Sends the Reviewer Admission email and says, in plain words, whether it went out. */
  const reportAdmissionEmail = async (user: UserData, decision: ReviewerAdmissionDecision, done: string) => {
    let problem: string | undefined;
    try {
      const result = await decideReviewerAdmission({ uid: user.id, decision });
      if (!result.ok) {
        problem = `the email couldn't be sent (${result.error.code}${result.error.ref ? `, ref ${result.error.ref}` : ''}).`;
      } else if (result.data.email === 'unknown') {
        problem = 'the email may not have been sent: the email service didn\'t answer in time.';
      } else if (result.data.email === 'not-sent') {
        problem = `the email wasn't sent: ${ADMISSION_EMAIL_PROBLEMS[result.data.reason]}.`;
      }
    } catch (error) {
      console.error('Sending the Reviewer Admission email failed:', error);
      problem = "the email couldn't be sent: the server couldn't be reached.";
    }
    if (problem === undefined) {
      toast({ title: "Success", description: `${done} They've been emailed.` });
    } else {
      toast({ variant: "destructive", title: "Email not sent", description: `${done} But ${problem}` });
    }
  };

  const confirmAction = async () => {
    if (!userToAction || !actionType) return;
    
    try {
        const user = auth.currentUser;
        if (!user) {
            toast({ variant: "destructive", title: "Error", description: "Authentication error. Please log in again." });
            return;
        }

        // The decision is written first; the email goes out only once that has succeeded.
        if (actionType === 'delete' || actionType === 'reject') {
            await deleteDoc(doc(db, 'users', userToAction.id));
            if (actionType === 'reject') {
                await reportAdmissionEmail(userToAction, 'turned-down', `${userToAction.name} has been turned down.`);
            } else {
                toast({ title: "Success", description: `User ${userToAction.name} has been deleted.` });
            }

        } else { // suspend/activate/approve logic
            const userDocRef = doc(db, 'users', userToAction.id);
            const newStatus = actionType === 'suspend' ? 'Suspended' : 'Active';
            await updateDoc(userDocRef, { status: newStatus });

            if (actionType === 'approve') {
                await reportAdmissionEmail(userToAction, 'admitted', `${userToAction.name} has been admitted as a Reviewer.`);
            } else {
                toast({ title: "Success", description: `User ${userToAction.name} has been ${actionType}d.` });
            }
        }
    } catch (error: any) {
       console.error(`Error performing action ${actionType}:`, error);
       toast({ variant: "destructive", title: "Error", description: error.message || `Failed to ${ACTION_VERBS[actionType]} user.` });
    } finally {
        setIsAlertDialogOpen(false);
        setUserToAction(null);
        setActionType(null);
    }
  };

  const getAlertDialogContent = () => {
    if (!userToAction || !actionType) return null;

    const descriptions = {
        suspend: `This will temporarily block ${userToAction.name}'s access to the platform.`,
        activate: `This will restore ${userToAction.name}'s access to the platform.`,
        approve: `This will admit ${userToAction.name} as a Reviewer and email them.`,
        delete: `This action cannot be undone. This will permanently delete ${userToAction.name}'s account and all associated data.`,
        reject: `This action cannot be undone. This will permanently delete ${userToAction.name}'s request to become a Reviewer and email them.`
    };
    
    const titles = {
        suspend: 'Suspend User?',
        activate: 'Activate User?',
        approve: 'Admit as a Reviewer?',
        delete: 'Delete User?',
        reject: 'Turn down this Reviewer request?'
    }
    
    return (
      <>
        <AlertDialogHeader>
          <AlertDialogTitle>{titles[actionType]}</AlertDialogTitle>
          <AlertDialogDescription>{descriptions[actionType]}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsAlertDialogOpen(false)}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={confirmAction} className={actionType === 'delete' || actionType === 'suspend' || actionType === 'reject' ? 'bg-destructive hover:bg-destructive/90' : ''}>
            Yes, {ACTION_VERBS[actionType]}
          </AlertDialogAction>
        </AlertDialogFooter>
      </>
    );
  };
  
    const filteredUsers = useMemo(() => {
        let result = users.filter(user => {
            const matchesSearch = searchTerm === '' ||
                user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesUserType = userTypeFilter === 'all' || user.userType === userTypeFilter;

            const matchesStatus = statusFilter === 'all' || user.status === statusFilter;

            return matchesSearch && matchesUserType && matchesStatus;
        });

        if (sortField) {
            result = [...result].sort((a, b) => {
                let aValue: any = (a as any)[sortField];
                let bValue: any = (b as any)[sortField];

                if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [users, searchTerm, userTypeFilter, statusFilter, sortField, sortDirection]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, userTypeFilter, statusFilter]);

    const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * usersPerPage,
        currentPage * usersPerPage
    );

    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('desc');
        }
    };

    const toggleSelectUser = (userId: string) => {
        setSelectedUsers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };

    const toggleSelectAll = () => {
        const pageUserIds = paginatedUsers.map(u => u.id);
        const allSelected = pageUserIds.every(id => selectedUsers.includes(id));

        if (allSelected) {
            // Deselect all on this page
            setSelectedUsers(prev => prev.filter(id => !pageUserIds.includes(id)));
        } else {
            // Select all on this page
            const newSelected = new Set([...selectedUsers, ...pageUserIds]);
            setSelectedUsers(Array.from(newSelected));
        }
    };

    const confirmBulkDelete = async () => {
        setIsBulkDeleting(true);
        try {
            const user = auth.currentUser;
             if (!user) {
                toast({ variant: "destructive", title: "Error", description: "Authentication error. Please log in again." });
                return;
            }

            const batch = writeBatch(db);
            selectedUsers.forEach(id => {
                batch.delete(doc(db, 'users', id));
            });
            await batch.commit();

            toast({ title: "Success", description: `${selectedUsers.length} users have been deleted.` });
            setSelectedUsers([]);
        } catch (error: any) {
            console.error("Error deleting users:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete users." });
        } finally {
            setIsBulkDeleting(false);
            setIsBulkDeleteDialogOpen(false);
        }
    };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">User Management</h1>
        <p className="text-muted-foreground">View, manage, and take actions on all platform users.</p>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="All Users" value={users.length.toString()} icon={Users} />
            <StatCard title="Clients" value={users.filter(u => u.userType?.toLowerCase() === 'client').length.toString()} icon={Briefcase} />
            <StatCard title="Candidates" value={users.filter(u => u.userType?.toLowerCase() === 'candidate').length.toString()} icon={User} />
            <StatCard title="Reviewers" value={users.filter(u => u.userType?.toLowerCase() === 'reviewer').length.toString()} icon={Star} />
       </div>

      <Card>
        <CardHeader>
           {selectedUsers.length > 0 ? (
               <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                   <div className="flex items-center gap-2">
                       <span className="font-medium text-sm pl-2">{selectedUsers.length} users selected</span>
                   </div>
                   <div className="flex items-center gap-2">
                       <Button variant="ghost" size="sm" onClick={() => setSelectedUsers([])}>Cancel</Button>
                       <Button variant="destructive" size="sm" onClick={() => setIsBulkDeleteDialogOpen(true)}>
                           <Trash2 className="h-4 w-4 mr-2" />
                           Delete Selected
                       </Button>
                   </div>
               </div>
           ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2 relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name, email..." 
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Select value={userTypeFilter} onValueChange={setUserTypeFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by User Type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All User Types</SelectItem>
                        <SelectItem value="client">Client</SelectItem>
                        <SelectItem value="candidate">Candidate</SelectItem>
                        <SelectItem value="reviewer">Reviewer</SelectItem>
                    </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Suspended">Suspended</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                    <Checkbox
                        checked={paginatedUsers.length > 0 && paginatedUsers.every(u => selectedUsers.includes(u.id))}
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all"
                    />
                </TableHead>
                <TableHead className="cursor-pointer hover:text-primary" onClick={() => handleSort('name')}>User</TableHead>
                <TableHead className="cursor-pointer hover:text-primary" onClick={() => handleSort('userType')}>User Type</TableHead>
                <TableHead className="cursor-pointer hover:text-primary" onClick={() => handleSort('status')}>Status</TableHead>
                <TableHead className="cursor-pointer hover:text-primary" onClick={() => handleSort('joined')}>Joined Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                    </TableCell>
                  </TableRow>
              ) : paginatedUsers.map((user) => (
                <TableRow key={user.id} onClick={() => router.push(`/admin/users/${user.id}`)} className="cursor-pointer">
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                        checked={user.id !== auth.currentUser?.uid && selectedUsers.includes(user.id)}
                        onCheckedChange={() => toggleSelectUser(user.id)}
                        disabled={user.id === auth.currentUser?.uid}
                        aria-label={`Select ${user.name}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9">
                            <AvatarImage src={user.photoUrl || `https://placehold.co/100x100.png`} alt={user.name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="flex w-fit items-center gap-1.5 capitalize">
                      {user.userType === "client" && <Briefcase className="h-3 w-3" />}
                      {user.userType === "candidate" && <User className="h-3 w-3" />}
                      {user.userType === "reviewer" && <Star className="h-3 w-3" />}
                      {user.userType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                     <Badge variant={user.status === 'Active' ? 'default' : (user.status === 'Pending' ? 'secondary' : 'destructive') }>
                        {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.joined}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild><Link href={`/admin/users/${user.id}`}>View Profile</Link></DropdownMenuItem>
                        <DropdownMenuItem asChild><Link href={`/admin/users/${user.id}/activity`}>View Activity</Link></DropdownMenuItem>
                        <DropdownMenuSeparator />
                        {user.userType === 'reviewer' && user.status === 'Pending' && (
                            <>
                                <DropdownMenuItem onClick={() => handleActionClick(user, 'approve')}><Check className="mr-2 h-4 w-4" />Admit as Reviewer</DropdownMenuItem>
                                <DropdownMenuItem className="text-destructive" onClick={() => handleActionClick(user, 'reject')}>
                                    <Trash2 className="mr-2 h-4 w-4" /> Turn down & delete
                                </DropdownMenuItem>
                            </>
                        )}
                        {user.status === "Active" ? (
                           <DropdownMenuItem onClick={() => handleActionClick(user, 'suspend')}>Suspend User</DropdownMenuItem>
                        ) : user.status !== 'Pending' && (
                           <DropdownMenuItem onClick={() => handleActionClick(user, 'activate')}>Activate User</DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => handleActionClick(user, 'delete')} disabled={user.id === auth.currentUser?.uid}>Delete User</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
        {totalPages > 1 && (
            <CardHeader>
                <TruncatedPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    setCurrentPage={setCurrentPage}
                />
            </CardHeader>
        )}
      </Card>
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
          <AlertDialogContent>
              {getAlertDialogContent()}
          </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedUsers.length} Users?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the selected users and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmBulkDelete(); }} disabled={isBulkDeleting} className="bg-destructive hover:bg-destructive/90">
              {isBulkDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
