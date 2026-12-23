
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, Wallet, Loader2 } from "lucide-react";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, collection, query, where, orderBy, limit } from 'firebase/firestore';
import { format } from 'date-fns';


interface BillingRecord {
    id: string;
    invoiceId: string;
    date: string;
    description: string;
    amount: string;
    status: 'Paid' | 'Refunded' | 'Pending' | 'Completed';
}

export default function ClientPaymentsPage() {
    const [walletBalance, setWalletBalance] = useState(0);
    const [billingHistory, setBillingHistory] = useState<BillingRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (!currentUser) {
                setLoading(false);
                return;
            }

            setLoading(true);
            const userDocRef = doc(db, 'users', currentUser.uid);
            const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
                if (doc.exists()) {
                    const data = doc.data();
                    setWalletBalance(data.walletBalance || 0);
                }
            }, (error) => console.error('Error in live query:', error));

            const billingQuery = query(collection(db, 'transactions'), where('userId', '==', currentUser.uid), orderBy('date', 'desc'), limit(10));
            const unsubscribeBilling = onSnapshot(billingQuery, (snapshot) => {
                const history = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        invoiceId: doc.id.slice(0, 8),
                        date: format(data.date.toDate(), 'yyyy-MM-dd'),
                        description: data.description,
                        amount: `${data.amount < 0 ? '-' : '+'}$${Math.abs(data.amount).toFixed(2)}`,
                        status: data.status.charAt(0).toUpperCase() + data.status.slice(1),
                    } as BillingRecord;
                });
                setBillingHistory(history);
                setLoading(false);
            }, (error) => {
                console.error('Error fetching billing history:', error);
                setLoading(false);
            });

            return () => {
                unsubscribeUser();
                unsubscribeBilling();
            };
        });

        return () => unsubscribeAuth();
    }, []);

    return (
        <div className="space-y-8">
          <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold font-headline">Payments</h1>
                <p className="text-muted-foreground">View your wallet balance and transaction history.</p>
            </div>
          </div>

          <div role="status" className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
            Payments are temporarily unavailable. Your balance and history are still here.
          </div>

          <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Wallet /> Wallet Balance</CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? <Loader2 className="h-8 w-8 animate-spin" /> : <p className="text-4xl font-bold">${walletBalance.toFixed(2)}</p>}
                <p className="text-sm text-muted-foreground">Available to spend on jobs and services.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Billing History</CardTitle>
                        <CardDescription>A record of all your deposits, payments, and refunds.</CardDescription>
                    </div>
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
                        <TableHead>Invoice ID</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                        ) : billingHistory.length > 0 ? billingHistory.map((invoice) => (
                        <TableRow key={invoice.id}>
                            <TableCell className="font-mono text-xs">{invoice.invoiceId}</TableCell>
                            <TableCell className="text-muted-foreground">{invoice.date}</TableCell>
                            <TableCell>{invoice.description}</TableCell>
                            <TableCell className={`font-semibold ${invoice.amount.startsWith('+') ? 'text-green-600' : 'text-foreground'}`}>
                                {invoice.amount}
                            </TableCell>
                             <TableCell className="text-right">
                                <Badge variant={invoice.status === 'Completed' ? 'default' : 'secondary'} className="capitalize">{invoice.status}</Badge>
                            </TableCell>
                        </TableRow>
                        )) : (
                           <TableRow><TableCell colSpan={5} className="h-24 text-center">No billing history found.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
          </Card>
        </div>
  );
}
