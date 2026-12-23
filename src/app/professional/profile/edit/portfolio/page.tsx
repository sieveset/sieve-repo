
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2, ArrowLeft, Save, Link as LinkIcon, FileJson, Loader2 } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

type PortfolioItem = {
    type: 'link' | 'file';
    value: string;
    fileName?: string;
}

export default function EditPortfolioPage() {
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
    const [link, setLink] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const { toast } = useToast();
    const router = useRouter();
    
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDoc = await getDoc(userDocRef);
                if (userDoc.exists()) {
                    setPortfolio(userDoc.data().portfolio || []);
                }
            } else {
                router.push('/login');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [router]);

    const addLink = () => {
        if(link && (link.startsWith('http://') || link.startsWith('https://'))) {
            setPortfolio([...portfolio, {type: 'link', value: link}]);
            setLink('');
        } else {
            toast({ variant: 'destructive', title: 'Invalid URL', description: 'Please enter a valid URL starting with http:// or https://' });
        }
    };

    const handleRemove = (index: number) => {
        setPortfolio(portfolio.filter((_, i) => i !== index));
    };

    const handleSaveChanges = async () => {
        if (!user) return;
        setSaving(true);
        try {
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, { portfolio: portfolio });
            toast({ title: "Success!", description: "Your portfolio has been updated." });
            router.back();
        } catch (error) {
            console.error("Error saving portfolio:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to save your portfolio." });
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin"/></div>
    }

    return (
        <div className="max-w-3xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle className="text-3xl font-headline">Edit Your Portfolio</CardTitle>
                    <CardDescription>Showcase your best work by adding links. This is what potential clients will see.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="p-4 border rounded-md space-y-4">
                        <Label htmlFor="link-input">Add a link (e.g., GitHub, Behance, Personal Site)</Label>
                        <div className="flex gap-2">
                            <Input id="link-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com/my-work" />
                            <Button onClick={addLink}>Add Link</Button>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <Label>Your Portfolio Items</Label>
                        <div className="flex flex-col gap-2 p-4 border rounded-md min-h-[8rem] bg-muted/50">
                            {portfolio.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">Your added portfolio items will appear here.</p>
                            ) : portfolio.map((item, index) => (
                                <div key={index} className="flex items-center justify-between gap-2 bg-background p-2 rounded-md border">
                                    <div className="flex items-center gap-2 overflow-hidden">
                                    {item.type === 'link' ? <LinkIcon className="h-4 w-4 shrink-0" /> : <FileJson className="h-4 w-4 shrink-0" />}
                                    <a href={item.value} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-medium hover:underline">
                                        {item.fileName || item.value}
                                    </a>
                                    </div>
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemove(index)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>
            <div className="mt-6 flex justify-between">
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Cancel
                </Button>
                <Button onClick={handleSaveChanges} disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />}
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
