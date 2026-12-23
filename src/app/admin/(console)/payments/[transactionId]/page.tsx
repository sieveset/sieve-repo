
'use client';

import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, CheckCircle, Clock, DollarSign, User, FileText, TrendingUp, TrendingDown, Loader2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { format } from 'date-fns';

const getStatusIcon = (status: string) => {
    switch (status) {
        case 'Completed': return <CheckCircle className="h-5 w-5 text-green-500" />;
        case 'Pending': return <Clock className="h-5 w-5 text-yellow-500" />;
        default: return <FileText className="h-5 w-5 text-muted-foreground" />;
    }
};

const getTypeIcon = (type: string) => {
    switch (type) {
        case 'Payout':
        case 'Refund':
            return <TrendingDown className="h-6 w-6 text-red-500" />;
        case 'Job Payment':
        case 'Deposit':
        case 'Review Fee':
        case 'commitment_fee':
            return <TrendingUp className="h-6 w-6 text-green-500" />;
        default:
            return <DollarSign className="h-6 w-6" />;
    }
}


export default function AdminTransactionDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const transactionId = params.transactionId as string;
    const [transaction, setTransaction] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTransaction = async () => {
            if (!transactionId) return;
            setLoading(true);
            try {
                const txnDocRef = doc(db, 'transactions', transactionId);
                const txnDoc = await getDoc(txnDocRef);

                if (txnDoc.exists()) {
                    const data = txnDoc.data();
                    
                    const fromUserDoc = data.fromId ? await getDoc(doc(db, 'users', data.fromId)) : null;
                    const toUserDoc = data.userId ? await getDoc(doc(db, 'users', data.userId)) : null;

                    setTransaction({
                        id: txnDoc.id,
                        ...data,
                        from: {
                            name: fromUserDoc?.exists() ? fromUserDoc.data().name : 'Platform',
                            type: fromUserDoc?.exists() ? fromUserDoc.data().userType : 'Platform',
                        },
                        to: {
                            name: toUserDoc?.exists() ? toUserDoc.data().name : 'Platform',
                            type: toUserDoc?.exists() ? toUserDoc.data().userType : 'Platform',
                        }
                    });
                } else {
                    console.error("Transaction not found");
                }
            } catch (error) {
                console.error("Error fetching transaction", error);
            } finally {
                setLoading(false);
            }
        };
        fetchTransaction();
    }, [transactionId]);

    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }
    
    if (!transaction) {
        return <div className="text-center">Transaction not found.</div>;
    }

    return (
        <div className="space-y-8 max-w-3xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">Transaction Details</h1>
                    <p className="text-muted-foreground">Detailed view of transaction: {transaction.id}</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                             <CardTitle className="flex items-center gap-3 text-3xl">
                                {getTypeIcon(transaction.type)}
                                {transaction.amount < 0 ? '-' : '+'}${Math.abs(transaction.amount).toFixed(2)}
                            </CardTitle>
                            <CardDescription className="mt-2 capitalize">{transaction.type.replace('_', ' ')}</CardDescription>
                        </div>
                        <Badge variant={transaction.status === 'Completed' ? 'default' : 'secondary'} className="flex items-center gap-1.5 capitalize">
                            {getStatusIcon(transaction.status)}
                            {transaction.status}
                        </Badge>
                    </div>
                </CardHeader>
                <Separator />
                <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Transaction Info</h3>
                        <div className="text-sm">
                            <p className="text-muted-foreground">Transaction ID</p>
                            <p className="font-mono">{transaction.id}</p>
                        </div>
                        <div className="text-sm">
                            <p className="text-muted-foreground">Date</p>
                            <p>{format(transaction.date.toDate(), 'PPP p')}</p>
                        </div>
                         <div className="text-sm">
                            <p className="text-muted-foreground">Details</p>
                            <p>{transaction.description}</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Participants</h3>
                        <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                            <User className="h-6 w-6 text-muted-foreground"/>
                            <div>
                                <p className="font-semibold">{transaction.from.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">From ({transaction.from.type})</p>
                            </div>
                        </div>
                         <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                            <User className="h-6 w-6 text-muted-foreground"/>
                            <div>
                                <p className="font-semibold">{transaction.to.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">To ({transaction.to.type})</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
