'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Save, ArrowLeft, Bold, Italic, List, ListOrdered, Heading1, Heading2 } from "lucide-react";
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';

export default function AdminLegalContentPage() {
    const params = useParams();
    const router = useRouter();
    const { type } = params as { type: string };
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const typeLabels: Record<string, string> = {
        'terms-of-service': 'Terms of Service',
        'privacy-policy': 'Privacy Policy',
        'cookies-policy': 'Cookies Policy'
    };

    const label = typeLabels[type] || 'Content';

    useEffect(() => {
        if (!type) return;
        const fetchContent = async () => {
            setLoading(true);
            try {
                const docRef = doc(db, 'content', type);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setContent(docSnap.data().content || '');
                }
            } catch (error) {
                console.error("Error fetching content:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchContent();
    }, [type]);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await setDoc(doc(db, 'content', type), {
                content,
                updatedAt: serverTimestamp()
            });
            toast({ title: 'Success', description: `${label} updated successfully.` });
        } catch (error) {
            console.error("Error saving content:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to save content.' });
        } finally {
            setIsSaving(false);
        }
    };

    const insertText = (before: string, after: string = '') => {
        const textarea = document.getElementById('content-area') as HTMLTextAreaElement;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const selectedText = text.substring(start, end);
        const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);

        setContent(newText);

        // Reset focus and selection
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + before.length, end + before.length);
        }, 0);
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => router.push('/admin/content')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">{label}</h1>
                    <p className="text-muted-foreground">Manage the content for the {label} page.</p>
                </div>
            </div>

            <Card className="min-h-[600px] flex flex-col">
                <CardHeader className="border-b bg-muted/20 py-3">
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => insertText('**', '**')} title="Bold">
                            <Bold className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => insertText('*', '*')} title="Italic">
                            <Italic className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => insertText('\n# ', '\n')} title="Heading 1">
                            <Heading1 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => insertText('\n## ', '\n')} title="Heading 2">
                            <Heading2 className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => insertText('\n- ', '')} title="Bullet List">
                            <List className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => insertText('\n1. ', '')} title="Numbered List">
                            <ListOrdered className="h-4 w-4" />
                        </Button>
                        <div className="flex-1" />
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                            Save Changes
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 p-0">
                    <textarea
                        id="content-area"
                        className="w-full h-[500px] p-6 focus:outline-none resize-none font-mono text-sm"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={`Write your ${label} here using markdown...`}
                    />
                </CardContent>
            </Card>

            <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
                <p className="text-sm text-primary">
                    <strong>Pro Tip:</strong> You can use standard Markdown syntax here. The public page will render this content as HTML.
                    Use # for titles, ** for bold, * for italic, and - for lists.
                </p>
            </div>
        </div>
    );
}
