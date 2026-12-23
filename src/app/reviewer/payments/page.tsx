

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, Wallet, Loader2, TrendingUp, TrendingDown, Award } from "lucide-react";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot, collection, query, where, orderBy, getDocs } from 'firebase/firestore';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';

interface Transaction {
    id: string;
    date: string;
    description: string;
    amount: string;
    status: 'Completed' | 'Pending' | 'Failed';
}

const StatCard = ({ title, value, icon: Icon, loading }: { title: string; value: string; icon: React.ElementType; loading: boolean }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{value}</div>}
      </CardContent>
    </Card>
);

export default function ReviewerPaymentsPage() {
    const [user, setUser] = useState<User | null>(null);
    const [userData, setUserData] = useState<any>(null);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stats, setStats] = useState({ totalEarned: 0, totalWithdrawn: 0, primeBalance: 0 });
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (!currentUser) {
                setLoading(false);
                router.push('/login');
                return;
            }
            setUser(currentUser);
        });

        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        if (!user) return;
    
        setLoading(true);

        const userDocRef = doc(db, 'users', user.uid);
        const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                setUserData(data);
            }
        }, (error) => console.error('Error in live query:', error));
    
        const transactionsQuery = query(
          collection(db, 'transactions'),
          where('userId', '==', user.uid),
          orderBy('date', 'desc')
        );
    
        const unsubscribeTransactions = onSnapshot(transactionsQuery, async (snapshot) => {
            let totalEarned = 0;
            let totalWithdrawn = 0;
            const history = snapshot.docs.map((docSnap) => {
                const data = docSnap.data();
                const amount = data.amount || 0;
                if (data.type === 'review_fee') {
                    totalEarned += amount;
                }
                if (data.type === 'payout') {
                    totalWithdrawn += Math.abs(amount);
                }
                return {
                    id: docSnap.id,
                    date: data.date ? format(data.date.toDate(), 'yyyy-MM-dd') : 'N/A',
                    description: data.description || 'No description',
                    amount: `${amount < 0 ? '-' : '+'}$${Math.abs(amount).toFixed(2)}`,
                    status: data.status ? (data.status.charAt(0).toUpperCase() + data.status.slice(1)) as Transaction['status'] : 'Pending',
                };
            });
    
            const reviewsQuery = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', user.uid), where('status', '==', 'Completed'));
            const reviewsSnapshot = await getDocs(reviewsQuery);
            const completedReviews = reviewsSnapshot.size;
            const primeBalance = completedReviews * 0.005;

            setTransactions(history);
            setStats({ totalEarned, totalWithdrawn, primeBalance });
            setLoading(false);
        }, (error) => {
            console.error('Error fetching transactions:', error);
            setLoading(false);
        });
    
        return () => {
            unsubscribeUser();
            unsubscribeTransactions();
        };
    }, [user]);
    
  return (
        <div className="space-y-8">
          <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold font-headline">Payments & Earnings</h1>
                <p className="text-muted-foreground">View your earnings and transaction history.</p>
            </div>
          </div>

          <div role="status" className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
            Payouts are temporarily unavailable. Your balance and history are still here.
          </div>

           <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Wallet Balance" value={`$${(userData?.walletBalance || 0).toFixed(2)}`} icon={Wallet} loading={loading} />
                <StatCard title="PRIME Balance" value={`${stats.primeBalance.toFixed(5)} PRM`} icon={Award} loading={loading} />
                <StatCard title="Total Earned" value={`$${stats.totalEarned.toFixed(2)}`} icon={TrendingUp} loading={loading} />
                <StatCard title="Total Withdrawn" value={`$${stats.totalWithdrawn.toFixed(2)}`} icon={TrendingDown} loading={loading} />
           </div>

          <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle>Earnings History</CardTitle>
                     <Button variant="outline" size="sm">
                        <Download className="mr-2 h-3 w-3" />
                        Download All
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={4} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                        ) : transactions.length > 0 ? transactions.map((txn) => (
                        <TableRow key={txn.id}>
                            <TableCell className="text-muted-foreground">{txn.date}</TableCell>
                            <TableCell>{txn.description}</TableCell>
                            <TableCell className={`font-semibold ${txn.amount.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                                {txn.amount}
                            </TableCell>
                             <TableCell className="text-right">
                                <Badge variant={txn.status === 'Completed' ? 'default' : 'secondary'} className="capitalize">{txn.status}</Badge>
                            </TableCell>
                        </TableRow>
                        )) : (
                           <TableRow><TableCell colSpan={4} className="h-24 text-center">No transactions found.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
          </Card>
        </div>
  );
}
