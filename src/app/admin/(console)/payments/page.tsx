
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Download, FileCheck, XCircle, DollarSign, TrendingUp, TrendingDown, MoreHorizontal, Eye, CheckCircle, Loader2 } from "lucide-react";
import Image from "next/image";
import { TruncatedPagination } from '@/components/admin/truncated-pagination';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, getDoc, orderBy, query, getDocs, where, documentId, DocumentData } from 'firebase/firestore';
import { format } from 'date-fns';

interface Transaction {
    id: string;
    date: string;
    type: string;
    from: string;
    to: string;
    amount: number;
    status: 'Completed' | 'Pending' | 'Failed' | 'Cleared';
}

const StatCard = ({ title, value, icon: Icon }: { title: string, value: string, icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

export default function AdminPaymentsPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stats, setStats] = useState({ volume: 0, deposits: 0, withdrawals: 0 });
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const transactionsPerPage = 20;

    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, 'transactions'), orderBy('date', 'desc'));

        const unsubscribe = onSnapshot(q, async (snapshot) => {
            const userIds = new Set<string>();
            snapshot.docs.forEach(docSnap => {
                const data = docSnap.data();
                if (data.fromId) userIds.add(data.fromId);
                if (data.userId) userIds.add(data.userId);
            });

            const uniqueUserIds = Array.from(userIds);
            const userMap = new Map<string, DocumentData>();

            // Batch fetch users in chunks of 30
            const chunkSize = 30;
            for (let i = 0; i < uniqueUserIds.length; i += chunkSize) {
                const chunk = uniqueUserIds.slice(i, i + chunkSize);
                if (chunk.length > 0) {
                    const usersQuery = query(collection(db, 'users'), where(documentId(), 'in', chunk));
                    const usersSnapshot = await getDocs(usersQuery);
                    usersSnapshot.forEach(userDoc => {
                        userMap.set(userDoc.id, userDoc.data());
                    });
                }
            }

            const fetchedTransactions = snapshot.docs.map((docSnap) => {
                const data = docSnap.data();
                const fromUserData = data.fromId ? userMap.get(data.fromId) : null;
                const toUserData = data.userId ? userMap.get(data.userId) : null;

                return {
                    id: docSnap.id,
                    date: format(data.date.toDate(), 'yyyy-MM-dd'),
                    type: data.type,
                    from: fromUserData ? fromUserData.name : 'Platform',
                    to: toUserData ? toUserData.name : 'Platform',
                    amount: data.amount,
                    status: data.status.charAt(0).toUpperCase() + data.status.slice(1),
                } as Transaction;
            });
            
            let volume = 0, deposits = 0, withdrawals = 0;
            fetchedTransactions.forEach(t => {
                const amount = Math.abs(t.amount);
                volume += amount;
                if (t.amount > 0) deposits += amount;
                if (t.amount < 0 && t.type === 'payout') withdrawals += amount;
            });

            setTransactions(fetchedTransactions);
            setStats({ volume, deposits, withdrawals });
            setLoading(false);
        }, (error) => {
            console.error("Error fetching transactions:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);
    
    const filteredTransactions = useMemo(() => {
        return transactions.filter(txn =>
            txn.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
            txn.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
            txn.to.toLowerCase().includes(searchTerm.toLowerCase()) ||
            txn.type.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [transactions, searchTerm]);

    const totalPages = Math.ceil(filteredTransactions.length / transactionsPerPage);
    const paginatedTransactions = filteredTransactions.slice(
        (currentPage - 1) * transactionsPerPage,
        currentPage * transactionsPerPage
    );
    
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const exportToCsv = (data: Transaction[]) => {
        const headers = ['Transaction ID', 'Date', 'Type', 'From', 'To', 'Amount', 'Status'];
        const csvRows = [
            headers.join(','),
            ...data.map(row => 
                [
                    `"${row.id}"`,
                    row.date,
                    row.type.replace('_', ' '),
                    `"${row.from}"`,
                    `"${row.to}"`,
                    row.amount,
                    row.status
                ].join(',')
            )
        ];

        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `sieve_payments_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };


  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Payment Management</h1>
        <p className="text-muted-foreground">Monitor all platform transactions and manage payouts.</p>
      </div>
      
       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <StatCard title="Total Transaction Volume" value={`$${stats.volume.toLocaleString()}`} icon={DollarSign} />
            <StatCard title="Deposits" value={`$${stats.deposits.toLocaleString()}`} icon={TrendingUp} />
            <StatCard title="Withdrawals" value={`$${stats.withdrawals.toLocaleString()}`} icon={TrendingDown} />
       </div>

      <Card>
        <CardHeader>
           <div className="flex justify-between items-center">
                <div className="relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by ID, user, type..." 
                        className="pl-10 w-80"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Button variant="outline" onClick={() => exportToCsv(filteredTransactions)}>
                    <Download className="mr-2 h-4 w-4" />
                    Export Data
                </Button>
            </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Transaction ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : paginatedTransactions.length > 0 ? paginatedTransactions.map((txn) => (
                <TableRow key={txn.id}>
                  <TableCell className="font-mono text-xs">{txn.id}</TableCell>
                  <TableCell>{txn.date}</TableCell>
                  <TableCell className="capitalize">{txn.type.replace('_', ' ')}</TableCell>
                  <TableCell>{txn.from}</TableCell>
                  <TableCell>{txn.to}</TableCell>
                  <TableCell className={`font-medium ${txn.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {txn.amount < 0 ? '-' : '+'}${Math.abs(txn.amount).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={txn.status === 'Completed' || txn.status === 'Cleared' ? 'default' : 'destructive'} className="flex items-center w-fit gap-1 capitalize">
                        {txn.status === 'Completed' || txn.status === 'Cleared' ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                        {txn.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                           <Link href={`/admin/payments/${txn.id}`}>
                                <Eye className="mr-2 h-4 w-4" />View Details
                           </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )) : (
                 <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                        No transactions found.
                    </TableCell>
                </TableRow>
              )}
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
    </div>
  );
}
